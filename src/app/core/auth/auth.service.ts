import { HttpClient } from '@angular/common/http';
import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { Observable, finalize, map, of, shareReplay, switchMap, tap } from 'rxjs';

import { environment } from '../../../environments/environment';

const SETOR = 'abrigo';
const CHAVE_IDA = 'abrigo.idaAoLogin';
const INTERVALO_MINIMO_MS = 10_000;

/** Gravadas pelo login antigo do Abrigo, que guardava o token no navegador. */
const CHAVES_LOGIN_ANTIGO = ['abrigo.token', 'abrigo.sessao'];

export type Perfil = 'geral' | 'assistente_social';

interface SessaoCaafDto {
  token: string;
  nome: string;
  foto?: string | null;
  setores: { chave: string; perfil: string }[];
}

interface UsuarioAbrigoDto {
  id: number;
  nome: string;
  perfil: Perfil;
}

export interface Sessao {
  token: string;
  nome: string;
  perfil: Perfil;
  /** A do perfil no CAAF, pronta para o `src` da imagem. */
  foto?: string | null;
  /** Id do usuário no Abrigo (não o do CAAF), gravado nos registros. */
  usuario_id: number;
}

/**
 * O login é do CAAF. O Abrigo só pede um token novo usando o cookie dele
 * (`renovar`) e, sem sessão, manda a pessoa para a tela de entrada do CAAF.
 * O token fica só na memória.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly janela = inject(DOCUMENT).defaultView!;
  private renovacao: Observable<Sessao | null> | null = null;
  private saindo = false;

  readonly sessao = signal<Sessao | null>(null);
  readonly urlCaaf = signal<string | null>(null);

  constructor() {
    try {
      CHAVES_LOGIN_ANTIGO.forEach((chave) => this.janela.localStorage.removeItem(chave));
    } catch {
      // localStorage indisponível (modo privado, etc.) — não há o que limpar.
    }
  }

  /** Devolve `null` se a pessoa entrou no CAAF, mas não tem acesso ao Abrigo.
   * Chamadas simultâneas aproveitam a mesma renovação. */
  renovar(): Observable<Sessao | null> {
    this.renovacao ??= this.obterUrlCaaf().pipe(
      switchMap((url) =>
        this.http.post<SessaoCaafDto>(`${url}/api/auth/renovar`, null, { withCredentials: true }),
      ),
      switchMap((dto) => this.montarSessao(dto)),
      tap({
        next: (s) => {
          this.sessao.set(s);
          this.janela.sessionStorage.removeItem(CHAVE_IDA);
        },
        error: () => this.sessao.set(null),
      }),
      finalize(() => (this.renovacao = null)),
      shareReplay(1),
    );
    return this.renovacao;
  }

  temPerfil(...perfis: Perfil[]): boolean {
    const atual = this.sessao()?.perfil;
    return atual !== undefined && perfis.includes(atual);
  }

  /** Leva ao login do CAAF. Devolve `false` se acabou de voltar de lá sem
   * sessão: insistir deixaria a pessoa presa indo e voltando. */
  irParaLogin(): boolean {
    if (this.saindo) {
      return true; // várias chamadas falharam juntas; a página já está saindo
    }
    const url = this.urlCaaf();
    const ultima = Number(this.janela.sessionStorage.getItem(CHAVE_IDA) ?? 0);
    if (!url || Date.now() - ultima < INTERVALO_MINIMO_MS) {
      return false;
    }
    this.saindo = true;
    this.janela.sessionStorage.setItem(CHAVE_IDA, String(Date.now()));
    this.janela.location.assign(`${url}/entrar?setor=${SETOR}`);
    return true;
  }

  sair(): void {
    const url = this.urlCaaf();
    const voltar = () => this.janela.location.assign(`${url}/entrar?setor=${SETOR}`);
    this.http
      .post(`${url}/api/auth/sair`, null, { withCredentials: true })
      .subscribe({ next: voltar, error: voltar });
  }

  /** O CAAF diz quem é a pessoa; o Abrigo, qual é o id dela nos registros daqui. */
  private montarSessao(dto: SessaoCaafDto): Observable<Sessao | null> {
    if (!dto.setores.some((s) => s.chave === SETOR)) {
      return of(null);
    }
    return this.http
      .get<UsuarioAbrigoDto>(`${environment.apiBaseUrl}/auth/eu`, {
        headers: { Authorization: `Bearer ${dto.token}` },
      })
      .pipe(
        map((u) => ({
          token: dto.token,
          nome: u.nome,
          foto: dto.foto,
          perfil: u.perfil,
          usuario_id: u.id,
        })),
      );
  }

  private obterUrlCaaf(): Observable<string> {
    const conhecida = this.urlCaaf();
    return conhecida
      ? of(conhecida)
      : this.http.get<{ url_caaf: string }>(`${environment.apiBaseUrl}/config`).pipe(
          map((c) => c.url_caaf),
          tap((url) => this.urlCaaf.set(url)),
        );
  }
}
