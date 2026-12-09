import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AutenticacionService } from '../services/autenticacion-service';

export const rolGuard: CanActivateFn = route => {
  const auth = inject(AutenticacionService);
  const router = inject(Router);
  const sesion = auth.sesion();
  if (!sesion?.token) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: router.url } });
  }

  const rolesPermitidos = route.data['roles'] as string[] | undefined;
  return !rolesPermitidos || rolesPermitidos.includes(sesion.rol)
    ? true
    : router.createUrlTree(['/carta']);
};
