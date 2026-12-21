import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

import { descreverErroHttp } from './api-error';

/** Só registra o erro. Sessão vencida (401) é tratada no `authInterceptor`. */
export const apiErrorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      console.error(descreverErroHttp(error.error));
      return throwError(() => error);
    }),
  );
