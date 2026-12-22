import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';

import { SolicitacaoCadastroConsultaPage } from './solicitacao-cadastro-consulta.page';

describe('SolicitacaoCadastroConsultaPage', () => {
  let fixture: ComponentFixture<SolicitacaoCadastroConsultaPage>;
  let api: HttpTestingController;

  function abrir(telefone: string | null): void {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SolicitacaoCadastroConsultaPage);
    fixture.detectChanges();
    const item = {
      id: 3,
      nome: 'Ana',
      telefone,
      situacao: 'Pendente',
      data_solicitacao: '2026-09-11T02:59:00',
      tem_foto: false,
    };
    api.expectOne((r) => r.url === '/api/solicitacoes-cadastro').flush({ items: [item], total: 1 });
    fixture.detectChanges();
  }

  const aprovar = () => {
    fixture.nativeElement.querySelector('.solicitacao-cadastro__aprovar').click();
    return '/api/solicitacoes-cadastro/3/aprovar';
  };

  it('com telefone, aprova direto', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    abrir('4299');
    expect(api.expectOne(aprovar()).request.body).toEqual({});
  });

  it('sem telefone, pede o contato antes de aprovar', () => {
    abrir(null);
    const dados = { numero: '4288', nomeContato: 'Filha', observacao: null, principal: false };
    const abrirPopup = vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue({
      afterClosed: () => of({ tipo: 'local-salvar', dados }),
    } as never);

    const corpo = api.expectOne(aprovar()).request.body;

    expect(abrirPopup).toHaveBeenCalled();
    expect(corpo.contato).toMatchObject({ numero: '4288', nome_contato: 'Filha' });
  });

  it('desistir do contato não aprova', () => {
    abrir(' ');
    vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue({
      afterClosed: () => of(undefined),
    } as never);
    api.expectNone(aprovar());
  });

  it('CPF com outro nome: só aprova depois de a equipe conferir', () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const recusa = { codigo: 'nome_diferente', detail: 'Confira os dois.' };
    abrir('4299');
    const url = aprovar();
    api.expectOne(url).flush(recusa, { status: 409, statusText: '' });
    expect(confirmar.mock.lastCall![0]).toContain('Confira os dois.');
    expect(api.expectOne(url).request.body).toEqual({ confirmar_nome_diferente: true });
  });

  it('se não é a mesma pessoa, mostra o aviso e não aprova', () => {
    vi.spyOn(window, 'confirm').mockReturnValueOnce(true).mockReturnValueOnce(false);
    abrir('4299');
    const url = aprovar();
    api
      .expectOne(url)
      .flush(
        { codigo: 'nome_diferente', detail: 'Confira os dois.' },
        { status: 409, statusText: '' },
      );
    fixture.detectChanges();
    api.expectNone(url);
    expect(fixture.nativeElement.textContent).toContain('Confira os dois.');
  });
});
