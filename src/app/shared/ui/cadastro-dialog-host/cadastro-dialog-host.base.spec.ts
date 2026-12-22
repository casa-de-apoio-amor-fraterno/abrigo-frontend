import { Component, Type, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { Router, RouterLink, RouterOutlet, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { CadastroDialogHostBase } from './cadastro-dialog-host.base';
import { PorCimaPipe } from './por-cima.pipe';

@Component({ template: '<button (click)="dialogRef.close()">Cancelar</button>' })
class FormularioComponent {
  protected readonly dialogRef = inject(MatDialogRef);
}

@Component({ template: '' })
class PopupComponent extends CadastroDialogHostBase {
  protected override readonly listaUrl = '/lista';
  protected override async carregarComponente(): Promise<Type<unknown>> {
    return FormularioComponent;
  }
}

@Component({
  imports: [PorCimaPipe, RouterLink, RouterOutlet],
  template: `<a [routerLink]="['/lista', 7, 'editar'] | porCima" queryParamsHandling="preserve">Abrir</a>
    <router-outlet />`
})
class TelaComponent {}

describe('CadastroDialogHostBase', () => {
  const botao = () => document.querySelector<HTMLButtonElement>('mat-dialog-container button');

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'busca', component: TelaComponent, children: [{ path: 'lista/:id/editar', component: PopupComponent }] },
          { path: 'lista', component: TelaComponent, children: [{ path: ':id/editar', component: PopupComponent }] }
        ])
      ]
    });
  });

  it.each([
    ['/busca?q=ana', '/busca/lista/7/editar?q=ana'],
    ['/lista', '/lista/7/editar']
  ])('em %s, abre por cima da tela e volta para ela', async (tela, comPopup) => {
    await RouterTestingHarness.create(tela);
    const router = TestBed.inject(Router);
    const link = document.querySelector('a')!;
    link.click();
    await vi.waitFor(() => expect(botao()).not.toBeNull());
    expect(router.url).toBe(comPopup);
    botao()!.click();
    await vi.waitFor(() => expect(router.url).toBe(tela));
    expect(link.isConnected).toBe(true);
  });
});
