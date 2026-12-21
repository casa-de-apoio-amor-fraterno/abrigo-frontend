import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { ConsultaEmprestimosQuery, EmprestimoService } from '../emprestimo.service';
import { EmprestimoResumo } from '../emprestimo.model';
import { paraDatetimeLocal } from '../../../shared/util/data';
import { exportarCsv } from '../../../shared/util/csv';
import { PaginaConsultaComponent } from '../../../shared/ui/pagina-consulta/pagina-consulta.component';
import { EmprestimoDetalheDialogComponent } from '../detalhe-dialog/emprestimo-detalhe-dialog.component';
import { ContratosDialogComponent } from '../contratos-dialog/contratos-dialog.component';
import { FiltroPillsComponent, OpcaoFiltroPill } from '../../../shared/ui/filtro-pills/filtro-pills.component';
import { escutarRefrescoDaLista } from '../../../shared/ui/cadastro-dialog-host/lista-refresh.service';

const ITENS_POR_PAGINA = 20;

const FEITOS_NO_MES = 'mes';

const OPCOES_FILTRO: OpcaoFiltroPill[] = [
  { valor: '', rotulo: 'Todos' },
  { valor: 'Pendente', rotulo: 'Pendentes' },
  { valor: 'proximo', rotulo: 'Próximos a vencer', variante: 'aviso' },
  { valor: 'vencido', rotulo: 'Vencidos', variante: 'erro' },
  { valor: 'Devolvido', rotulo: 'Devolvidos' },
  { valor: FEITOS_NO_MES, rotulo: 'Feitos no mês' }
];

/** Formato de `<input type="date">`. */
function formatoCampo(data: Date): string {
  return paraDatetimeLocal(data).slice(0, 10);
}

function formatarData(data: string | null): string {
  return data ? data.split('-').reverse().join('/') : '';
}

@Component({
  selector: 'app-emprestimo-consulta-page',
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
  templateUrl: './emprestimo-consulta.page.html',
  styleUrl: './emprestimo-consulta.page.scss'
})
export class EmprestimoConsultaPage {
  private readonly emprestimoService = inject(EmprestimoService);
  private readonly dialog = inject(MatDialog);

  protected readonly opcoesFiltro = OPCOES_FILTRO;
  protected readonly filtro = signal('Pendente');
  protected readonly termoBusca = signal('');
  protected readonly dataEmprestimoInicio = signal('');
  protected readonly dataEmprestimoFim = signal('');
  protected readonly dataDevolucaoInicio = signal('');
  protected readonly dataDevolucaoFim = signal('');
  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly itens = signal<EmprestimoResumo[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);

  protected readonly exportando = signal(false);

  protected readonly itensPorPagina = ITENS_POR_PAGINA;

  constructor() {
    this.consultar();
    escutarRefrescoDaLista('/emprestimos', () => this.consultar());
  }

  // "Finalizar"/"Renovar empréstimo" ficam lado a lado com "Editar" aqui
  // (pedido do time, 2026-09-28 — mesmas ações rápidas já usadas na tela
  // Início, ver EmprestimoDetalheDialogData.acoesRapidas). Recarrega a
  // lista ao fechar porque qualquer uma das duas ações muda a situação
  // (usada no filtro por pills) ou o prazo do empréstimo.
  protected visualizar(emprestimo: EmprestimoResumo): void {
    this.dialog
      .open(EmprestimoDetalheDialogComponent, {
        width: '560px',
        data: {
          emprestimoId: emprestimo.id,
          linkEditar: ['/emprestimos', emprestimo.id, 'editar'],
          acoesRapidas: true
        }
      })
      .afterClosed()
      .subscribe(() => this.consultar());
  }

  protected verContratos(emprestimo: EmprestimoResumo): void {
    this.dialog.open(ContratosDialogComponent, {
      width: '480px',
      data: {
        emprestimoId: emprestimo.id,
        nomePessoa: this.nome(emprestimo)
      }
    });
  }

  protected buscar(): void {
    this.pagina.set(0);
    this.consultar();
  }

  protected exportarCsv(): void {
    this.exportando.set(true);
    this.emprestimoService.listar({ ...this.filtros(), take: 2000 }).subscribe({
      next: (resultado) => {
        this.gerarCsv(resultado.items);
        this.exportando.set(false);
      },
      error: () => {
        this.erro.set('Não foi possível exportar a lista de empréstimos.');
        this.exportando.set(false);
      }
    });
  }

  private gerarCsv(itens: EmprestimoResumo[]): void {
    exportarCsv(
      'emprestimos.csv',
      [
        'Quem usa',
        'Responsável',
        'Material',
        'Nº patrimônio',
        'Nº contrato',
        'Data do empréstimo',
        'Devolução prevista',
        'Situação'
      ],
      itens.map((e) => [
        this.nome(e),
        e.nomeResponsavel ?? '',
        (e.itens ?? []).map((i) => i.descricaoMaterial).join(' / '),
        (e.itens ?? []).map((i) => i.numeroPatrimonioMaterial ?? '-').join(' / '),
        e.numeroContrato,
        formatarData(e.dataEmprestimo),
        formatarData(e.dataDevolucao),
        e.situacao
      ])
    );
  }

  protected nome(emprestimo: EmprestimoResumo): string {
    return emprestimo.nomePessoa ?? `Pessoa #${emprestimo.idPessoa}`;
  }

  protected vencido(emprestimo: EmprestimoResumo): boolean {
    return (
      emprestimo.situacao !== 'Devolvido' &&
      emprestimo.dataDevolucao !== null &&
      emprestimo.dataDevolucao < paraDatetimeLocal(new Date()).slice(0, 10)
    );
  }

  /** "Feitos no mês" preenche o período do empréstimo, que fica à vista e pode
   * ser ajustado; sair desse filtro limpa o que ele preencheu. */
  protected filtrar(valor: string): void {
    if (valor === FEITOS_NO_MES) {
      const hoje = new Date();
      this.dataEmprestimoInicio.set(formatoCampo(new Date(hoje.getFullYear(), hoje.getMonth(), 1)));
      this.dataEmprestimoFim.set(
        formatoCampo(new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0))
      );
    } else if (this.filtro() === FEITOS_NO_MES) {
      this.dataEmprestimoInicio.set('');
      this.dataEmprestimoFim.set('');
    }
    this.filtro.set(valor);
    this.pagina.set(0);
    this.consultar();
  }

  protected mudarPeriodoEmprestimo(campo: 'inicio' | 'fim', valor: string): void {
    (campo === 'inicio' ? this.dataEmprestimoInicio : this.dataEmprestimoFim).set(valor);
    if (this.filtro() === FEITOS_NO_MES) {
      this.filtro.set('');
    }
  }

  /** Os mesmos para a lista e para o CSV. */
  private filtros(): ConsultaEmprestimosQuery {
    const filtro = this.filtro();
    const prazo = filtro === 'proximo' || filtro === 'vencido';
    return {
      situacao: prazo || filtro === FEITOS_NO_MES ? undefined : filtro || undefined,
      vencimento: prazo ? filtro : undefined,
      busca: this.termoBusca().trim() || undefined,
      dataEmprestimoInicio: this.dataEmprestimoInicio() || undefined,
      dataEmprestimoFim: this.dataEmprestimoFim() || undefined,
      dataDevolucaoInicio: this.dataDevolucaoInicio() || undefined,
      dataDevolucaoFim: this.dataDevolucaoFim() || undefined
    };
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

  private consultar(): void {
    this.carregando.set(true);
    this.erro.set(null);

    this.emprestimoService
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
        },
        error: () => {
          this.erro.set('Não foi possível carregar a lista de empréstimos.');
          this.carregando.set(false);
        }
      });
  }
}
