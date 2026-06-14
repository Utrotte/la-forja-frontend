import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonItem,
  IonInput,
  IonTextarea,
  IonButton,
  IonText,
  IonSpinner,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { ApiService } from '../../servicios/api';
import { AuthService } from '../../servicios/auth';

interface Perfil {
  id: string;
  codigo_publico: string;
  nombre: string;
  apellido: string;
  nick: string;
  nick_normalizado: string;
  correo: string;
  descripcion: string | null;
  avatar_url: string | null;
  creado_en: string;
  actualizado_en: string;
}

@Component({
  selector: 'app-perfil',
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonItem,
    IonInput,
    IonTextarea,
    IonButton,
    IonText,
    IonSpinner,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardTitle
  ]
})
export class PerfilPage implements OnInit {
  perfil: Perfil | null = null;

  modoEdicion = false;

  nick = '';
  descripcion = '';
  avatarUrl = '';

  cargando = true;
  guardando = false;
  error = '';
  mensaje = '';

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.cargarPerfil();
  }

  async ionViewWillEnter() {
    if (!this.modoEdicion) {
      await this.cargarPerfil();
    }
  }

  async cargarPerfil() {
    this.error = '';
    this.cargando = true;

    try {
      const respuesta = await this.apiService.post<{ perfil: Perfil }>(
        'ms-perfil',
        { accion: 'obtener_mi_perfil' }
      );

      this.perfil = respuesta.perfil;
      this.cargarFormularioDesdePerfil();
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo cargar el perfil.';
    } finally {
      this.cargando = false;
    }
  }

  cargarFormularioDesdePerfil() {
    if (!this.perfil) {
      return;
    }

    this.nick = this.perfil.nick;
    this.descripcion = this.perfil.descripcion ?? '';
    this.avatarUrl = this.perfil.avatar_url ?? '';
  }

  activarEdicion() {
    this.error = '';
    this.mensaje = '';
    this.cargarFormularioDesdePerfil();
    this.modoEdicion = true;
  }

  cancelarEdicion() {
    this.error = '';
    this.mensaje = '';
    this.cargarFormularioDesdePerfil();
    this.modoEdicion = false;
  }

  async guardarPerfil() {
    this.error = '';
    this.mensaje = '';

    if (!this.perfil) {
      this.error = 'No hay perfil cargado.';
      return;
    }

    if (!this.nick.trim()) {
      this.error = 'El nick no puede estar vacío.';
      return;
    }

    if (this.nick.trim().length < 3) {
      this.error = 'El nick debe tener al menos 3 caracteres.';
      return;
    }

    try {
      this.guardando = true;

      await this.apiService.post(
        'ms-perfil',
        {
          accion: 'actualizar_mi_perfil',

          // No se editan desde la app, pero se mantienen para no romper backend.
          nombre: this.perfil.nombre,
          apellido: this.perfil.apellido,

          nick: this.nick.trim(),
          descripcion: this.descripcion.trim(),
          avatar_url: this.avatarUrl.trim() || null
        }
      );

      await this.cargarPerfil();

      window.dispatchEvent(new Event('perfil-actualizado'));

      this.modoEdicion = false;
      this.mensaje = 'Perfil actualizado correctamente.';
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo actualizar el perfil.';
    } finally {
      this.guardando = false;
    }
  }

  async cerrarSesion() {
    await this.authService.cerrarSesion();
    await this.router.navigateByUrl('/login');
  }

  obtenerAvatar(): string | null {
    if (this.modoEdicion) {
      return this.avatarUrl.trim() || null;
    }

    return this.perfil?.avatar_url ?? null;
  }

  obtenerInicial(): string {
    return this.perfil?.nick?.charAt(0).toUpperCase() ?? '?';
  }
  formatearFechaPerfil(fecha?: string | null): string {
    if (!fecha) {
      return 'fecha no disponible';
    }

    return new Intl.DateTimeFormat('es-CL', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    }).format(new Date(fecha));
  }
}