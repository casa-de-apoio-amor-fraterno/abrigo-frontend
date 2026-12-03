import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { environment } from '../../../environments/environment';

/** Espelha `SessaoResponse` (abrigo-backend, app/features/auth/schemas.py) —
 * sem DTO/mapper próprio porque a sessão é pequena e não tem tela dedicada;
 * `usuario_id` fica em snake_case de propósito, é o payload exato da API. */
export interface Sessao {
  nome: string;
  token: string;
  perfil: string;
  usuario_id: number;
  /** True => a API só libera `/auth/alterar-senha` até a senha ser trocada. */
  trocar_senha: boolean;
}

export interface LoginPayload {
  usuario: string;
  senha: string;
}

export const CHAVE_TOKEN = 'abrigo.token';
const CHAVE_SESSAO = 'abrigo.sessao';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly resource = `${environment.apiBaseUrl}/auth`;

  readonly sessao = signal<Sessao | null>(this.lerSessaoPersistida());

  login(payload: LoginPayload): Observable<Sessao> {
    return this.http.post<Sessao>(`${this.resource}/login`, payload).pipe(
      tap((sessao) => {
        this.sessao.set(sessao);
        localStorage.setItem(CHAVE_TOKEN, sessao.token);
        localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
      })
    );
  }

  /** Troca a própria senha; ao concluir, libera o uso do sistema. */
  alterarSenha(senhaAtual: string, novaSenha: string): Observable<void> {
    return this.http
      .post<void>(`${this.resource}/alterar-senha`, { senha_atual: senhaAtual, nova_senha: novaSenha })
      .pipe(tap(() => this.marcarSenhaTrocada()));
  }

  precisaTrocarSenha(): boolean {
    return this.sessao()?.trocar_senha === true;
  }

  /** Chamado quando a API responde 403 "Troca de senha obrigatória" (sessão
   * antiga, sem a flag no localStorage). */
  exigirTrocaDeSenha(): void {
    this.atualizarSessao({ trocar_senha: true });
  }

  private marcarSenhaTrocada(): void {
    this.atualizarSessao({ trocar_senha: false });
  }

  private atualizarSessao(parcial: Partial<Sessao>): void {
    const atual = this.sessao();
    if (!atual) {
      return;
    }
    const nova = { ...atual, ...parcial };
    this.sessao.set(nova);
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(nova));
  }

  logout(): void {
    this.sessao.set(null);
    localStorage.removeItem(CHAVE_TOKEN);
    localStorage.removeItem(CHAVE_SESSAO);
  }

  estaAutenticado(): boolean {
    return this.sessao() !== null || Boolean(localStorage.getItem(CHAVE_TOKEN));
  }

  temPerfil(...perfis: string[]): boolean {
    const perfilAtual = this.sessao()?.perfil;
    return perfilAtual !== undefined && perfis.includes(perfilAtual);
  }

  private lerSessaoPersistida(): Sessao | null {
    const bruto = localStorage.getItem(CHAVE_SESSAO);
    if (!bruto) {
      return null;
    }
    try {
      return JSON.parse(bruto) as Sessao;
    } catch {
      return null;
    }
  }
}
