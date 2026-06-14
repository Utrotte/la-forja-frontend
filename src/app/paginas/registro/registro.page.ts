import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonItem,
  IonInput,
  IonButton,
  IonText,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle
} from '@ionic/angular/standalone';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../servicios/auth';

@Component({
  selector: 'app-registro',
  templateUrl: './registro.page.html',
  styleUrls: ['./registro.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonContent,
    IonItem,
    IonInput,
    IonButton,
    IonText,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardTitle
  ]
})
export class RegistroPage {
  nombre = '';
  apellido = '';
  nick = '';
  correo = '';
  password = '';
  confirmarPassword = '';

  cargando = false;
  error = '';
  mensaje = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  async registrarse() {
    this.error = '';
    this.mensaje = '';

    if (!this.nombre || !this.apellido || !this.nick || !this.correo || !this.password || !this.confirmarPassword) {
      this.error = 'Debes completar todos los campos.';
      return;
    }

    if (this.nick.trim().length < 3) {
      this.error = 'El nick debe tener al menos 3 caracteres.';
      return;
    }

    if (this.password !== this.confirmarPassword) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }

    const errorPassword = this.authService.validarPassword(this.password);

    if (errorPassword) {
      this.error = errorPassword;
      return;
    }

    try {
      this.cargando = true;

      await this.authService.registro(
        this.nombre.trim(),
        this.apellido.trim(),
        this.nick.trim(),
        this.correo.trim(),
        this.password
      );

      /*
        Supabase puede dejar la sesión iniciada automáticamente después del registro.
        Cerramos sesión para obligar al usuario a iniciar sesión manualmente.
      */
      await this.authService.cerrarSesion();

      this.mensaje = 'Cuenta creada correctamente. Ahora inicia sesión con tus credenciales.';

      setTimeout(() => {
        this.router.navigateByUrl('/login');
      }, 1200);
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo crear la cuenta.';
    } finally {
      this.cargando = false;
    }
  }
}