import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ParametrosPage } from './parametros.page';

describe('parâmetros', () => {
  function abrir(envioConfigurado: boolean) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const api = TestBed.inject(HttpTestingController);
    const tela = TestBed.createComponent(ParametrosPage);
    api.expectOne('/api/parametros').flush({
      emails_diretoria: [],
      envio_configurado: envioConfigurado,
      atualizado_em: null,
      atualizado_por: null,
    });
    tela.detectChanges();
    const el = tela.nativeElement as HTMLElement;
    const salvar = (email: string) => {
      const campo = el.querySelector('input')!;
      campo.value = email;
      campo.dispatchEvent(new Event('input'));
      el.querySelector('form')!.dispatchEvent(new Event('submit'));
      tela.detectChanges();
    };
    return { api, el, salvar };
  }

  it('avisa quando o envio está desligado', () => {
    expect(abrir(false).el.querySelector('.parametros__aviso')).not.toBeNull();
  });

  it('não avisa quando o envio está configurado', () => {
    expect(abrir(true).el.querySelector('.parametros__aviso')).toBeNull();
  });

  it('só salva e-mail válido', () => {
    const { api, salvar } = abrir(true);
    salvar('diretoria@');
    api.expectNone('/api/parametros');

    salvar(' diretoria@exemplo.org ');
    const { method, body } = api.expectOne('/api/parametros').request;
    expect(method).toBe('PUT');
    expect(body).toEqual({ emails_diretoria: ['diretoria@exemplo.org'] });
  });
});
