import { Component, OnInit } from '@angular/core';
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
  IonCardContent
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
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
  selector: 'app-personajes',
  templateUrl: './personajes.page.html',
  styleUrls: ['./personajes.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButton,
    IonText,
    IonSpinner,
    IonCard,
    IonCardContent
  ]
})
export class PersonajesPage implements OnInit {
  personajes: Personaje[] = [];
  cargando = true;
  error = '';

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.cargarPersonajes();
  }

  async ionViewWillEnter() {
    await this.cargarPersonajes();
  }

  async cargarPersonajes() {
    this.error = '';
    this.cargando = true;

    try {
      const respuesta = await this.apiService.post<{ personajes: Personaje[] }>(
        'ms-personaje',
        { accion: 'listar' }
      );

      this.personajes = respuesta.personajes ?? [];
    } catch (error: any) {
      this.error = error.message ?? 'No se pudieron cargar los personajes.';
    } finally {
      this.cargando = false;
    }
  }

  crearPersonaje() {
    this.router.navigate(['/tabs/personaje-form']);
  }
  verFicha(personaje: Personaje) {
    this.router.navigate(['/tabs/personaje', personaje.id]);
  }
}