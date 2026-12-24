import { Component, ElementRef, computed, inject, input, output } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

import { DadosDatas, Datas, EscolherDatasDialogComponent } from './escolher-datas-dialog.component';
import { FiltroMenuComponent, GrupoFiltro } from './filtro-menu.component';

const SEM_DATAS: Datas = { de: '', ate: '' };

function iso(dia: Date): string {
  const doisDigitos = (n: number) => String(n).padStart(2, '0');
  return `${dia.getFullYear()}-${doisDigitos(dia.getMonth() + 1)}-${doisDigitos(dia.getDate())}`;
}

/** Períodos inteiros: "Este mês" vai do primeiro ao último dia. */
export function periodosDaLista(futuro: boolean, hoje = new Date()): (Datas & { nome: string })[] {
  const ano = hoje.getFullYear();
  const mes = hoje.getMonth();
  const inteiro = (nome: string, inicio: Date, fim: Date) => ({
    nome,
    de: iso(inicio),
    ate: iso(fim),
  });
  const doMes = (nome: string, m: number) =>
    inteiro(nome, new Date(ano, m, 1), new Date(ano, m + 1, 0));
  return [
    inteiro('Hoje', hoje, hoje),
    doMes('Este mês', mes),
    futuro ? doMes('Mês que vem', mes + 1) : doMes('Mês passado', mes - 1),
    inteiro('Este ano', new Date(ano, 0, 1), new Date(ano, 11, 31)),
  ];
}

/** Filtro por data, com períodos prontos e datas livres. Sem datas, não filtra nada. */
@Component({
  selector: 'app-filtro-datas',
  imports: [FiltroMenuComponent],
  template: `
    <app-filtro-menu
      icone="calendar_today"
      [rotulo]="rotulo()"
      [valor]="nome()"
      [limpavel]="!!nome()"
      [grupos]="grupos()"
      (limpar)="mudar(semDatas)"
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
export class FiltroDatasComponent {
  private readonly dialog = inject(MatDialog);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);

  /** O que aconteceu na data, como "Entrada" ou "Vencimento". */
  readonly rotulo = input.required<string>();
  /** Datas no formato aaaa-mm-dd, ou vazias. */
  readonly de = input.required<string>();
  readonly ate = input.required<string>();
  /** Oferece o mês que vem no lugar do passado. */
  readonly futuro = input(false);
  readonly mudanca = output<Datas>();

  protected readonly semDatas = SEM_DATAS;
  private readonly pronto = computed(() =>
    periodosDaLista(this.futuro()).find((p) => p.de === this.de() && p.ate === this.ate()),
  );

  protected readonly nome = computed(() => {
    const [de, ate] = [this.de(), this.ate()].map((d) => d.split('-').reverse().join('/'));
    if (!de && !ate) return null;
    if (!de) return `até ${ate}`;
    if (!ate) return `desde ${de}`;
    return this.pronto()?.nome ?? `${de} a ${ate}`;
  });

  protected readonly grupos = computed<GrupoFiltro[]>(() => [
    {
      itens: [
        { nome: 'Qualquer data', marcado: !this.nome(), usar: () => this.mudar(SEM_DATAS) },
        ...periodosDaLista(this.futuro()).map((p) => ({
          nome: p.nome,
          marcado: p.nome === this.pronto()?.nome,
          usar: () => this.mudar(p),
        })),
      ],
    },
    {
      itens: [
        {
          nome: 'Escolher datas…',
          marcado: !!this.nome() && !this.pronto(),
          usar: () => this.escolher(),
        },
      ],
    },
  ]);

  protected mudar({ de, ate }: Datas): void {
    this.mudanca.emit({ de, ate });
  }

  private escolher(): void {
    this.dialog
      .open<EscolherDatasDialogComponent, DadosDatas, Datas>(EscolherDatasDialogComponent, {
        data: { de: this.de(), ate: this.ate(), titulo: this.rotulo(), umaBasta: true },
        width: '440px',
        restoreFocus: this.elemento.nativeElement.querySelector('button') ?? true,
      })
      .afterClosed()
      .subscribe((datas) => {
        if (datas) this.mudar(datas);
      });
  }
}
