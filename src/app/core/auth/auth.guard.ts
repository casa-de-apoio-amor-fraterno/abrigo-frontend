import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.estaAutenticado()) {
    return router.createUrlTree(['/login']);
  }

  // Usuário migrado do legado (ou com senha redefinida por um administrador)
  // só usa o sistema depois de trocar a senha.
  if (auth.precisaTrocarSenha()) {
    return router.createUrlTree(['/trocar-senha']);
  }

  return true;
};

/** Guarda da própria tela de troca de senha: exige login, mas não a troca. */
export const trocaSenhaGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.estaAutenticado() ? true : router.createUrlTree(['/login']);
};
