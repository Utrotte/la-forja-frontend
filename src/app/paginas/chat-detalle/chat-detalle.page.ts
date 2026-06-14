import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonBackButton,
  IonFooter,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonSpinner
} from '@ionic/angular/standalone';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../servicios/api';
import { SupabaseService } from '../../servicios/supabase';

interface Mensaje {
  id: string;
  conversacion_id: string;
  emisor_id: string;
  contenido: string;
  tipo_mensaje: string;
  creado_en: string;
  es_mio: boolean;
}

@Component({
  selector: 'app-chat-detalle',
  templateUrl: './chat-detalle.page.html',
  styleUrls: ['./chat-detalle.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonFooter,
    IonItem,
    IonInput,
    IonButton,
    IonText,
    IonSpinner
  ]
})
export class ChatDetallePage implements OnInit, OnDestroy {
  @ViewChild(IonContent) contenidoPagina?: IonContent;

  conversacionId = '';
  nick = 'Chat';
  usuarioActualId = '';

  mensajes: Mensaje[] = [];
  nuevoMensaje = '';

  cargando = true;
  enviando = false;
  error = '';

  private canalMensajes: any = null;

  constructor(
    private route: ActivatedRoute,
    private apiService: ApiService,
    private supabaseService: SupabaseService
  ) {}

  async ngOnInit() {
    this.conversacionId = this.route.snapshot.paramMap.get('conversacion_id') ?? '';
    this.nick = this.route.snapshot.queryParamMap.get('nick') ?? 'Chat';

    const usuario = await this.supabaseService.obtenerUsuarioActual();
    this.usuarioActualId = usuario?.id ?? '';

    await this.cargarMensajes(true);
    await this.marcarConversacionComoLeida();

    this.suscribirseAMensajes();
  }

  ngOnDestroy() {
    this.desuscribirseAMensajes();
  }

  async cargarMensajes(mostrarCarga = true) {
    this.error = '';

    if (mostrarCarga) {
      this.cargando = true;
    }

    try {
      const respuesta = await this.apiService.post<{ mensajes: Mensaje[] }>(
        'ms-chat',
        {
          accion: 'obtener_mensajes',
          conversacion_id: this.conversacionId
        }
      );

      this.mensajes = respuesta.mensajes ?? [];

      setTimeout(() => {
        this.scrollAlFinal();
      }, 100);
    } catch (error: any) {
      this.error = error.message ?? 'No se pudieron cargar los mensajes.';
    } finally {
      if (mostrarCarga) {
        this.cargando = false;
      }
    }
  }

  async marcarConversacionComoLeida() {
    if (!this.conversacionId) {
      return;
    }

    try {
      await this.apiService.post(
        'ms-chat',
        {
          accion: 'marcar_como_leida',
          conversacion_id: this.conversacionId
        }
      );
    } catch (error) {
      console.warn('No se pudo marcar la conversación como leída:', error);
    }
  }

  async enviarMensaje() {
    const contenido = this.nuevoMensaje.trim();

    if (!contenido || this.enviando) {
      return;
    }

    try {
      this.enviando = true;
      this.error = '';

      const respuesta = await this.apiService.post<{ mensaje: any }>(
        'ms-chat',
        {
          accion: 'enviar_mensaje',
          conversacion_id: this.conversacionId,
          contenido
        }
      );

      const mensajeNuevo: Mensaje = {
        id: respuesta.mensaje.id,
        conversacion_id: respuesta.mensaje.conversacion_id,
        emisor_id: respuesta.mensaje.emisor_id,
        contenido: respuesta.mensaje.contenido,
        tipo_mensaje: respuesta.mensaje.tipo_mensaje,
        creado_en: respuesta.mensaje.creado_en,
        es_mio: true
      };

      this.agregarMensajeSiNoExiste(mensajeNuevo);
      this.nuevoMensaje = '';

      await this.marcarConversacionComoLeida();

      setTimeout(() => {
        this.scrollAlFinal();
      }, 100);
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo enviar el mensaje.';
    } finally {
      this.enviando = false;
    }
  }

  suscribirseAMensajes() {
    this.desuscribirseAMensajes();

    this.canalMensajes = this.supabaseService.cliente
      .channel(`mensajes-conversacion-${this.conversacionId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'mensajes',
          filter: `conversacion_id=eq.${this.conversacionId}`
        },
        async (payload) => {
          const nuevo = payload.new as any;

          const mensajeRealtime: Mensaje = {
            id: nuevo.id,
            conversacion_id: nuevo.conversacion_id,
            emisor_id: nuevo.emisor_id,
            contenido: nuevo.contenido,
            tipo_mensaje: nuevo.tipo_mensaje,
            creado_en: nuevo.creado_en,
            es_mio: nuevo.emisor_id === this.usuarioActualId
          };

          this.agregarMensajeSiNoExiste(mensajeRealtime);

          if (!mensajeRealtime.es_mio) {
            await this.marcarConversacionComoLeida();
          }

          setTimeout(() => {
            this.scrollAlFinal();
          }, 100);
        }
      )
      .subscribe((estado) => {
        console.log('Estado Realtime mensajes:', estado);
      });
  }

  desuscribirseAMensajes() {
    if (this.canalMensajes) {
      this.supabaseService.cliente.removeChannel(this.canalMensajes);
      this.canalMensajes = null;
    }
  }

  agregarMensajeSiNoExiste(mensaje: Mensaje) {
    const existe = this.mensajes.some((m) => m.id === mensaje.id);

    if (!existe) {
      this.mensajes = [...this.mensajes, mensaje];
    }
  }

  formatearHora(fecha: string): string {
    return new Date(fecha).toLocaleTimeString('es-CL', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  private scrollAlFinal() {
    this.contenidoPagina?.scrollToBottom(300);
  }
}