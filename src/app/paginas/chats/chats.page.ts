import { Component, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButton,
  IonText,
  IonSpinner,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle
} from '@ionic/angular/standalone';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../servicios/api';
import { SupabaseService } from '../../servicios/supabase';

interface Chat {
  conversacion_id: string;

  tiene_mensajes_no_leidos?: boolean;
  mensajes_no_leidos?: number;

  otro_usuario_id?: string;
  otro_usuario_nick?: string;
  nick?: string;
  nombre?: string;

  avatar_url?: string | null;
  otro_usuario_avatar_url?: string | null;
  imagen_url?: string | null;
  avatar?: string | null;

  ultimo_mensaje?: string | null;
  actualizado_en?: string | null;
  creado_en?: string | null;
}

interface VistaPreviaLocal {
  ultimo_mensaje: string;
  actualizado_en: string;
}

@Component({
  selector: 'app-chats',
  templateUrl: './chats.page.html',
  styleUrls: ['./chats.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButton,
    IonText,
    IonSpinner,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardTitle
  ]
})
export class ChatsPage implements OnDestroy {
  chats: Chat[] = [];
  cargando = false;
  error = '';

  miUsuarioId = '';
  canalMensajes: any = null;

  conversacionesConNuevoMensaje = new Set<string>();
  conversacionesAnimadas = new Set<string>();

  private vistasPreviasLocales = new Map<string, VistaPreviaLocal>();

  private escucharConversacionLeida = (evento: Event) => {
    const detalle = (evento as CustomEvent).detail;
    const conversacionId = detalle?.conversacion_id;

    if (!conversacionId) {
      return;
    }

    this.quitarIndicadorConversacion(conversacionId);
  };

  constructor(
    private apiService: ApiService,
    private supabaseService: SupabaseService,
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef
  ) {
    window.addEventListener('conversacion-leida', this.escucharConversacionLeida);
  }

  async ionViewWillEnter() {
    await this.cargarUsuarioActual();
    await this.cargarChats(true);
    this.activarRealtimeChats();
  }

  ngOnDestroy() {
    this.desactivarRealtimeChats();
    window.removeEventListener('conversacion-leida', this.escucharConversacionLeida);
  }

  async cargarUsuarioActual() {
    const usuario = await this.supabaseService.obtenerUsuarioActual();
    this.miUsuarioId = usuario?.id ?? '';
  }

  async cargarChats(mostrarCargando = true) {
    this.error = '';

    if (mostrarCargando) {
      this.cargando = true;
    }

    try {
      const respuesta: any = await this.apiService.post(
        'ms-chat',
        { accion: 'listar_chats' }
      );

      const chatsBackend: Chat[] = respuesta.chats ?? respuesta.conversaciones ?? [];

      this.chats = chatsBackend.map((chat) => {
        const chatConVistaLocal = this.aplicarVistaPreviaLocal(chat);

        if (this.conversacionesConNuevoMensaje.has(chat.conversacion_id)) {
          return {
            ...chatConVistaLocal,
            tiene_mensajes_no_leidos: true,
            mensajes_no_leidos: Math.max(chatConVistaLocal.mensajes_no_leidos ?? 0, 1)
          };
        }

        return chatConVistaLocal;
      });
    } catch (error: any) {
      this.error = error.message ?? 'No se pudieron cargar los chats.';
    } finally {
      if (mostrarCargando) {
        this.cargando = false;
      }

      this.changeDetectorRef.detectChanges();
    }
  }

  activarRealtimeChats() {
    if (this.canalMensajes) {
      return;
    }

    this.canalMensajes = this.supabaseService.cliente
      .channel('lista-chats-mensajes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'mensajes'
        },
        async (payload) => {
          const mensajeNuevo: any = payload.new;

          const conversacionId = mensajeNuevo.conversacion_id;
          const contenido = mensajeNuevo.contenido ?? '';
          const creadoEn = mensajeNuevo.creado_en ?? new Date().toISOString();

          const emisorId =
            mensajeNuevo.emisor_id ??
            mensajeNuevo.remitente_id ??
            mensajeNuevo.usuario_id ??
            mensajeNuevo.autor_id ??
            null;

          if (!conversacionId) {
            return;
          }

          const esMensajeDeOtroUsuario = !!emisorId && emisorId !== this.miUsuarioId;

          /*
            Primero actualizamos la vista previa, activamos el punto rojo
            y lanzamos la animación. Todo esto ocurre antes de consultar
            nuevamente al backend.
          */
          this.actualizarVistaPreviaLocal(conversacionId, contenido, creadoEn);

          if (esMensajeDeOtroUsuario) {
            this.conversacionesConNuevoMensaje.add(conversacionId);
          }

          this.animarConversacion(conversacionId);
          this.changeDetectorRef.detectChanges();

          /*
            Luego sincronizamos con backend en segundo plano.
            Si el backend todavía viene atrasado, la vista previa local
            se mantiene.
          */
          await this.cargarChats(false);

          this.actualizarVistaPreviaLocal(conversacionId, contenido, creadoEn);

          if (esMensajeDeOtroUsuario) {
            this.conversacionesConNuevoMensaje.add(conversacionId);
          }

          this.changeDetectorRef.detectChanges();
        }
      )
      .subscribe();
  }

  desactivarRealtimeChats() {
    if (this.canalMensajes) {
      this.supabaseService.cliente.removeChannel(this.canalMensajes);
      this.canalMensajes = null;
    }
  }

  abrirChat(chat: Chat) {
    if (!chat.conversacion_id) {
      return;
    }

    /*
      No marcamos como visto aquí.
      La conversación se marca como leída dentro del chat privado,
      después de cargar los mensajes.
    */
    this.router.navigate(
      ['/tabs/chat', chat.conversacion_id],
      {
        queryParams: {
          nick: this.obtenerNick(chat)
        }
      }
    );
  }

  quitarIndicadorConversacion(conversacionId: string) {
    this.conversacionesConNuevoMensaje.delete(conversacionId);

    this.chats = this.chats.map((chat) => {
      if (chat.conversacion_id !== conversacionId) {
        return chat;
      }

      return {
        ...chat,
        tiene_mensajes_no_leidos: false,
        mensajes_no_leidos: 0
      };
    });

    this.changeDetectorRef.detectChanges();
  }

  animarConversacion(conversacionId: string) {
    this.conversacionesAnimadas.add(conversacionId);
    this.changeDetectorRef.detectChanges();

    setTimeout(() => {
      this.conversacionesAnimadas.delete(conversacionId);
      this.changeDetectorRef.detectChanges();
    }, 1200);
  }

  actualizarVistaPreviaLocal(conversacionId: string, contenido: string, creadoEn: string) {
    this.vistasPreviasLocales.set(conversacionId, {
      ultimo_mensaje: contenido,
      actualizado_en: creadoEn
    });

    this.chats = this.chats.map((chat) => {
      if (chat.conversacion_id !== conversacionId) {
        return chat;
      }

      return {
        ...chat,
        ultimo_mensaje: contenido,
        actualizado_en: creadoEn
      };
    });

    this.changeDetectorRef.detectChanges();
  }

  aplicarVistaPreviaLocal(chat: Chat): Chat {
    const vistaLocal = this.vistasPreviasLocales.get(chat.conversacion_id);

    if (!vistaLocal) {
      return chat;
    }

    const fechaBackend = new Date(chat.actualizado_en ?? chat.creado_en ?? 0).getTime();
    const fechaLocal = new Date(vistaLocal.actualizado_en).getTime();

    /*
      Si el backend ya viene igual o más actualizado,
      dejamos de usar la vista previa local.
    */
    if (fechaBackend >= fechaLocal) {
      this.vistasPreviasLocales.delete(chat.conversacion_id);
      return chat;
    }

    return {
      ...chat,
      ultimo_mensaje: vistaLocal.ultimo_mensaje,
      actualizado_en: vistaLocal.actualizado_en
    };
  }

  tieneMensajeNuevo(chat: Chat): boolean {
    if (chat.tiene_mensajes_no_leidos === true) {
      return true;
    }

    if ((chat.mensajes_no_leidos ?? 0) > 0) {
      return true;
    }

    if (this.conversacionesConNuevoMensaje.has(chat.conversacion_id)) {
      return true;
    }

    return false;
  }

  obtenerNick(chat: Chat): string {
    return chat.otro_usuario_nick ?? chat.nick ?? chat.nombre ?? 'Usuario';
  }

  obtenerInicial(chat: Chat): string {
    return this.obtenerNick(chat).charAt(0).toUpperCase();
  }

  obtenerAvatar(chat: Chat): string | null {
    return (
      chat.avatar_url ??
      chat.otro_usuario_avatar_url ??
      chat.imagen_url ??
      chat.avatar ??
      null
    );
  }

  obtenerUltimoMensaje(chat: Chat): string {
    return chat.ultimo_mensaje || 'Aún no hay mensajes en esta conversación.';
  }

  obtenerFecha(chat: Chat): string {
    const fecha = chat.actualizado_en ?? chat.creado_en;

    if (!fecha) {
      return '';
    }

    return new Date(fecha).toLocaleDateString('es-CL', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  trackByChat(index: number, chat: Chat): string {
    return chat.conversacion_id;
  }
}