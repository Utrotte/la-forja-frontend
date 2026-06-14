import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButton,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonText
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { ApiService } from '../servicios/api';
import { AuthService } from '../servicios/auth';

interface Perfil {
  id: string;
  codigo_publico: string;
  nombre: string;
  apellido: string;
  nick: string;
  nick_normalizado: string;
  correo: string;
  descripcion: string;
  avatar_url: string | null;
  creado_en: string;
  actualizado_en: string;
}

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButton,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonText
  ],
})
export class HomePage implements OnInit {
  perfil: Perfil | null = null;
  cargando = true;
  error = '';

  constructor(
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.cargarPerfil();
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
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo cargar el perfil.';
    } finally {
      this.cargando = false;
    }
  }

  async salir() {
    await this.authService.cerrarSesion();
    await this.router.navigateByUrl('/login');
  }
}
