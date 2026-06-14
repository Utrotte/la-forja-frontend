import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { noAuthGuard } from './guards/no-auth-guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full'
  },
  {
    path: 'login',
    canActivate: [noAuthGuard],
    loadComponent: () =>
      import('./paginas/login/login.page').then((m) => m.LoginPage)
  },
  {
    path: 'registro',
    canActivate: [noAuthGuard],
    loadComponent: () =>
      import('./paginas/registro/registro.page').then((m) => m.RegistroPage)
  },
  {
    path: 'tabs',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./paginas/tabs/tabs.page').then((m) => m.TabsPage),
    children: [
      {
        path: '',
        redirectTo: 'chats',
        pathMatch: 'full'
      },
      {
        path: 'chats',
        loadComponent: () =>
          import('./paginas/chats/chats.page').then((m) => m.ChatsPage)
      },
      {
        path: 'chat/:conversacion_id',
        loadComponent: () =>
          import('./paginas/chat-detalle/chat-detalle.page').then((m) => m.ChatDetallePage)
      },
      {
        path: 'buscar',
        loadComponent: () =>
          import('./paginas/buscar/buscar.page').then((m) => m.BuscarPage)
      },
      {
        path: 'perfil-publico/:usuario_id',
        loadComponent: () =>
          import('./paginas/perfil-publico/perfil-publico.page').then((m) => m.PerfilPublicoPage)
      },
      {
        path: 'chatbot',
        loadComponent: () =>
          import('./paginas/chatbot/chatbot.page').then((m) => m.ChatbotPage)
      },
      {
        path: 'personajes',
        loadComponent: () =>
          import('./paginas/personajes/personajes.page').then((m) => m.PersonajesPage)
      },
      {
        path: 'personaje/:personaje_id',
        loadComponent: () =>
          import('./paginas/personaje-detalle/personaje-detalle.page').then((m) => m.PersonajeDetallePage)
      },
      {
        path: 'personaje-form',
        loadComponent: () =>
          import('./paginas/personaje-form/personaje-form.page').then((m) => m.PersonajeFormPage)
      },
      {
        path: 'personaje-form/:personaje_id',
        loadComponent: () =>
          import('./paginas/personaje-form/personaje-form.page').then((m) => m.PersonajeFormPage)
      },
      {
        path: 'perfil',
        loadComponent: () =>
          import('./paginas/perfil/perfil.page').then((m) => m.PerfilPage)
      }
    ]
  },
  {
    path: 'home',
    redirectTo: 'tabs/chats',
    pathMatch: 'full'
  },
  {
    path: 'personaje-detalle',
    loadComponent: () => import('./paginas/personaje-detalle/personaje-detalle.page').then( m => m.PersonajeDetallePage)
  },
  {
    path: 'personaje-form',
    loadComponent: () => import('./paginas/personaje-form/personaje-form.page').then( m => m.PersonajeFormPage)
  },
  {
    path: 'perfil-publico',
    loadComponent: () => import('./paginas/perfil-publico/perfil-publico.page').then( m => m.PerfilPublicoPage)
  }
];