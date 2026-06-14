import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonSearchbar,
  IonButton,
  IonText,
  IonSpinner,
  IonCard,
  IonCardContent
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { ApiService } from '../../servicios/api';

interface PerfilPublico {
  id: string;
  codigo_publico: string;
  nick: string;
  descripcion: string | null;
  avatar_url: string | null;
}

@Component({
  selector: 'app-buscar',
  templateUrl: './buscar.page.html',
  styleUrls: ['./buscar.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonSearchbar,
    IonButton,
    IonText,
    IonSpinner,
    IonCard,
    IonCardContent
  ]
})
export class BuscarPage {
  busqueda = '';
  resultados: PerfilPublico[] = [];

  cargando = false;
  iniciandoChat = false;
  error = '';
  mensaje = '';

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {}

  async buscarUsuarios() {
    this.error = '';
    this.mensaje = '';
    this.resultados = [];

    const texto = this.busqueda.trim();

    if (!texto) {
      this.error = 'Debes ingresar un nick para buscar.';
      return;
    }

    try {
      this.cargando = true;

      const respuesta = await this.apiService.post<{ resultados: PerfilPublico[] }>(
        'ms-busqueda',
        {
          accion: 'buscar',
          busqueda: texto
        }
      );

      this.resultados = respuesta.resultados ?? [];

      if (this.resultados.length === 0) {
        this.mensaje = 'No se encontraron usuarios con ese nick.';
      }
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo realizar la búsqueda.';
    } finally {
      this.cargando = false;
    }
  }

  verPerfilPublico(usuario: PerfilPublico) {
    this.router.navigate(['/tabs/perfil-publico', usuario.id], {
      state: {
        usuario
      }
    });
  }

  async hablarConUsuario(usuario: PerfilPublico, evento?: Event) {
    this.error = '';
    this.mensaje = '';

    if (evento) {
      evento.stopPropagation();
    }

    try {
      this.iniciandoChat = true;

      const respuesta = await this.apiService.post<{ conversacion_id: string }>(
        'ms-chat',
        {
          accion: 'crear_o_obtener_conversacion',
          otro_usuario_id: usuario.id
        }
      );

      await this.router.navigate(['/tabs/chat', respuesta.conversacion_id], {
        queryParams: {
          nick: usuario.nick
        }
      });
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo iniciar la conversación.';
    } finally {
      this.iniciandoChat = false;
    }
  }

  obtenerInicial(usuario: PerfilPublico): string {
    return usuario.nick.charAt(0).toUpperCase();
  }
}