import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  IonTabs,
  IonTabBar,
  IonTabButton,
  IonLabel,
  IonButton,
  IonIcon
} from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { addIcons } from 'ionicons';
import {
  chatbubblesOutline,
  searchOutline,
  sparklesOutline,
  peopleOutline,
  personCircleOutline
} from 'ionicons/icons';
import { ApiService } from '../../servicios/api';

interface PerfilResumen {
  nick: string;
  avatar_url: string | null;
}

@Component({
  selector: 'app-tabs',
  templateUrl: './tabs.page.html',
  styleUrls: ['./tabs.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonTabs,
    IonTabBar,
    IonTabButton,
    IonLabel,
    IonButton,
    IonIcon
  ]
})
export class TabsPage implements OnInit, OnDestroy {
  perfil: PerfilResumen | null = null;

  private escucharPerfilActualizado = async () => {
    await this.cargarPerfil();
  };

  constructor(
    private router: Router,
    private apiService: ApiService
  ) {
    addIcons({
      chatbubblesOutline,
      searchOutline,
      sparklesOutline,
      peopleOutline,
      personCircleOutline
    });
  }

  async ngOnInit() {
    window.addEventListener('perfil-actualizado', this.escucharPerfilActualizado);
    await this.cargarPerfil();
  }

  ngOnDestroy() {
    window.removeEventListener('perfil-actualizado', this.escucharPerfilActualizado);
  }

  async ionViewWillEnter() {
    await this.cargarPerfil();
  }

  async cargarPerfil() {
    try {
      const respuesta = await this.apiService.post<{ perfil: PerfilResumen }>(
        'ms-perfil',
        { accion: 'obtener_mi_perfil' }
      );

      this.perfil = respuesta.perfil;
    } catch {
      this.perfil = null;
    }
  }

  irAPerfil() {
    this.router.navigate(['/tabs/perfil']);
  }
}