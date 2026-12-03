import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { UsuarioCreateDto, UsuarioDto, UsuarioUpdateDto } from './usuario.dto';
import { paraModel } from './usuario.mapper';
import { Usuario } from './usuario.model';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly resource = `${environment.apiBaseUrl}/usuarios`;

  listar(): Observable<Usuario[]> {
    return this.http.get<UsuarioDto[]>(this.resource).pipe(map((itens) => itens.map(paraModel)));
  }

  buscar(id: number): Observable<Usuario> {
    return this.http.get<UsuarioDto>(`${this.resource}/${id}`).pipe(map(paraModel));
  }

  criar(dados: UsuarioCreateDto): Observable<Usuario> {
    return this.http.post<UsuarioDto>(this.resource, dados).pipe(map(paraModel));
  }

  atualizar(id: number, dados: UsuarioUpdateDto): Observable<Usuario> {
    return this.http.put<UsuarioDto>(`${this.resource}/${id}`, dados).pipe(map(paraModel));
  }

  /** Define uma senha provisória; o usuário é obrigado a trocá-la no próximo login. */
  redefinirSenha(id: number, novaSenha: string): Observable<void> {
    return this.http.post<void>(`${this.resource}/${id}/redefinir-senha`, { nova_senha: novaSenha });
  }
}
