import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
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
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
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
export class LoginPage {
  correo = '';
  password = '';

  correoRecuperacion = '';
  mostrarRecuperacion = false;

  cargando = false;
  recuperando = false;

  error = '';
  mensaje = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  async ingresar() {
    this.error = '';
    this.mensaje = '';
    this.mostrarRecuperacion = false;

    if (!this.correo.trim() || !this.password) {
      this.error = 'Debes ingresar correo y contraseña.';
      return;
    }

    try {
      this.cargando = true;

      await this.authService.login(this.correo.trim(), this.password);
      await this.router.navigateByUrl('/tabs/chats');
    } catch (error: any) {
      this.error = this.traducirErrorLogin(error.message);

      // Guardamos el correo escrito para usarlo si el usuario decide recuperar contraseña.
      this.correoRecuperacion = this.correo.trim();

      // Importante: no abrimos el formulario automáticamente.
      this.mostrarRecuperacion = false;
    } finally {
      this.cargando = false;
    }
  }

  traducirErrorLogin(mensajeOriginal: string): string {
    const mensaje = (mensajeOriginal ?? '').toLowerCase();

    if (mensaje.includes('invalid login credentials')) {
      return 'Credenciales incorrectas.';
    }

    if (mensaje.includes('email not confirmed')) {
      return 'Debes confirmar tu correo antes de iniciar sesión.';
    }

    return 'No se pudo iniciar sesión.';
  }

  mostrarFormularioRecuperacion() {
    this.mensaje = '';
    this.mostrarRecuperacion = true;

    if (!this.correoRecuperacion && this.correo) {
      this.correoRecuperacion = this.correo.trim();
    }
  }

  async recuperarPassword() {
    this.error = '';
    this.mensaje = '';

    if (!this.correoRecuperacion.trim()) {
      this.error = 'Debes ingresar el correo con el que te registraste.';
      this.mostrarRecuperacion = true;
      return;
    }

    try {
      this.recuperando = true;

      /*
        Recuperación simulada por ahora.

        No podemos enviar "tu contraseña es X" porque Supabase no guarda
        la contraseña real. La guarda cifrada/hasheada por seguridad.

        Más adelante podemos implementar recuperación real con enlace
        de cambio de contraseña usando Supabase Auth.
      */

      await new Promise((resolve) => setTimeout(resolve, 800));

      this.mensaje =
        'Recibirás un correo con instrucciones para recuperar tu contraseña.';

      // Dejamos visible la sección para que el usuario pueda ver el mensaje.
      this.mostrarRecuperacion = true;
      this.error = '';
    } catch {
      this.error = 'No se pudo procesar la recuperación de contraseña.';
      this.mostrarRecuperacion = true;
    } finally {
      this.recuperando = false;
    }
  }
}