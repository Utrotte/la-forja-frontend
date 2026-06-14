import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';
import { SupabaseService } from './supabase';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  constructor(private supabaseService: SupabaseService) {}

  async post<T>(microservicio: string, body: any): Promise<T> {
    const sesion = await this.supabaseService.obtenerSesion();

    if (!sesion?.access_token) {
      throw new Error('No hay sesión activa.');
    }

    const respuesta = await fetch(`${environment.functionsUrl}/${microservicio}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${sesion.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    const data = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(data.error ?? 'Error al llamar al microservicio.');
    }

    return data as T;
  }
}