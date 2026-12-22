import { Directive, Injector, OnDestroy, OnInit, Type, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatDialog, MatDialogConfig, MatDialogRef } from '@angular/material/dialog';

import { ListaRefreshService } from './lista-refresh.service';
import { telaDeFundo } from './por-cima.pipe';

/** Exportado pra quem abre um formulário de cadastro direto via
 * `MatDialog.open()`, fora do fluxo roteado desta base (ver
 * home.page.ts) — mesma aparência dos popups de cadastro abertos pela
 * rota. */
export const CONFIG_PADRAO_DIALOG_CADASTRO: MatDialogConfig = {
  panelClass: 'cadastro-dialog-panel',
  width: '720px',
  maxWidth: '95vw',
  // Altura fixa (não só um teto) — trocar de aba ou abrir/fechar um
  // subformulário (ex.: "Novo item") não pode fazer o popup crescer/encolher
  // de novo a cada clique. O conteúdo (`.cadastro-dialog__conteudo`) rola
  // internamente quando não couber, ver cadastro-dialog-shell.component.scss.
  height: '90vh',
  maxHeight: '90vh',
  autoFocus: false
};

/**
 * Base pra rotas de cadastro (ex.: /pessoas/novo, /pessoas/:id/editar) que
 * abrem o formulário num modal centralizado, em vez de página cheia. A rota
 * carrega essa classe (via loadComponent) em vez do formulário direto; ela
 * abre o formulário de verdade dentro de um MatDialog centralizado
 * (posição/backdrop padrão do CDK) e, quando ele fecha (Salvar, Cancelar, X,
 * ESC ou clique fora), volta pra tela que está por trás — a listagem, o
 * Início ou a busca. Por isso o formulário só fecha o próprio popup
 * (`dialogRef.close()`), sem navegar.
 */
@Directive()
export abstract class CadastroDialogHostBase implements OnInit, OnDestroy {
  protected readonly dialog = inject(MatDialog);
  protected readonly router = inject(Router);
  protected readonly injector = inject(Injector);
  private readonly listaRefresh = inject(ListaRefreshService);

  private dialogRef?: MatDialogRef<unknown>;
  private fechandoPelaRota = false;

  protected abstract readonly listaUrl: string;
  protected readonly config: MatDialogConfig = {};

  protected abstract carregarComponente(): Promise<Type<unknown>>;

  async ngOnInit(): Promise<void> {
    const fundo = telaDeFundo(this.router);
    const componente = await this.carregarComponente();

    this.dialogRef = this.dialog.open(componente, {
      ...CONFIG_PADRAO_DIALOG_CADASTRO,
      ...this.config,
      injector: this.injector
    });

    this.dialogRef.afterClosed().subscribe(() => {
      if (!this.fechandoPelaRota) {
        void this.router.navigate(['/', fundo], { queryParamsHandling: 'preserve' });
      }
      // Fecha por Salvar, Cancelar ou X/ESC/backdrop — em todos os casos a
      // consulta por trás precisa recarregar (registro criado/editado ou
      // não, o dado pode ter mudado desde que o dialog abriu).
      this.listaRefresh.notificar(this.listaUrl);
    });
  }

  ngOnDestroy(): void {
    this.fechandoPelaRota = true;
    this.dialogRef?.close();
  }
}
