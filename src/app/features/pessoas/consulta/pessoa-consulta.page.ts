import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import { ConsultaPessoasQuery, PessoaService } from '../pessoa.service';
import { PessoaResumo } from '../pessoa.model';
import { mascararCpf } from '../../../shared/util/cpf';
import { exportarCsv } from '../../../shared/util/csv';
import { PaginaConsultaComponent } from '../../../shared/ui/pagina-consulta/pagina-consulta.component';
import {
  BarraFiltrosComponent,
  CampoBuscaComponent
} from '../../../shared/ui/filtro-menu/barra-filtros.component';
import { Datas } from '../../../shared/ui/filtro-menu/escolher-datas-dialog.component';
import { FiltroDatasComponent } from '../../../shared/ui/filtro-menu/filtro-datas.component';
import { FiltroOpcoesComponent, OpcaoFiltro } from '../../../shared/ui/filtro-menu/filtro-opcoes.component';
import { PessoaDetalheDialogComponent } from '../detalhe-dialog/pessoa-detalhe-dialog.component';
import { PorCimaPipe } from '../../../shared/ui/cadastro-dialog-host/por-cima.pipe';
import { escutarRefrescoDaLista } from '../../../shared/ui/cadastro-dialog-host/lista-refresh.service';

const ITENS_POR_PAGINA = 20;

const OPCOES_FILTRO: OpcaoFiltro[] = [
  { valor: '', rotulo: 'Todas' },
  { valor: 'emprestimo', rotulo: 'Com empréstimo em aberto' },
  { valor: 'sem-contato', rotulo: 'Sem contato' },
  { valor: 'conferir-cpf', rotulo: 'Conferir CPF' }
];

const PROBLEMAS_CPF = { invalido: 'CPF inválido', repetido: 'CPF repetido' };

@Component({
  selector: 'app-pessoa-consulta-page',
  imports: [
    DatePipe,
    RouterLink,
    RouterOutlet,
    PorCimaPipe,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    PaginaConsultaComponent,
    BarraFiltrosComponent,
    CampoBuscaComponent,
    FiltroDatasComponent,
    FiltroOpcoesComponent
  ],
  templateUrl: './pessoa-consulta.page.html',
  styleUrl: './pessoa-consulta.page.scss'
})
export class PessoaConsultaPage {
  protected readonly mascararCpf = mascararCpf;
  protected readonly problemasCpf = PROBLEMAS_CPF;

  private readonly pessoaService = inject(PessoaService);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);

  protected readonly termoBusca = signal(this.route.snapshot.queryParamMap.get('q') ?? '');
  protected readonly opcoesFiltro = OPCOES_FILTRO;
  protected readonly filtro = signal('');
  protected readonly cadastroInicio = signal('');
  protected readonly cadastroFim = signal('');
  /** Ids das pessoas com o detalhe dos empréstimos aberto. */
  protected readonly expandidas = signal<ReadonlySet<number>>(new Set());
  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly itens = signal<PessoaResumo[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly exportando = signal(false);

  protected readonly itensPorPagina = ITENS_POR_PAGINA;

  constructor() {
    this.consultar();
    escutarRefrescoDaLista(['/pessoas', '/emprestimos'], () => this.consultar());
  }

  protected alternar(pessoa: PessoaResumo): void {
    this.expandidas.update((atuais) => {
      const novas = new Set(atuais);
      if (!novas.delete(pessoa.id)) {
        novas.add(pessoa.id);
      }
      return novas;
    });
  }

  protected vencidos(pessoa: PessoaResumo): number {
    return pessoa.emprestimos_abertos.filter((e) => e.vencido).length;
  }

  protected resumoEmprestimos(pessoa: PessoaResumo): string {
    const abertos = `${pessoa.emprestimos_abertos.length} em aberto`;
    const vencidos = this.vencidos(pessoa);
    return vencidos === 0 ? abertos : `${abertos}, ${vencidos} vencido${vencidos > 1 ? 's' : ''}`;
  }

  protected filtrar(valor: string): void {
    this.filtro.set(valor);
    this.buscar();
  }

  protected visualizar(pessoa: PessoaResumo): void {
    this.dialog.open(PessoaDetalheDialogComponent, {
      width: '560px',
      data: {
        pessoaId: pessoa.id,
        linkEditar: ['/pessoas', pessoa.id, 'editar']
      }
    });
  }

  protected exportarCsv(): void {
    this.exportando.set(true);
    this.pessoaService
      .listar({ ...this.filtros(), take: 5000 })
      .subscribe({
        next: (resultado) => {
          exportarCsv(
            'pessoas.csv',
            ['Nome', 'CPF', 'Telefone', 'Data de nascimento', 'Empréstimos em aberto'],
            // CPF mascarado — mesma regra de minimização da tela de consulta
            // (LGPD), o CSV é mais fácil de compartilhar/perder que a tela.
            resultado.items.map((p) => [
              p.nome,
              p.cpf ? mascararCpf(p.cpf) : null,
              p.telefone_principal,
              p.data_nascimento,
              p.emprestimos_abertos.length
            ])
          );
          this.exportando.set(false);
        },
        error: () => this.exportando.set(false)
      });
  }

  protected procurar(texto: string): void {
    this.termoBusca.set(texto);
    this.buscar();
  }

  protected filtrarCadastro({ de, ate }: Datas): void {
    this.cadastroInicio.set(de);
    this.cadastroFim.set(ate);
    this.buscar();
  }

  protected buscar(): void {
    this.pagina.set(0);
    this.consultar();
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

  private filtros(): ConsultaPessoasQuery {
    return {
      busca: this.termoBusca().trim() || undefined,
      cadastroInicio: this.cadastroInicio() || undefined,
      cadastroFim: this.cadastroFim() || undefined,
      comEmprestimoAberto: this.filtro() === 'emprestimo',
      semContato: this.filtro() === 'sem-contato',
      conferirCpf: this.filtro() === 'conferir-cpf'
    };
  }

  private consultar(): void {
    this.carregando.set(true);
    this.erro.set(null);

    this.pessoaService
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
          this.erro.set('Não foi possível carregar a lista de pessoas.');
          this.carregando.set(false);
        }
      });
  }
}
