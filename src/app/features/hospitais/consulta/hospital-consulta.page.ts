import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Subscription } from 'rxjs';

import { HospitalService } from '../hospital.service';
import { Hospital, SituacaoHospital } from '../hospital.model';
import { exportarCsv } from '../../../shared/util/csv';
import { PaginaConsultaComponent } from '../../../shared/ui/pagina-consulta/pagina-consulta.component';
import { HospitalDetalheDialogComponent } from '../detalhe-dialog/hospital-detalhe-dialog.component';
import {
  BarraFiltrosComponent,
  CampoBuscaComponent
} from '../../../shared/ui/filtro-menu/barra-filtros.component';
import { FiltroOpcoesComponent, OpcaoFiltro } from '../../../shared/ui/filtro-menu/filtro-opcoes.component';
import { escutarRefrescoDaLista } from '../../../shared/ui/cadastro-dialog-host/lista-refresh.service';

const OPCOES_SITUACAO: OpcaoFiltro[] = [
  { valor: 'ativos', rotulo: 'Ativos' },
  { valor: 'inativos', rotulo: 'Inativos' },
  { valor: 'todos', rotulo: 'Todos' }
];

@Component({
  selector: 'app-hospital-consulta-page',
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
  templateUrl: './hospital-consulta.page.html'
})
export class HospitalConsultaPage {
  private readonly hospitalService = inject(HospitalService);
  private readonly dialog = inject(MatDialog);

  private consulta?: Subscription;

  protected readonly opcoesSituacao = OPCOES_SITUACAO;
  protected readonly situacao = signal<SituacaoHospital>('ativos');
  protected readonly termoBusca = signal('');
  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly hospitais = signal<Hospital[]>([]);

  constructor() {
    this.consultar();
    escutarRefrescoDaLista('/hospitais', () => this.consultar());
  }

  protected visualizar(hospital: Hospital): void {
    this.dialog.open(HospitalDetalheDialogComponent, {
      width: '380px',
      data: {
        hospitalId: hospital.id,
        linkEditar: ['/hospitais', hospital.id, 'editar']
      }
    });
  }

  protected procurar(texto: string): void {
    this.termoBusca.set(texto);
    this.consultar();
  }

  protected filtrarPorSituacao(valor: SituacaoHospital): void {
    this.situacao.set(valor);
    this.consultar();
  }

  protected exportarCsv(): void {
    exportarCsv(
      'hospitais.csv',
      ['Nome', 'Status'],
      this.hospitais().map((h) => [h.nome, h.ativo ? 'Ativo' : 'Inativo'])
    );
  }

  protected consultar(): void {
    this.carregando.set(true);
    this.erro.set(null);

    // Trocar de filtro depressa não pode deixar a resposta antiga por último.
    this.consulta?.unsubscribe();
    this.consulta = this.hospitalService.consultar(this.situacao(), this.termoBusca().trim()).subscribe({
      next: (hospitais) => {
        this.hospitais.set(hospitais);
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set('Não foi possível carregar a lista de hospitais.');
        this.carregando.set(false);
      }
    });
  }
}
