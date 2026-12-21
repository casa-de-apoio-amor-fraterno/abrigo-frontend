import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';

import { AuthService } from './auth.service';

/** Só esconde a tela; quem barra de verdade é o backend. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const aviso = (motivo: string) => router.createUrlTree(['/aviso', motivo]);

  if (auth.sessao()) {
    return true;
  }
  return auth.renovar().pipe(
    map((sessao) => (sessao ? true : aviso('sem-acesso'))),
    catchError((erro: HttpErrorResponse) => {
      if (erro.status !== 401) {
        return of(aviso('indisponivel'));
      }
      return of(auth.irParaLogin() ? false : aviso('sessao'));
    }),
  );
};
