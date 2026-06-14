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
  estado_envio?: 'enviando' | 'enviado' | 'error';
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
  @ViewChild('inputMensaje') inputMensaje?: IonInput;

  conversacionId = '';
  nick = 'Chat';
  usuarioActualId = '';

  mensajes: Mensaje[] = [];
  nuevoMensaje = '';

  cargando = true;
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

  async ionViewWillEnter() {
    if (!this.conversacionId) {
      return;
    }

    await this.cargarMensajes(false);
    await this.marcarConversacionComoLeida();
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

      this.mensajes = (respuesta.mensajes ?? []).map((mensaje) => ({
        ...mensaje,
        estado_envio: 'enviado'
      }));

      setTimeout(() => {
        this.scrollAlFinal();
        this.enfocarCampoMensaje();
      }, 120);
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

      this.notificarConversacionLeida();
    } catch (error) {
      console.warn('No se pudo marcar la conversación como leída:', error);
    }
  }

  async enviarMensaje() {
    const contenido = this.nuevoMensaje.trim();

    if (!contenido) {
      this.enfocarCampoMensaje();
      return;
    }

    this.error = '';

    const idTemporal = `temp-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const mensajeTemporal: Mensaje = {
      id: idTemporal,
      conversacion_id: this.conversacionId,
      emisor_id: this.usuarioActualId,
      contenido,
      tipo_mensaje: 'texto',
      creado_en: new Date().toISOString(),
      es_mio: true,
      estado_envio: 'enviando'
    };

    /*
      Envío optimista:
      el mensaje aparece inmediatamente en pantalla,
      sin esperar la respuesta del backend.
    */
    this.agregarMensajeSiNoExiste(mensajeTemporal);
    this.nuevoMensaje = '';

    setTimeout(() => {
      this.scrollAlFinal();
      this.enfocarCampoMensaje();
    }, 80);

    try {
      const respuesta = await this.apiService.post<{ mensaje: any }>(
        'ms-chat',
        {
          accion: 'enviar_mensaje',
          conversacion_id: this.conversacionId,
          contenido
        }
      );

      const mensajeReal: Mensaje = {
        id: respuesta.mensaje.id,
        conversacion_id: respuesta.mensaje.conversacion_id,
        emisor_id: respuesta.mensaje.emisor_id,
        contenido: respuesta.mensaje.contenido,
        tipo_mensaje: respuesta.mensaje.tipo_mensaje,
        creado_en: respuesta.mensaje.creado_en,
        es_mio: true,
        estado_envio: 'enviado'
      };

      this.confirmarMensajeTemporal(idTemporal, mensajeReal);

      await this.marcarConversacionComoLeida();

      setTimeout(() => {
        this.scrollAlFinal();
        this.enfocarCampoMensaje();
      }, 80);
    } catch (error: any) {
      this.marcarMensajeConError(idTemporal);
      this.error = error.message ?? 'No se pudo enviar el mensaje.';

      setTimeout(() => {
        this.enfocarCampoMensaje();
      }, 80);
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
            es_mio: nuevo.emisor_id === this.usuarioActualId,
            estado_envio: 'enviado'
          };

          this.agregarMensajeSiNoExiste(mensajeRealtime);

          if (!mensajeRealtime.es_mio) {
            await this.marcarConversacionComoLeida();
          }

          setTimeout(() => {
            this.scrollAlFinal();
            this.enfocarCampoMensaje();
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

  confirmarMensajeTemporal(idTemporal: string, mensajeReal: Mensaje) {
    const existeMensajeReal = this.mensajes.some((mensaje) => mensaje.id === mensajeReal.id);

    if (existeMensajeReal) {
      this.mensajes = this.mensajes.filter((mensaje) => mensaje.id !== idTemporal);
      return;
    }

    let reemplazado = false;

    this.mensajes = this.mensajes.map((mensaje) => {
      if (mensaje.id === idTemporal) {
        reemplazado = true;
        return mensajeReal;
      }

      return mensaje;
    });

    if (!reemplazado) {
      this.agregarMensajeSiNoExiste(mensajeReal);
    }
  }

  marcarMensajeConError(idTemporal: string) {
    this.mensajes = this.mensajes.map((mensaje) => {
      if (mensaje.id === idTemporal) {
        return {
          ...mensaje,
          estado_envio: 'error'
        };
      }

      return mensaje;
    });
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

  private enfocarCampoMensaje() {
    setTimeout(() => {
      this.inputMensaje?.setFocus();
    }, 120);
  }

  private notificarConversacionLeida() {
    window.dispatchEvent(
      new CustomEvent('conversacion-leida', {
        detail: {
          conversacion_id: this.conversacionId
        }
      })
    );
  }
}