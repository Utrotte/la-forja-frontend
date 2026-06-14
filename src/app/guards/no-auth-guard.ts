import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SupabaseService } from '../servicios/supabase';

export const noAuthGuard: CanActivateFn = async () => {
  const supabaseService = inject(SupabaseService);
  const router = inject(Router);

  const sesion = await supabaseService.obtenerSesion();

  if (sesion) {
    return router.createUrlTree(['/tabs/chats']);
  }

  return true;
};