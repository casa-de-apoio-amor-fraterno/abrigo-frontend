import { Component, Type } from '@angular/core';

import { CadastroDialogHostBase } from '../../../shared/ui/cadastro-dialog-host/cadastro-dialog-host.base';

@Component({ selector: 'app-usuario-cadastro-dialog-page', template: '' })
export class UsuarioCadastroDialogPage extends CadastroDialogHostBase {
  protected override readonly listaUrl = '/usuarios';
  protected override readonly config = { width: '520px', height: '640px' };

  protected override async carregarComponente(): Promise<Type<unknown>> {
    const { UsuarioCadastroPage } = await import('./usuario-cadastro.page');
    return UsuarioCadastroPage;
  }
}
