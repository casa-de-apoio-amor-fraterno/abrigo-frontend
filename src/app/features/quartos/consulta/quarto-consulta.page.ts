import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Subscription } from 'rxjs';

import { QuartoService } from '../quarto.service';
import { Quarto, SituacaoQuarto } from '../quarto.model';
import { exportarCsv } from '../../../shared/util/csv';
import { PaginaConsultaComponent } from '../../../shared/ui/pagina-consulta/pagina-consulta.component';
import { QuartoDetalheDialogComponent } from '../detalhe-dialog/quarto-detalhe-dialog.component';
import {
  BarraFiltrosComponent,
  CampoBuscaComponent
} from '../../../shared/ui/filtro-menu/barra-filtros.component';
import { FiltroOpcoesComponent, OpcaoFiltro } from '../../../shared/ui/filtro-menu/filtro-opcoes.component';
import { escutarRefrescoDaLista } from '../../../shared/ui/cadastro-dialog-host/lista-refresh.service';

const OPCOES_SITUACAO: OpcaoFiltro[] = [
  { valor: 'ativos', rotulo: 'Ativos' },
  { valor: 'com_vaga', rotulo: 'Com leito livre' },
  { valor: 'lotados', rotulo: 'Lotados' },
  { valor: 'inativos', rotulo: 'Inativos' },
  { valor: 'todos', rotulo: 'Todos' }
];

@Component({
  selector: 'app-quarto-consulta-page',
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
  templateUrl: './quarto-consulta.page.html'
})
export class QuartoConsultaPage {
  private readonly quartoService = inject(QuartoService);
  private readonly dialog = inject(MatDialog);

  private consulta?: Subscription;

  protected readonly opcoesSituacao = OPCOES_SITUACAO;
  protected readonly situacao = signal<SituacaoQuarto>('ativos');
  protected readonly termoBusca = signal('');
  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly quartos = signal<Quarto[]>([]);

  constructor() {
    this.consultar();
    escutarRefrescoDaLista('/quartos', () => this.consultar());
  }

  protected visualizar(quarto: Quarto): void {
    this.dialog.open(QuartoDetalheDialogComponent, {
      width: '460px',
      data: {
        quartoId: quarto.id,
        linkEditar: ['/quartos', quarto.id, 'editar']
      }
    });
  }

  protected procurar(texto: string): void {
    this.termoBusca.set(texto);
    this.consultar();
  }

  protected filtrarPorSituacao(valor: SituacaoQuarto): void {
    this.situacao.set(valor);
    this.consultar();
  }

  protected exportarCsv(): void {
    exportarCsv(
      'quartos.csv',
      ['Número', 'Leito(s)', 'Descrição', 'Status'],
      this.quartos().map((q) => [q.numero, q.leito, q.descricao, q.ativo ? 'Ativo' : 'Inativo'])
    );
  }

  protected consultar(): void {
    this.carregando.set(true);
    this.erro.set(null);

    // Trocar de filtro depressa não pode deixar a resposta antiga por último.
    this.consulta?.unsubscribe();
    this.consulta = this.quartoService.consultar(this.situacao(), this.termoBusca().trim()).subscribe({
      next: (quartos) => {
        this.quartos.set(quartos);
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set('Não foi possível carregar a lista de quartos.');
        this.carregando.set(false);
      }
    });
  }
}
