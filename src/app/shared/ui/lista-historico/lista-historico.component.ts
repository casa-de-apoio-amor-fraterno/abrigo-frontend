import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

export interface RegistroHistorico {
  id: number;
  tipo: string;
  observacao: string;
  dataCadastro: string;
  nomeUsuario: string;
}

/** Aba de histórico dos cadastros de estadia e de empréstimo. */
@Component({
  selector: 'app-lista-historico',
  imports: [DatePipe, MatProgressSpinnerModule],
  template: `
    @if (carregando()) {
      <div class="cadastro__estado">
        <mat-spinner diameter="32" />
      </div>
    } @else {
      <ul class="historico">
        @for (registro of registros(); track registro.id) {
          <li>
            <div class="historico__cabecalho">
              <span class="historico__tipo">{{ registro.tipo }}</span>
              <span class="historico__legenda">{{
                registro.dataCadastro | date: 'dd/MM/yyyy HH:mm'
              }}</span>
            </div>
            <p>{{ registro.observacao }}</p>
            <span class="historico__legenda">{{ registro.nomeUsuario }}</span>
          </li>
        } @empty {
          <li class="historico__vazio">Nenhum histórico registrado ainda.</li>
        }
      </ul>
    }
  `,
  styles: `
    .historico {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin: 0;
      padding: 0;
      list-style: none;

      li:not(.historico__vazio) {
        padding: 12px 16px;
        border: 1px solid var(--abrigo-border);
        border-radius: 8px;
      }

      p {
        margin: 4px 0;
        font-size: 14px;
        color: var(--abrigo-ink);
        white-space: pre-wrap;
      }
    }

    .historico__cabecalho {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .historico__tipo {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      color: var(--abrigo-link);
    }

    .historico__legenda {
      font-size: 12px;
      color: var(--abrigo-texto-secundario);
    }

    .historico__vazio {
      font-size: 14px;
      color: var(--abrigo-texto-secundario);
    }
  `,
})
export class ListaHistoricoComponent {
  readonly registros = input.required<RegistroHistorico[]>();
  readonly carregando = input(false);
}
