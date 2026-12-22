import { Component, DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Subject } from 'rxjs';

import { AuthService } from '../../auth/auth.service';
import { ThemeService } from '../../theme/theme.service';
import { PopupPage } from './popup.page';

@Component({ template: 'Tela' })
class TelaComponent {}

describe('PopupPage', () => {
  const afterOpened = new Subject<void>();
  const postMessage = vi.fn();

  async function abrir(dentroDoCaaf: boolean): Promise<Router> {
    postMessage.mockClear();
    const janela: Record<string, unknown> = {};
    janela['parent'] = dentroDoCaaf ? { postMessage } : janela;
    const real = document;
    const documento = new Proxy(real, {
      get: (alvo, nome) => {
        if (nome === 'defaultView') return janela;
        const valor = Reflect.get(alvo, nome, alvo);
        return typeof valor === 'function' ? valor.bind(alvo) : valor;
      }
    });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'popup',
            component: PopupPage,
            children: [{ path: 'item/:id', component: TelaComponent }]
          },
          { path: 'item/:id', component: TelaComponent },
          { path: 'lista', component: TelaComponent }
        ]),
        { provide: AuthService, useValue: { urlCaaf: () => 'https://caaf.teste' } },
        { provide: ThemeService, useValue: {} },
        { provide: MatDialog, useValue: { afterOpened } }
      ]
    });
    TestBed.overrideComponent(PopupPage, {
      set: { providers: [{ provide: DOCUMENT, useValue: documento }] }
    });
    await RouterTestingHarness.create('/popup/item/5?tema=escuro');
    return TestBed.inject(Router);
  }

  afterEach(() => document.documentElement.classList.remove('em-popup'));

  it('avisa só o CAAF quando abre, quando fecha e quando sai para outra tela', async () => {
    const router = await abrir(true);
    afterOpened.next();
    expect(postMessage).toHaveBeenLastCalledWith({ tipo: 'aberto' }, 'https://caaf.teste');
    await router.navigateByUrl('/popup/item/6');
    expect(postMessage).toHaveBeenCalledTimes(1);
    await router.navigateByUrl('/popup?tema=escuro');
    expect(postMessage).toHaveBeenLastCalledWith({ tipo: 'fechado' }, 'https://caaf.teste');
    await router.navigateByUrl('/lista');
    expect(postMessage).toHaveBeenLastCalledWith(
      { tipo: 'ir', caminho: '/lista' },
      'https://caaf.teste'
    );
  });

  it('fora do CAAF, vai para a tela normal', async () => {
    const router = await abrir(false);
    await vi.waitFor(() => expect(router.url).toBe('/item/5?tema=escuro'));
    expect(postMessage).not.toHaveBeenCalled();
  });
});
