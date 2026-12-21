import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { ActivatedRoute } from '@angular/router';

import { AuthService } from './auth.service';

const AVISOS: Record<string, { titulo: string; texto: string }> = {
  'sem-acesso': {
    titulo: 'Sem acesso ao Abrigo',
    texto: 'Peça a um administrador do CAAF para liberar este setor para você.',
  },
  sessao: {
    titulo: 'Não foi possível confirmar o login',
    texto: 'Você voltou do CAAF sem uma sessão válida. Entre de novo ou avise o administrador.',
  },
  indisponivel: {
    titulo: 'Não foi possível abrir o Abrigo',
    texto: 'O sistema ou o login do CAAF não respondeu. Tente de novo em alguns minutos.',
  },
};

@Component({
  selector: 'app-aviso-page',
  imports: [MatButtonModule],
  template: `
    <main class="aviso">
      <section class="aviso__cartao" role="alert">
        <h1>{{ aviso().titulo }}</h1>
        <p>{{ aviso().texto }}</p>
        <div class="aviso__acoes">
          @if (auth.urlCaaf(); as url) {
            <a mat-button [href]="url">Ir para o CAAF</a>
          }
          <a mat-flat-button class="aviso__principal" href="/">Tentar de novo</a>
        </div>
      </section>
    </main>
  `,
  styles: `
    .aviso {
      display: grid;
      place-items: center;
      min-height: 100vh;
      box-sizing: border-box;
      padding: 16px;
      background: var(--abrigo-bg);
    }

    .aviso__cartao {
      box-sizing: border-box;
      width: 100%;
      max-width: 440px;
      padding: 32px;
      border-radius: 16px;
      background: var(--abrigo-surface);
      box-shadow: 0 20px 45px var(--abrigo-sombra);
      color: var(--abrigo-ink);

      h1 {
        margin: 0 0 8px;
        font-size: 24px;
      }

      p {
        margin: 0 0 24px;
        color: var(--abrigo-texto-secundario);
        line-height: 1.5;
      }
    }

    .aviso__acoes {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 8px;
    }

    .aviso__principal {
      background: var(--abrigo-primary) !important;
      color: #fff !important;
    }
  `,
})
export class AvisoPage {
  protected readonly auth = inject(AuthService);
  private readonly parametros = toSignal(inject(ActivatedRoute).paramMap);
  protected readonly aviso = computed(
    () => AVISOS[this.parametros()?.get('motivo') ?? ''] ?? AVISOS['indisponivel'],
  );
}
