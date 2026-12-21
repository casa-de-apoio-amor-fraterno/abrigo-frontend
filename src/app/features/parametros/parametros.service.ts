import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';

interface ParametrosDto {
  emails_diretoria: string[];
  envio_configurado: boolean;
  atualizado_em: string | null;
  atualizado_por: string | null;
}

export interface Parametros {
  emailsDiretoria: string[];
  /** O servidor de e-mail está nas variáveis de ambiente do backend. */
  envioConfigurado: boolean;
  atualizadoEm: string | null;
  atualizadoPor: string | null;
}

function paraModel(dto: ParametrosDto): Parametros {
  return {
    emailsDiretoria: dto.emails_diretoria,
    envioConfigurado: dto.envio_configurado,
    atualizadoEm: dto.atualizado_em,
    atualizadoPor: dto.atualizado_por,
  };
}

/** Só o perfil `geral` acessa — ver abrigo-backend, app/features/parametros. */
@Injectable({ providedIn: 'root' })
export class ParametrosService {
  private readonly http = inject(HttpClient);
  private readonly resource = `${environment.apiBaseUrl}/parametros`;

  buscar(): Observable<Parametros> {
    return this.http.get<ParametrosDto>(this.resource).pipe(map(paraModel));
  }

  salvar(emailsDiretoria: string[]): Observable<Parametros> {
    return this.http
      .put<ParametrosDto>(this.resource, { emails_diretoria: emailsDiretoria })
      .pipe(map(paraModel));
  }
}
