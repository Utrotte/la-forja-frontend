import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonBackButton,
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
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../servicios/api';

interface Personaje {
  id: string;
  nombre: string;
  clase: string;
  raza_especie: string;
  nivel: number;
  trasfondo: string;
  imagen_url: string | null;
  creado_en: string;
  actualizado_en: string;
}

@Component({
  selector: 'app-personaje-form',
  templateUrl: './personaje-form.page.html',
  styleUrls: ['./personaje-form.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonBackButton,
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
export class PersonajeFormPage implements OnInit {
  personajeId: string | null = null;
  modoEdicion = false;

  nombre = '';
  clase = '';
  razaEspecie = '';
  nivel = 1;
  trasfondo = '';
  imagenUrl = '';

  cargando = false;
  guardando = false;
  error = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService
  ) {}

  async ngOnInit() {
    this.personajeId = this.route.snapshot.paramMap.get('personaje_id');
    this.modoEdicion = !!this.personajeId;

    if (this.modoEdicion) {
      await this.cargarPersonaje();
    }
  }

  async cargarPersonaje() {
    if (!this.personajeId) {
      return;
    }

    this.error = '';
    this.cargando = true;

    try {
      const respuesta = await this.apiService.post<{ personaje: Personaje }>(
        'ms-personaje',
        {
          accion: 'obtener',
          personaje_id: this.personajeId
        }
      );

      const personaje = respuesta.personaje;

      this.nombre = personaje.nombre;
      this.clase = personaje.clase;
      this.razaEspecie = personaje.raza_especie;
      this.nivel = personaje.nivel;
      this.trasfondo = personaje.trasfondo;
      this.imagenUrl = personaje.imagen_url ?? '';
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo cargar el personaje.';
    } finally {
      this.cargando = false;
    }
  }

  async guardarPersonaje() {
    this.error = '';

    if (!this.nombre.trim() || !this.clase.trim() || !this.razaEspecie.trim()) {
      this.error = 'Debes completar nombre, clase y raza/especie.';
      return;
    }

    if (!this.nivel || this.nivel < 1) {
      this.error = 'El nivel debe ser mayor o igual a 1.';
      return;
    }

    try {
      this.guardando = true;

      if (this.modoEdicion && this.personajeId) {
        const respuesta = await this.apiService.post(
          'ms-personaje',
          {
            accion: 'actualizar',
            personaje_id: this.personajeId,
            nombre: this.nombre.trim(),
            clase: this.clase.trim(),
            raza_especie: this.razaEspecie.trim(),
            nivel: Number(this.nivel),
            trasfondo: this.trasfondo.trim(),
            imagen_url: this.imagenUrl.trim() || null
          }
        );

        console.log('Personaje actualizado:', respuesta);

        await this.router.navigate(['/tabs/personaje', this.personajeId], {
          replaceUrl: true
        });
      } else {
        const respuesta = await this.apiService.post<{ personaje_id: string }>(
          'ms-personaje',
          {
            accion: 'crear',
            nombre: this.nombre.trim(),
            clase: this.clase.trim(),
            raza_especie: this.razaEspecie.trim(),
            nivel: Number(this.nivel),
            trasfondo: this.trasfondo.trim(),
            imagen_url: this.imagenUrl.trim() || null
          }
        );

        await this.router.navigate(['/tabs/personaje', respuesta.personaje_id]);
      }
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo guardar el personaje.';
    } finally {
      this.guardando = false;
    }
  }
}