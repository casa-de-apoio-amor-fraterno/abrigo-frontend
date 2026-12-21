import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

/** Chamadas que fazem parte da própria renovação: não podem disparar outra. */
const FORA = [`${environment.apiBaseUrl}/config`, `${environment.apiBaseUrl}/auth/eu`];

/** Envia o token e, quando ele vence, renova e repete a chamada uma vez. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(`${environment.apiBaseUrl}/`) || FORA.includes(req.url)) {
    return next(req);
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  const comToken = (r: HttpRequest<unknown>) => {
    const token = auth.sessao()?.token;
    return token ? r.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : r;
  };

  return next(comToken(req)).pipe(
    catchError((erro: HttpErrorResponse) => {
      if (erro.status !== 401) {
        return throwError(() => erro);
      }
      return auth.renovar().pipe(
        catchError((falha: HttpErrorResponse) => {
          // CAAF fora do ar não é falta de login: a tela mostra o erro e a
          // pessoa não perde o que estava preenchendo.
          if (falha.status === 401 && !auth.irParaLogin()) {
            void router.navigate(['/aviso', 'sessao']);
          }
          return throwError(() => (falha.status === 401 ? erro : falha));
        }),
        switchMap((sessao) => {
          if (!sessao) {
            void router.navigate(['/aviso', 'sem-acesso']);
            return throwError(() => erro);
          }
          return next(comToken(req));
        }),
      );
    }),
  );
};
