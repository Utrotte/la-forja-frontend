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
  selector: 'app-personaje-detalle',
  templateUrl: './personaje-detalle.page.html',
  styleUrls: ['./personaje-detalle.page.scss'],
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
    IonSpinner,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardTitle
  ]
})
export class PersonajeDetallePage implements OnInit {
  personajeId = '';
  personaje: Personaje | null = null;

  cargando = true;
  eliminando = false;
  error = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService
  ) {}

    async ngOnInit() {
      this.personajeId = this.route.snapshot.paramMap.get('personaje_id') ?? '';
    }

    async ionViewWillEnter() {
      this.personajeId = this.route.snapshot.paramMap.get('personaje_id') ?? '';
      await this.cargarPersonaje();
    }

  async cargarPersonaje() {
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

      this.personaje = respuesta.personaje;
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo cargar la ficha del personaje.';
    } finally {
      this.cargando = false;
    }
  }

    editarPersonaje() {
      if (!this.personaje) {
        return;
      }

      this.router.navigate(['/tabs/personaje-form', this.personaje.id]);
    }

  async eliminarPersonaje() {
    if (!this.personaje) {
      return;
    }

    const confirmar = confirm(`¿Eliminar a ${this.personaje.nombre}? Esta acción no se puede deshacer.`);

    if (!confirmar) {
      return;
    }

    try {
      this.eliminando = true;

      await this.apiService.post(
        'ms-personaje',
        {
          accion: 'eliminar',
          personaje_id: this.personaje.id
        }
      );

      await this.router.navigateByUrl('/tabs/personajes');
    } catch (error: any) {
      this.error = error.message ?? 'No se pudo eliminar el personaje.';
    } finally {
      this.eliminando = false;
    }
  }
}