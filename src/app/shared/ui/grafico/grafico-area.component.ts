import { Component, computed, input, signal } from '@angular/core';

import { TipoGrafico, eixo, escreverEixo, escreverValor } from './escala';

export interface SerieGrafico {
  nome: string;
  valores: number[];
}

/** No máximo duas: são as cores conferidas para daltonismo nos dois temas. */
const CORES = ['var(--abrigo-grafico-1)', 'var(--abrigo-grafico-2)'];
const MAXIMO_DE_ROTULOS = 5;
let proximoId = 0;

/** Linha com área, ao longo de dias ou meses. O valor aparece no mouse, no toque e nas setas. */
@Component({
  selector: 'app-grafico-area',
  templateUrl: './grafico-area.component.html',
  styleUrl: './grafico-area.component.scss',
})
export class GraficoAreaComponent {
  readonly titulo = input.required<string>();
  /** Um por ponto, em ordem de data. */
  readonly rotulos = input.required<string[]>();
  readonly series = input.required<SerieGrafico[]>();
  readonly tipo = input<TipoGrafico>('numero');

  protected readonly id = `grafico-${proximoId++}`;
  protected readonly apontado = signal<number | null>(null);

  protected readonly eixo = computed(() =>
    eixo(Math.max(0, ...this.series().flatMap((s) => s.valores))),
  );
  protected readonly marcas = computed(() =>
    this.eixo().marcas.map((valor) => ({
      texto: escreverEixo(valor, this.tipo(), this.eixo().topo),
      y: this.y(valor),
    })),
  );

  /** Dia sem o ano, para caber; a data inteira está na leitura. */
  protected readonly rotulosX = computed(() => {
    const rotulos = this.rotulos();
    const total = Math.min(rotulos.length, MAXIMO_DE_ROTULOS);
    return Array.from({ length: total }, (_, i) => {
      const indice = total === 1 ? 0 : Math.round((i * (rotulos.length - 1)) / (total - 1));
      return {
        indice,
        texto: rotulos[indice].replace(/^(\d\d\/\d\d)\/\d{4}$/, '$1'),
        x: this.x(indice),
      };
    });
  });

  protected readonly desenhos = computed(() =>
    this.series().map((s, i) => {
      const linha = this.linha(s.valores);
      return {
        nome: s.nome,
        cor: CORES[i % CORES.length],
        linha,
        area: linha && `${linha}L100,100L0,100Z`,
        fim: { x: this.x(s.valores.length - 1), y: this.y(s.valores.at(-1) ?? 0) },
      };
    }),
  );

  protected readonly leitura = computed(() => {
    const indice = this.apontado();
    if (indice === null || indice >= this.rotulos().length) return null;
    return {
      x: this.x(indice),
      rotulo: this.rotulos()[indice],
      valores: this.series().map((s, i) => ({
        nome: s.nome,
        cor: CORES[i % CORES.length],
        y: this.y(s.valores[indice]),
        texto: escreverValor(s.valores[indice], this.tipo()),
      })),
    };
  });

  protected readonly ultimo = computed(() => this.rotulos().length - 1);
  protected readonly textoLeitura = computed(() => {
    const l = this.leitura();
    return l ? `${l.rotulo}: ${l.valores.map((v) => `${v.nome} ${v.texto}`).join(', ')}` : '';
  });

  protected apontar(evento: PointerEvent): void {
    const area = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    const parte = Math.min(1, Math.max(0, (evento.clientX - area.left) / area.width));
    this.apontado.set(Math.round(parte * this.ultimo()));
  }

  protected mover(evento: Event): void {
    this.apontado.set(Number((evento.target as HTMLInputElement).value));
  }

  private x(indice: number): number {
    return this.ultimo() > 0 ? (indice / this.ultimo()) * 100 : 50;
  }

  private y(valor: number): number {
    return 100 - (valor / this.eixo().topo) * 100;
  }

  /** Reta entre os pontos: curva sugeriria valores que não houve. */
  private linha(valores: number[]): string {
    if (valores.length < 2) return '';
    return valores.map((valor, i) => `${i ? 'L' : 'M'}${this.x(i)},${this.y(valor)}`).join('');
  }
}
