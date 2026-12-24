import { Component, computed, input } from '@angular/core';

import { TipoGrafico, escreverValor } from './escala';

/** Compara partes de um mesmo total. Cada barra leva o próprio valor. */
@Component({
  selector: 'app-grafico-barras',
  template: `
    <h2>{{ titulo() }}</h2>
    <ul>
      @for (b of barras(); track b.rotulo) {
        <li>
          <span>{{ b.rotulo }}</span>
          <strong>{{ b.texto }}</strong>
          <div aria-hidden="true"><i [style.width.%]="b.largura"></i></div>
        </li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: block;
    }

    h2 {
      margin: 0 0 16px;
      color: var(--abrigo-ink);
      font-size: 16px;
    }

    ul {
      display: grid;
      gap: 16px;
      margin: 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 4px 16px;
    }

    strong {
      font-weight: 500;
      font-variant-numeric: tabular-nums;
    }

    div {
      grid-column: 1 / -1;
      height: 12px;
    }

    i {
      display: block;
      height: 100%;
      min-width: 2px;
      border-radius: 0 4px 4px 0;
      background: var(--abrigo-grafico-1);
    }
  `,
})
export class GraficoBarrasComponent {
  readonly titulo = input.required<string>();
  readonly partes = input.required<{ rotulo: string; valor: number }[]>();
  readonly tipo = input<TipoGrafico>('numero');

  protected readonly barras = computed(() => {
    const maior = Math.max(1, ...this.partes().map((p) => p.valor));
    return this.partes().map((p) => ({
      rotulo: p.rotulo,
      texto: escreverValor(p.valor, this.tipo()),
      largura: (p.valor / maior) * 100,
    }));
  });
}
