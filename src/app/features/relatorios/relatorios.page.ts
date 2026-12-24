import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { descreverErroHttp } from '../../core/http/api-error';
import {
  Datas,
  EscolherDatasDialogComponent,
} from '../../shared/ui/filtro-menu/escolher-datas-dialog.component';
import {
  FiltroMenuComponent,
  GrupoFiltro,
} from '../../shared/ui/filtro-menu/filtro-menu.component';
import { GraficoAreaComponent } from '../../shared/ui/grafico/grafico-area.component';
import { GraficoBarrasComponent } from '../../shared/ui/grafico/grafico-barras.component';
import { MaterialAutocompleteComponent } from '../../shared/ui/material-autocomplete/material-autocomplete.component';
import {
  FiltrosRelatorio,
  OPCOES_PERIODO_RELATORIO,
  PeriodoRelatorio,
  RELATORIOS_DISPONIVEIS,
  RelatorioDisponivel,
  RelatorioGrafico,
  RelatorioResumoItem,
  RelatorioService,
} from './relatorio.service';

const dataBr = (iso: string) => iso.split('-').reverse().join('/');

function isoLocal(dia: Date): string {
  const doisDigitos = (n: number) => String(n).padStart(2, '0');
  return `${dia.getFullYear()}-${doisDigitos(dia.getMonth() + 1)}-${doisDigitos(dia.getDate())}`;
}

@Component({
  selector: 'app-relatorios-page',
  imports: [
    FiltroMenuComponent,
    GraficoAreaComponent,
    GraficoBarrasComponent,
    MatIconModule,
    MatProgressSpinnerModule,
    MaterialAutocompleteComponent,
  ],
  templateUrl: './relatorios.page.html',
  styleUrl: './relatorios.page.scss',
})
export class RelatoriosPage {
  private readonly service = inject(RelatorioService);
  private readonly dialog = inject(MatDialog);
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private busca?: Subscription;
  private arquivo?: Subscription;

  protected readonly relatorio = signal<RelatorioDisponivel>(RELATORIOS_DISPONIVEIS[0]);
  protected readonly periodo = signal<PeriodoRelatorio>('mensal');
  /** Quando escolhidas, valem no lugar do período pronto. */
  protected readonly datas = signal<Datas | null>(null);
  protected readonly situacao = signal('todos');
  protected readonly material = signal<{ id: number; descricao: string } | null>(null);

  protected readonly carregando = signal(false);
  protected readonly resumo = signal<RelatorioResumoItem[]>([]);
  protected readonly grafico = signal<RelatorioGrafico | null>(null);
  protected readonly rotulos = computed(() => this.grafico()?.pontos.map((p) => p.rotulo) ?? []);
  protected readonly series = computed(() => [
    { nome: this.relatorio().unidade, valores: this.grafico()?.pontos.map((p) => p.valor) ?? [] },
  ]);
  protected readonly erro = signal<string | null>(null);
  protected readonly baixando = signal(false);
  protected readonly erroArquivo = signal<string | null>(null);

  protected readonly faltaMaterial = computed(
    () => !!this.relatorio().exigeMaterial && !this.material(),
  );

  protected readonly nomePeriodo = computed(() => {
    const datas = this.datas();
    if (datas) return `${dataBr(datas.de)} a ${dataBr(datas.ate)}`;
    return OPCOES_PERIODO_RELATORIO.find((p) => p.valor === this.periodo())!.rotulo;
  });

  /** Nulo quando mostra todas. */
  protected readonly nomeSituacao = computed(() =>
    this.situacao() === 'todos'
      ? null
      : (this.relatorio().opcoesSituacao?.find((o) => o.valor === this.situacao())?.rotulo ?? null),
  );

  protected readonly menuRelatorios = computed<GrupoFiltro[]>(() => {
    const grupos = new Map<string, GrupoFiltro>();
    for (const r of RELATORIOS_DISPONIVEIS) {
      if (!grupos.has(r.grupo)) grupos.set(r.grupo, { titulo: r.grupo, itens: [] });
      grupos.get(r.grupo)!.itens.push({
        nome: r.titulo,
        marcado: r === this.relatorio(),
        usar: () => this.router.navigate(['/relatorios', r.tipo]),
      });
    }
    return [...grupos.values()];
  });

  protected readonly menuPeriodos = computed<GrupoFiltro[]>(() => [
    {
      itens: OPCOES_PERIODO_RELATORIO.map((p) => ({
        nome: p.rotulo,
        marcado: !this.datas() && p.valor === this.periodo(),
        usar: () => this.alterarPeriodo(p.valor),
      })),
    },
    {
      itens: [
        {
          nome: 'Escolher datas…',
          marcado: !!this.datas(),
          usar: () => this.escolherDatas(),
        },
      ],
    },
  ]);

  protected readonly menuSituacoes = computed<GrupoFiltro[]>(() => [
    {
      itens: (this.relatorio().opcoesSituacao ?? []).map((o) => ({
        nome: o.rotulo,
        marcado: o.valor === this.situacao(),
        usar: () => this.alterarSituacao(o.valor),
      })),
    },
  ]);

  constructor() {
    // Trocar de relatório só muda o endereço; a tela continua a mesma, com o período.
    inject(ActivatedRoute)
      .paramMap.pipe(takeUntilDestroyed())
      .subscribe((params) => {
        const relatorio = RELATORIOS_DISPONIVEIS.find((r) => r.tipo === params.get('tipo'));
        if (!relatorio) {
          this.router.navigate(['/relatorios'], { replaceUrl: true });
          return;
        }
        this.relatorio.set(relatorio);
        this.situacao.set('todos');
        this.material.set(null);
        this.buscar();
      });
  }

  protected selecionarMaterial(material: { id: number; descricao: string } | null): void {
    this.material.set(material);
    this.buscar();
  }

  protected alterarSituacao(situacao: string): void {
    this.situacao.set(situacao);
    this.buscar();
  }

  protected baixar(): void {
    const { tipo } = this.relatorio();
    this.erroArquivo.set(null);
    this.baixando.set(true);
    this.arquivo = this.service
      .gerarPdf(tipo, this.filtros())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (pdf) => {
          this.baixando.set(false);
          this.salvar(pdf, `relatorio-${tipo}-${isoLocal(new Date())}.pdf`);
        },
        error: async (e: HttpErrorResponse) => {
          this.baixando.set(false);
          this.erroArquivo.set(await this.descreverErroBlob(e.error));
        },
      });
  }

  private alterarPeriodo(periodo: PeriodoRelatorio): void {
    this.datas.set(null);
    this.periodo.set(periodo);
    this.buscar();
  }

  private escolherDatas(): void {
    const hoje = new Date();
    const mes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    this.dialog
      .open<EscolherDatasDialogComponent, Datas, Datas>(EscolherDatasDialogComponent, {
        data: this.datas() ?? { de: isoLocal(mes), ate: isoLocal(hoje) },
        width: '440px',
        restoreFocus: '.filtro-periodo button',
      })
      .afterClosed()
      .subscribe((datas) => {
        if (!datas) return;
        this.datas.set(datas);
        this.buscar();
      });
  }

  private filtros(): FiltrosRelatorio {
    const relatorio = this.relatorio();
    return {
      ...(relatorio.suportaPeriodo ? (this.datas() ?? { periodo: this.periodo() }) : {}),
      ...(relatorio.opcoesSituacao ? { situacao: this.situacao() } : {}),
      ...(relatorio.exigeMaterial ? { id_material: this.material()!.id } : {}),
    };
  }

  private buscar(): void {
    this.busca?.unsubscribe();
    // O arquivo pedido antes era de outra escolha.
    this.arquivo?.unsubscribe();
    this.baixando.set(false);
    this.erroArquivo.set(null);
    this.erro.set(null);
    this.resumo.set([]);
    this.grafico.set(null);
    this.carregando.set(false);
    if (this.faltaMaterial()) return;
    this.carregando.set(true);
    this.busca = this.service
      .buscarResumo(this.relatorio().tipo, this.filtros())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ itens, grafico }) => {
          this.resumo.set(itens);
          this.grafico.set(grafico ?? null);
          this.carregando.set(false);
        },
        error: (e: HttpErrorResponse) => {
          this.erro.set(descreverErroHttp(e.error));
          this.carregando.set(false);
        },
      });
  }

  // Com `responseType: 'blob'`, o erro da API também chega como arquivo.
  private async descreverErroBlob(erro: unknown): Promise<string> {
    if (!(erro instanceof Blob)) return descreverErroHttp(erro);
    try {
      return descreverErroHttp(JSON.parse(await erro.text()));
    } catch {
      return 'Não foi possível gerar o relatório. Tente novamente.';
    }
  }

  private salvar(arquivo: Blob, nome: string): void {
    const endereco = URL.createObjectURL(arquivo);
    const link = this.document.createElement('a');
    link.href = endereco;
    link.download = nome;
    link.click();
    // Alguns navegadores ainda estão lendo o arquivo logo depois do clique.
    setTimeout(() => URL.revokeObjectURL(endereco), 60_000);
  }
}
