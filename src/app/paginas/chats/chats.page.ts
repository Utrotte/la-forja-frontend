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

  constructor(
    private apiService: ApiService,
    private supabaseService: SupabaseService,
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef
  ) {}

  async ionViewWillEnter() {
    await this.cargarUsuarioActual();
    await this.cargarChats(true);
    this.activarRealtimeChats();
  }

  ngOnDestroy() {
    this.desactivarRealtimeChats();
  }

  async cargarUsuarioActual() {
    const usuario = await this.supabaseService.obtenerUsuarioActual();
    this.miUsuarioId = usuario?.id ?? '';
  }

  async cargarChats(mostrarCargando = true, conversacionAnimada?: string) {
    this.error = '';

    if (mostrarCargando) {
      this.cargando = true;
    }

    try {
      const respuesta: any = await this.apiService.post(
        'ms-chat',
        { accion: 'listar_chats' }
      );

      this.chats = respuesta.chats ?? respuesta.conversaciones ?? [];

      if (conversacionAnimada) {
        this.conversacionesAnimadas.add(conversacionAnimada);

        setTimeout(() => {
          this.conversacionesAnimadas.delete(conversacionAnimada);
          this.changeDetectorRef.detectChanges();
        }, 1200);
      }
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

          const emisorId =
            mensajeNuevo.emisor_id ??
            mensajeNuevo.remitente_id ??
            mensajeNuevo.usuario_id ??
            mensajeNuevo.autor_id ??
            null;

          if (conversacionId && emisorId && emisorId !== this.miUsuarioId) {
            this.conversacionesConNuevoMensaje.add(conversacionId);
          }

          await this.cargarChats(false, conversacionId);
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

    this.marcarChatComoVisto(chat);
    this.router.navigate(['/tabs/chat', chat.conversacion_id]);
  }

  marcarChatComoVisto(chat: Chat) {
    this.conversacionesConNuevoMensaje.delete(chat.conversacion_id);
    chat.tiene_mensajes_no_leidos = false;
    chat.mensajes_no_leidos = 0;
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