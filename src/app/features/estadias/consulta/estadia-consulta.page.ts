import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Subscription, defaultIfEmpty, forkJoin, of } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { PessoaService } from '../../pessoas/pessoa.service';
import { QuartoService } from '../../quartos/quarto.service';
import { ConsultaEstadiasQuery, EstadiaService } from '../estadia.service';
import { mesAtual } from './mes-atual';
import { EstadiaResumo, SituacaoEstadia } from '../estadia.model';
import { exportarCsv } from '../../../shared/util/csv';
import { PaginaConsultaComponent } from '../../../shared/ui/pagina-consulta/pagina-consulta.component';
import { EstadiaDetalheDialogComponent } from '../detalhe-dialog/estadia-detalhe-dialog.component';
import { FiltroPillsComponent, OpcaoFiltroPill } from '../../../shared/ui/filtro-pills/filtro-pills.component';
import { escutarRefrescoDaLista } from '../../../shared/ui/cadastro-dialog-host/lista-refresh.service';

const ITENS_POR_PAGINA = 20;

const OPCOES_SITUACAO: OpcaoFiltroPill[] = [
  { valor: '', rotulo: 'Todas' },
  { valor: 'Em acompanhamento', rotulo: 'Em acompanhamento' },
  { valor: 'Aguardando retorno', rotulo: 'Aguardando retorno', variante: 'aviso' },
  { valor: 'Finalizada', rotulo: 'Finalizada', variante: 'erro' }
];

const OPCOES_PERIODO: OpcaoFiltroPill[] = [
  { valor: '', rotulo: 'Qualquer data' },
  { valor: 'entrada-mes', rotulo: 'Entraram no mês' },
  { valor: 'saida-mes', rotulo: 'Saíram no mês' }
];

@Component({
  selector: 'app-estadia-consulta-page',
  imports: [
    DatePipe,
    FormsModule,
    RouterLink,
    RouterOutlet,
    MatButtonModule,
    MatIconModule,
    PaginaConsultaComponent,
    FiltroPillsComponent
  ],
  templateUrl: './estadia-consulta.page.html',
  styleUrl: './estadia-consulta.page.scss'
})
export class EstadiaConsultaPage {
  private readonly estadiaService = inject(EstadiaService);
  private readonly pessoaService = inject(PessoaService);
  private readonly quartoService = inject(QuartoService);
  private readonly dialog = inject(MatDialog);

  private consulta?: Subscription;

  protected readonly opcoesSituacao = OPCOES_SITUACAO;
  protected readonly opcoesPeriodo = OPCOES_PERIODO;
  protected readonly situacao = signal<SituacaoEstadia | ''>('Em acompanhamento');
  protected readonly termoBusca = signal('');
  protected readonly entradaInicio = signal('');
  protected readonly entradaFim = signal('');
  protected readonly saidaInicio = signal('');
  protected readonly saidaFim = signal('');

  /** O atalho marcado sai das próprias datas, então nunca contradiz os campos. */
  protected readonly periodo = computed(() => {
    const mes = mesAtual();
    const doMes = (inicio: string, fim: string) => inicio === mes.inicio && fim === mes.fim;
    const semEntrada = !this.entradaInicio() && !this.entradaFim();
    const semSaida = !this.saidaInicio() && !this.saidaFim();
    if (semEntrada && semSaida) {
      return '';
    }
    if (semSaida && doMes(this.entradaInicio(), this.entradaFim())) {
      return 'entrada-mes';
    }
    return semEntrada && doMes(this.saidaInicio(), this.saidaFim()) ? 'saida-mes' : 'personalizado';
  });

  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly itens = signal<EstadiaResumo[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);

  protected readonly nomesPessoas = signal<Record<number, string>>({});
  protected readonly numerosQuartos = signal<Record<number, string>>({});
  protected readonly exportando = signal(false);

  protected readonly itensPorPagina = ITENS_POR_PAGINA;

  constructor() {
    this.consultar();
    escutarRefrescoDaLista('/estadias', () => this.consultar());
  }

  protected visualizar(estadia: EstadiaResumo): void {
    this.dialog.open(EstadiaDetalheDialogComponent, {
      width: '560px',
      data: {
        estadiaId: estadia.id,
        linkEditar: ['/estadias', estadia.id, 'editar']
      }
    });
  }

  protected buscar(): void {
    this.pagina.set(0);
    this.consultar();
  }

  protected exportarCsv(): void {
    this.exportando.set(true);
    this.estadiaService
      .listar({ ...this.filtros(), take: 2000 })
      .subscribe({
        next: (resultado) => {
          const idsPessoas = [...new Set(resultado.items.map((i) => i.idPessoa))].filter(
            (id) => this.nomesPessoas()[id] === undefined
          );
          // Sem nome para buscar, o forkJoin termina sem emitir nada.
          forkJoin(idsPessoas.map((id) => this.pessoaService.buscar(id)))
            .pipe(defaultIfEmpty([]))
            .subscribe({
              next: (pessoas) => {
                const mapa = { ...this.nomesPessoas() };
                pessoas.forEach((p) => (mapa[p.id] = p.nome));
                this.gerarCsvEstadias(resultado.items, mapa);
              },
              error: () => this.gerarCsvEstadias(resultado.items, this.nomesPessoas())
            });
        },
        error: () => this.exportando.set(false)
      });
  }

  private gerarCsvEstadias(itens: EstadiaResumo[], nomesPessoas: Record<number, string>): void {
    exportarCsv(
      'estadias.csv',
      ['Pessoa', 'Tipo', 'Quarto', 'Entrada', 'Saída', 'Tempo estadia', 'Situação'],
      itens.map((e) => [
        nomesPessoas[e.idPessoa] ?? `Pessoa #${e.idPessoa}`,
        e.tipoPessoa,
        this.numerosQuartos()[e.idQuarto] ?? `Quarto #${e.idQuarto}`,
        e.dataEntrada,
        e.dataSaida,
        e.tempoEstadiaValor ? `${e.tempoEstadiaValor} ${e.tempoEstadiaUnidade}` : '',
        e.situacao
      ])
    );
    this.exportando.set(false);
  }

  protected filtrarPorSituacao(valor: SituacaoEstadia | ''): void {
    this.situacao.set(valor);
    this.pagina.set(0);
    this.consultar();
  }

  protected filtrarPorPeriodo(valor: string): void {
    const { inicio, fim } = mesAtual();
    const entrada = valor === 'entrada-mes';
    const saida = valor === 'saida-mes';
    this.entradaInicio.set(entrada ? inicio : '');
    this.entradaFim.set(entrada ? fim : '');
    this.saidaInicio.set(saida ? inicio : '');
    this.saidaFim.set(saida ? fim : '');
    if (entrada || saida) {
      // A tela abre em "Em acompanhamento", que esconderia quem já saiu.
      this.situacao.set('');
    }
    this.buscar();
  }

  protected paginaAnterior(): void {
    if (this.pagina() === 0) {
      return;
    }
    this.pagina.update((p) => p - 1);
    this.consultar();
  }

  protected proximaPagina(): void {
    if ((this.pagina() + 1) * ITENS_POR_PAGINA >= this.total()) {
      return;
    }
    this.pagina.update((p) => p + 1);
    this.consultar();
  }

  private filtros(): ConsultaEstadiasQuery {
    return {
      situacao: this.situacao() || undefined,
      busca: this.termoBusca().trim() || undefined,
      dataEntradaInicio: this.entradaInicio() || undefined,
      dataEntradaFim: this.entradaFim() || undefined,
      dataSaidaInicio: this.saidaInicio() || undefined,
      dataSaidaFim: this.saidaFim() || undefined
    };
  }

  private consultar(): void {
    this.carregando.set(true);
    this.erro.set(null);

    // Trocar de filtro depressa não pode deixar a resposta antiga por último.
    this.consulta?.unsubscribe();
    this.consulta = this.estadiaService
      .listar({
        ...this.filtros(),
        skip: this.pagina() * ITENS_POR_PAGINA,
        take: ITENS_POR_PAGINA
      })
      .subscribe({
        next: (resultado) => {
          this.itens.set(resultado.items);
          this.total.set(resultado.total);
          this.carregando.set(false);
          this.carregarNomesEQuartos(resultado.items);
        },
        error: () => {
          this.erro.set('Não foi possível carregar a lista de estadias.');
          this.carregando.set(false);
        }
      });
  }

  private carregarNomesEQuartos(itens: EstadiaResumo[]): void {
    if (Object.keys(this.numerosQuartos()).length === 0) {
      this.quartoService.listar(false).subscribe((quartos) => {
        this.numerosQuartos.set(
          Object.fromEntries(quartos.map((q) => [q.id, `${q.numero}${q.descricao ? ' — ' + q.descricao : ''}`]))
        );
      });
    }

    const idsFaltantes = [...new Set(itens.map((i) => i.idPessoa))].filter(
      (id) => this.nomesPessoas()[id] === undefined
    );
    if (idsFaltantes.length === 0) {
      return;
    }

    forkJoin(idsFaltantes.map((id) => this.pessoaService.buscar(id).pipe())).subscribe({
      next: (pessoas) => {
        const mapa = { ...this.nomesPessoas() };
        pessoas.forEach((pessoa) => (mapa[pessoa.id] = pessoa.nome));
        this.nomesPessoas.set(mapa);
      },
      error: () => of(null)
    });
  }
}
