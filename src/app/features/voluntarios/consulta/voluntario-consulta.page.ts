import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Subscription } from 'rxjs';

import { ConsultaVoluntariosQuery, VoluntarioService } from '../voluntario.service';
import { SituacaoVoluntario, VoluntarioResumo } from '../voluntario.model';
import { exportarCsv } from '../../../shared/util/csv';
import { PaginaConsultaComponent } from '../../../shared/ui/pagina-consulta/pagina-consulta.component';
import { VoluntarioDetalheDialogComponent } from '../detalhe-dialog/voluntario-detalhe-dialog.component';
import {
  BarraFiltrosComponent,
  CampoBuscaComponent
} from '../../../shared/ui/filtro-menu/barra-filtros.component';
import { FiltroOpcoesComponent, OpcaoFiltro } from '../../../shared/ui/filtro-menu/filtro-opcoes.component';
import { escutarRefrescoDaLista } from '../../../shared/ui/cadastro-dialog-host/lista-refresh.service';

const ITENS_POR_PAGINA = 20;

const OPCOES_SITUACAO: OpcaoFiltro[] = [
  { valor: 'ativos', rotulo: 'Ativos' },
  { valor: 'inativos', rotulo: 'Inativos' },
  { valor: 'todos', rotulo: 'Todos' }
];

@Component({
  selector: 'app-voluntario-consulta-page',
  imports: [
    RouterLink,
    RouterOutlet,
    MatButtonModule,
    MatIconModule,
    PaginaConsultaComponent,
    BarraFiltrosComponent,
    CampoBuscaComponent,
    FiltroOpcoesComponent
  ],
  templateUrl: './voluntario-consulta.page.html'
})
export class VoluntarioConsultaPage {
  private readonly voluntarioService = inject(VoluntarioService);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);

  private consulta?: Subscription;

  protected readonly opcoesSituacao = OPCOES_SITUACAO;
  protected readonly situacao = signal<SituacaoVoluntario>('ativos');
  protected readonly termoBusca = signal(this.route.snapshot.queryParamMap.get('q') ?? '');
  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly itens = signal<VoluntarioResumo[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly exportando = signal(false);

  protected readonly itensPorPagina = ITENS_POR_PAGINA;

  constructor() {
    this.consultar();
    escutarRefrescoDaLista('/voluntarios', () => this.consultar());
  }

  protected visualizar(voluntario: VoluntarioResumo): void {
    this.dialog.open(VoluntarioDetalheDialogComponent, {
      width: '520px',
      data: {
        voluntarioId: voluntario.id,
        linkEditar: ['/voluntarios', voluntario.id, 'editar']
      }
    });
  }

  protected exportarCsv(): void {
    this.exportando.set(true);
    this.voluntarioService.listar({ ...this.filtros(), take: 2000 }).subscribe({
      next: (resultado) => {
        exportarCsv(
          'voluntarios.csv',
          ['Nome', 'Telefone', 'Setor', 'Status'],
          resultado.items.map((v) => [v.nome, v.telefonePrincipal, v.setor, v.ativo ? 'Ativo' : 'Inativo'])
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

  protected filtrarPorSituacao(valor: SituacaoVoluntario): void {
    this.situacao.set(valor);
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

  private filtros(): ConsultaVoluntariosQuery {
    return { busca: this.termoBusca().trim() || undefined, situacao: this.situacao() };
  }

  private consultar(): void {
    this.carregando.set(true);
    this.erro.set(null);

    // Trocar de filtro depressa não pode deixar a resposta antiga por último.
    this.consulta?.unsubscribe();
    this.consulta = this.voluntarioService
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
          this.erro.set('Não foi possível carregar a lista de voluntários.');
          this.carregando.set(false);
        }
      });
  }
}
