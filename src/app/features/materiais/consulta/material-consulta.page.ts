import { Component, WritableSignal, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Subscription } from 'rxjs';

import { ConsultaMateriaisQuery, MaterialService, OrdemMateriais } from '../material.service';
import { MaterialResumo, SituacaoMaterial } from '../material.model';
import { MaterialLocal } from '../../materiais-locais/material-local.model';
import { MaterialLocalService } from '../../materiais-locais/material-local.service';
import { exportarCsv } from '../../../shared/util/csv';
import { PaginaConsultaComponent } from '../../../shared/ui/pagina-consulta/pagina-consulta.component';
import { MaterialDetalheDialogComponent } from '../detalhe-dialog/material-detalhe-dialog.component';
import { FotoMaterialDirective } from '../../../shared/ui/foto-material/foto-material.directive';
import { FiltroPillsComponent, OpcaoFiltroPill } from '../../../shared/ui/filtro-pills/filtro-pills.component';
import { escutarRefrescoDaLista } from '../../../shared/ui/cadastro-dialog-host/lista-refresh.service';

const ITENS_POR_PAGINA = 20;

const OPCOES_SITUACAO: OpcaoFiltroPill[] = [
  { valor: '', rotulo: 'Todas' },
  { valor: 'Disponível', rotulo: 'Disponível' },
  { valor: 'Alocado', rotulo: 'Alocado' },
  { valor: 'Emprestado', rotulo: 'Emprestado' },
  { valor: 'Inutilizado', rotulo: 'Inutilizado' }
];

@Component({
  selector: 'app-material-consulta-page',
  imports: [
    FormsModule,
    RouterLink,
    RouterOutlet,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatSelectModule,
    MatSlideToggleModule,
    PaginaConsultaComponent,
    FiltroPillsComponent,
    FotoMaterialDirective
  ],
  templateUrl: './material-consulta.page.html',
  styleUrl: './material-consulta.page.scss'
})
export class MaterialConsultaPage {
  private readonly materialService = inject(MaterialService);
  private readonly route = inject(ActivatedRoute);
  private readonly dialog = inject(MatDialog);

  private consulta?: Subscription;

  protected readonly opcoesSituacao = OPCOES_SITUACAO;
  protected readonly situacao = signal<SituacaoMaterial | ''>('');
  protected readonly locais = signal<MaterialLocal[]>([]);
  protected readonly idLocal = signal<number | ''>('');
  protected readonly apenasDisponiveis = signal(false);
  protected readonly ordem = signal<OrdemMateriais>('descricao');
  protected readonly termoBusca = signal(this.route.snapshot.queryParamMap.get('q') ?? '');
  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly itens = signal<MaterialResumo[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);
  protected readonly exportando = signal(false);
  protected readonly inutilizando = signal<number | null>(null);

  protected readonly itensPorPagina = ITENS_POR_PAGINA;

  constructor() {
    this.consultar();
    // Inclui os inativos: ainda pode haver material guardado neles.
    inject(MaterialLocalService)
      .listar(false)
      .subscribe((locais) => this.locais.set(locais));
    escutarRefrescoDaLista('/materiais', () => this.consultar());
  }

  protected visualizar(material: MaterialResumo): void {
    this.dialog.open(MaterialDetalheDialogComponent, {
      width: '520px',
      data: {
        materialId: material.id,
        linkEditar: ['/materiais', material.id, 'editar']
      }
    });
  }

  protected inutilizar(material: MaterialResumo): void {
    if (!confirm(`Inutilizar "${material.descricao}"? Ele deixa de ficar disponível para alocação/empréstimo.`)) {
      return;
    }
    const motivo = prompt('Motivo da inutilização (opcional):');
    if (motivo === null) {
      return;
    }

    this.inutilizando.set(material.id);
    this.materialService.inutilizar(material.id, motivo.trim() || null).subscribe({
      next: () => {
        this.inutilizando.set(null);
        this.consultar();
      },
      error: () => {
        this.inutilizando.set(null);
        this.erro.set('Não foi possível inutilizar o material.');
      }
    });
  }

  protected exportarCsv(): void {
    this.exportando.set(true);
    this.materialService.listar({ ...this.filtros(), take: 2000 }).subscribe({
      next: (resultado) => {
        exportarCsv(
          'materiais.csv',
          ['Descrição', 'Nº Patrimônio', 'Situação', 'Disponível p/ empréstimo', 'Pessoas ajudadas'],
          resultado.items.map((m) => [
            m.descricao,
            m.numeroPatrimonio ?? '',
            m.situacao,
            m.disponivelEmprestimo ? 'Sim' : 'Não',
            m.pessoasAjudadas
          ])
        );
        this.exportando.set(false);
      },
      error: () => this.exportando.set(false)
    });
  }

  protected filtrar<T>(filtro: WritableSignal<T>, valor: T): void {
    filtro.set(valor);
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

  private filtros(): ConsultaMateriaisQuery {
    return {
      busca: this.termoBusca().trim() || undefined,
      situacao: this.situacao() || undefined,
      idLocal: this.idLocal() || undefined,
      apenasDisponiveisEmprestimo: this.apenasDisponiveis(),
      ordem: this.ordem()
    };
  }

  private consultar(): void {
    this.carregando.set(true);
    this.erro.set(null);

    // Trocar de filtro depressa não pode deixar a resposta antiga por último.
    this.consulta?.unsubscribe();
    this.consulta = this.materialService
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
          this.erro.set('Não foi possível carregar a lista de materiais.');
          this.carregando.set(false);
        }
      });
  }
}
