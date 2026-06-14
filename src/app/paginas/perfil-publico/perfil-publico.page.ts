import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonBackButton,
  IonButton,
  IonText,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle
} from '@ionic/angular/standalone';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../servicios/api';

interface UsuarioPublico {
  id: string;
  codigo_publico: string;
  nick: string;
  descripcion: string | null;
  avatar_url: string | null;
}

@Component({
  selector: 'app-perfil-publico',
  templateUrl: './perfil-publico.page.html',
  styleUrls: ['./perfil-publico.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonButton,
    IonText,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardTitle
  ]
})
export class PerfilPublicoPage implements OnInit {
  usuarioId = '';
  usuario: UsuarioPublico | null = null;

  cargandoChat = false;
  error = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService
  ) {}

  ngOnInit() {
    this.usuarioId = this.route.snapshot.paramMap.get('usuario_id') ?? '';

    const estado = history.state;

    if (estado?.usuario) {
      this.usuario = estado.usuario;
    } else {
      this.error = 'No se pudo cargar el perfil público. Vuelve a buscar al usuario.';
    }
  }

  async hablarConUsuario() {
    this.error = '';

    if (!this.usuario) {
      this.error = 'No hay usuario seleccionado.';
      return;
    }

    try {
      this.cargandoChat = true;

      const respuesta = await this.apiService.post<{ conversacion_id: string }>(
        'ms-chat',
        {
          accion: 'crear_o_obtener_conversacion',
          otro_usuario_id: this.usuario.id
        }
      );

      await this.router.navigate(['/tabs/chat', respuesta.conversacion_id]);
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo iniciar la conversación.';
    } finally {
      this.cargandoChat = false;
    }
  }

  volverABuscar() {
    this.router.navigate(['/tabs/buscar']);
  }

  obtenerInicial(): string {
    return this.usuario?.nick?.charAt(0).toUpperCase() ?? '?';
  }
}