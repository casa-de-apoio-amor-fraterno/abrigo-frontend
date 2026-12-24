import { Component, computed, input, output } from '@angular/core';

import { FiltroMenuComponent, GrupoFiltro } from './filtro-menu.component';

export interface OpcaoFiltro {
  valor: string;
  rotulo: string;
}

/** Filtro de escolher uma opção. Fora da opção padrão, fica destacado e pode ser limpo. */
@Component({
  selector: 'app-filtro-opcoes',
  imports: [FiltroMenuComponent],
  template: `
    <app-filtro-menu
      [rotulo]="rotulo()"
      [icone]="icone()"
      [valor]="nome()"
      [limpavel]="valor() !== padrao()"
      [grupos]="grupos()"
      (limpar)="mudanca.emit(padrao())"
    />
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      max-width: 100%;
    }
    @media (max-width: 680px) {
      :host {
        flex: 1 1 auto;
      }
    }
  `,
})
export class FiltroOpcoesComponent {
  readonly rotulo = input('Situação');
  readonly opcoes = input.required<OpcaoFiltro[]>();
  readonly valor = input.required<string>();
  /** A opção de abertura. Quando é a vazia, que não filtra nada, o botão mostra só o rótulo. */
  readonly padrao = input('');
  readonly icone = input<string>();
  readonly mudanca = output<string>();

  protected readonly nome = computed(() => {
    const valor = this.valor();
    if (!valor && !this.padrao()) return null;
    return this.opcoes().find((o) => o.valor === valor)?.rotulo ?? null;
  });
  protected readonly grupos = computed<GrupoFiltro[]>(() => [
    {
      itens: this.opcoes().map((o) => ({
        nome: o.rotulo,
        marcado: o.valor === this.valor(),
        usar: () => this.mudanca.emit(o.valor),
      })),
    },
  ]);
}
