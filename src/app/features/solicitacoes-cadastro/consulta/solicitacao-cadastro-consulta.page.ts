import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { descreverErroHttp } from '../../../core/http/api-error';
import { ContatoFormulario } from '../../../shared/data/contato/contato.model';
import { PaginaConsultaComponent } from '../../../shared/ui/pagina-consulta/pagina-consulta.component';
import {
  ContatoFormDialogComponent,
  ContatoFormDialogData,
  ContatoFormDialogResultado
} from '../../../shared/ui/contatos-tab/contato-form-dialog.component';
import {
  BarraFiltrosComponent,
  CampoBuscaComponent
} from '../../../shared/ui/filtro-menu/barra-filtros.component';
import { Datas } from '../../../shared/ui/filtro-menu/escolher-datas-dialog.component';
import { FiltroDatasComponent } from '../../../shared/ui/filtro-menu/filtro-datas.component';
import { FiltroOpcoesComponent, OpcaoFiltro } from '../../../shared/ui/filtro-menu/filtro-opcoes.component';
import { SolicitacaoCadastro, SituacaoSolicitacaoCadastro } from '../solicitacao-cadastro.model';
import { SolicitacaoCadastroService } from '../solicitacao-cadastro.service';

const ITENS_POR_PAGINA = 20;

const OPCOES_SITUACAO: OpcaoFiltro[] = [
  { valor: '', rotulo: 'Todas' },
  { valor: 'Pendente', rotulo: 'Pendente' },
  { valor: 'Aprovada', rotulo: 'Aprovada' },
  { valor: 'Revogada', rotulo: 'Revogada' }
];

/**
 * Painel de aprovação do auto-cadastro público de paciente (feature nova,
 * ver solicitacao-cadastro-publico.page.ts) — aprovar cria a `Pessoa`;
 * revogar só descarta a solicitação, nenhuma das duas é reversível depois.
 */
@Component({
  selector: 'app-solicitacao-cadastro-consulta-page',
  imports: [
    DatePipe,
    MatButtonModule,
    MatIconModule,
    PaginaConsultaComponent,
    BarraFiltrosComponent,
    CampoBuscaComponent,
    FiltroDatasComponent,
    FiltroOpcoesComponent
  ],
  templateUrl: './solicitacao-cadastro-consulta.page.html',
  styleUrl: './solicitacao-cadastro-consulta.page.scss'
})
export class SolicitacaoCadastroConsultaPage {
  private readonly solicitacaoService = inject(SolicitacaoCadastroService);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly opcoesSituacao = OPCOES_SITUACAO;
  protected readonly situacao = signal<SituacaoSolicitacaoCadastro | ''>('Pendente');
  protected readonly termoBusca = signal('');
  protected readonly solicitacaoInicio = signal('');
  protected readonly solicitacaoFim = signal('');
  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly itens = signal<SolicitacaoCadastro[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(0);

  protected readonly fotosUrl = signal<Record<number, string>>({});
  protected readonly processando = signal<number | null>(null);

  protected readonly itensPorPagina = ITENS_POR_PAGINA;

  constructor() {
    this.consultar();
    this.destroyRef.onDestroy(() => {
      Object.values(this.fotosUrl()).forEach((url) => URL.revokeObjectURL(url));
    });
  }

  protected filtrarPorSituacao(valor: SituacaoSolicitacaoCadastro | ''): void {
    this.situacao.set(valor);
    this.pagina.set(0);
    this.consultar();
  }

  protected procurar(texto: string): void {
    this.termoBusca.set(texto);
    this.buscar();
  }

  protected filtrarSolicitacao({ de, ate }: Datas): void {
    this.solicitacaoInicio.set(de);
    this.solicitacaoFim.set(ate);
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

  protected aprovar(solicitacao: SolicitacaoCadastro): void {
    if (!solicitacao.telefone?.trim()) {
      this.pedirContatoEAprovar(solicitacao);
      return;
    }
    if (!confirm(`Aprovar o cadastro de "${solicitacao.nome}"? Isso cria um novo registro de pessoa.`)) {
      return;
    }
    this.enviarAprovacao(solicitacao);
  }

  /** Solicitações antigas podem não ter telefone, e toda pessoa precisa de um contato. */
  private pedirContatoEAprovar(solicitacao: SolicitacaoCadastro): void {
    this.dialog
      .open<ContatoFormDialogComponent, ContatoFormDialogData, ContatoFormDialogResultado>(
        ContatoFormDialogComponent,
        {
          width: '480px',
          maxWidth: '95vw',
          data: {
            recursoBase: '',
            contato: null,
            modoLocal: true,
            aviso: `O cadastro de "${solicitacao.nome}" veio sem telefone. Informe um contato para aprovar e criar a pessoa.`,
            textoSalvar: 'Aprovar cadastro'
          }
        }
      )
      .afterClosed()
      .subscribe((resultado) => {
        if (resultado?.tipo === 'local-salvar') {
          this.enviarAprovacao(solicitacao, resultado.dados);
        }
      });
  }

  private enviarAprovacao(
    solicitacao: SolicitacaoCadastro,
    contato?: ContatoFormulario,
    nomeConferido = false
  ): void {
    this.processar(
      solicitacao,
      this.solicitacaoService.aprovar(solicitacao.id, contato, nomeConferido),
      (erro) => {
        // O CPF já existe no CAAF com outro nome.
        const conferir = erro.error?.codigo === 'nome_diferente';
        if (conferir && confirm(`${descreverErroHttp(erro.error)}\n\nÉ a mesma pessoa? Aprovar assim mesmo?`)) {
          this.enviarAprovacao(solicitacao, contato, true);
          return true;
        }
        return false;
      }
    );
  }

  protected revogar(solicitacao: SolicitacaoCadastro): void {
    if (!confirm(`Revogar o cadastro de "${solicitacao.nome}"? A solicitação será descartada.`)) {
      return;
    }
    this.processar(solicitacao, this.solicitacaoService.revogar(solicitacao.id));
  }

  /** `tratarErro` devolve `true` quando já cuidou do erro. */
  private processar(
    solicitacao: SolicitacaoCadastro,
    operacao: Observable<SolicitacaoCadastro>,
    tratarErro: (erro: HttpErrorResponse) => boolean = () => false
  ): void {
    this.processando.set(solicitacao.id);
    this.erro.set(null);

    operacao.subscribe({
      next: () => {
        this.processando.set(null);
        this.consultar();
      },
      error: (error) => {
        this.processando.set(null);
        if (!tratarErro(error)) {
          this.erro.set(descreverErroHttp(error.error));
        }
      }
    });
  }

  private consultar(): void {
    this.carregando.set(true);
    this.erro.set(null);

    this.solicitacaoService
      .listar({
        situacao: this.situacao() || undefined,
        busca: this.termoBusca().trim() || undefined,
        solicitacaoInicio: this.solicitacaoInicio() || undefined,
        solicitacaoFim: this.solicitacaoFim() || undefined,
        skip: this.pagina() * ITENS_POR_PAGINA,
        take: ITENS_POR_PAGINA
      })
      .subscribe({
        next: (resultado) => {
          this.itens.set(resultado.items);
          this.total.set(resultado.total);
          this.carregando.set(false);
          this.carregarFotos(resultado.items);
        },
        error: () => {
          this.erro.set('Não foi possível carregar as solicitações.');
          this.carregando.set(false);
        }
      });
  }

  private carregarFotos(itens: SolicitacaoCadastro[]): void {
    itens
      .filter((item) => item.temFoto && this.fotosUrl()[item.id] === undefined)
      .forEach((item) => {
        this.solicitacaoService
          .obterFoto(item.id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe((blob) => {
            this.fotosUrl.update((mapa) => ({ ...mapa, [item.id]: URL.createObjectURL(blob) }));
          });
      });
  }
}
