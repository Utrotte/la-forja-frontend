import { Injectable } from '@angular/core';
import { SupabaseService } from './supabase';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  constructor(private supabaseService: SupabaseService) {}

  async login(correo: string, password: string) {
    const { data, error } = await this.supabaseService.cliente.auth.signInWithPassword({
      email: correo,
      password
    });

    if (error) {
      throw error;
    }

    return data;
  }

  async registro(
    nombre: string,
    apellido: string,
    nick: string,
    correo: string,
    password: string
  ) {
    const { data, error } = await this.supabaseService.cliente.auth.signUp({
      email: correo,
      password,
      options: {
        data: {
          nombre,
          apellido,
          nick
        }
      }
    });

    if (error) {
      throw error;
    }

    return data;
  }

  async cerrarSesion() {
    return this.supabaseService.cerrarSesion();
  }

  validarPassword(password: string): string | null {
    if (password.length < 8) {
      return 'La contraseña debe tener mínimo 8 caracteres.';
    }

    if (!/[A-Z]/.test(password)) {
      return 'La contraseña debe tener al menos una mayúscula.';
    }

    if (!/[a-z]/.test(password)) {
      return 'La contraseña debe tener al menos una minúscula.';
    }

    if (!/[0-9]/.test(password)) {
      return 'La contraseña debe tener al menos un número.';
    }

    if (!/[A-Za-z]/.test(password)) {
      return 'La contraseña debe tener letras.';
    }

    return null;
  }
}