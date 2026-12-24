import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { EstadiaCadastroPage } from './estadia-cadastro.page';

describe('datas no cadastro de estadia', () => {
  let tela: ComponentFixture<EstadiaCadastroPage>;
  let api: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 24, 10, 0) });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MatDialogRef, useValue: { close: () => undefined } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } },
        },
      ],
    });
    api = TestBed.inject(HttpTestingController);
    tela = TestBed.createComponent(EstadiaCadastroPage);
    // Registro antigo, com a saída antes da entrada.
    api.expectOne('/api/estadias/5').flush({
      id: 5,
      id_pessoa: 1,
      id_quarto: 2,
      id_usuario: 7,
      id_hospital: null,
      data_entrada: '2020-05-10T08:30:45',
      data_saida: '2019-03-01T09:00:10',
      tipo_pessoa: 'Paciente',
      situacao: 'Finalizada',
      observacao: null,
    });
    api.expectOne('/api/pessoas/1').flush({ id: 1, nome: 'Maria', contatos: [] });
    api.expectOne('/api/estadias/5/acompanhantes').flush([]);
    tela.detectChanges();
  });
  afterEach(() => vi.useRealTimers());

  function preencher(nome: string, valor: string): void {
    const campo = tela.nativeElement.querySelector(`[formControlName="${nome}"]`);
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  }

  function enviar(): void {
    tela.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    tela.detectChanges();
  }

  const salvou = () => api.match({ method: 'PUT', url: '/api/estadias/5' }).length === 1;

  it('salva o registro antigo sem mudar a entrada', () => {
    preencher('observacao', 'Conferido');
    enviar();
    expect(salvou()).toBe(true);
  });

  it('barra a entrada depois da saída e aceita a corrigida', () => {
    preencher('dataEntrada', '2020-05-09T08:30');
    enviar();
    expect(salvou()).toBe(false);
    expect(tela.nativeElement.textContent).toContain('Use uma data de 01/03/2018 a 01/03/2019');

    preencher('dataEntrada', '2019-02-20T08:30');
    enviar();
    expect(salvou()).toBe(true);
  });
});
