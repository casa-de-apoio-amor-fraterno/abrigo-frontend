import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { EstadiaConsultaPage } from './estadia-consulta.page';
import { mesAtual } from './mes-atual';

describe('mesAtual', () => {
  it('vai do primeiro ao último dia, inclusive em fevereiro e dezembro', () => {
    expect(mesAtual(new Date(2028, 1, 10))).toEqual({ inicio: '2028-02-01', fim: '2028-02-29' });
    expect(mesAtual(new Date(2026, 11, 31, 23, 59))).toEqual({
      inicio: '2026-12-01',
      fim: '2026-12-31',
    });
  });
});

describe('filtros de estadias', () => {
  let api: HttpTestingController;
  let tela: ComponentFixture<EstadiaConsultaPage>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [EstadiaConsultaPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(HttpTestingController);
    tela = TestBed.createComponent(EstadiaConsultaPage);
    tela.detectChanges();
  });

  const filtrosDe = (req: TestRequest) => {
    const { params } = req.request;
    return Object.fromEntries(
      params
        .keys()
        .filter((chave) => chave !== 'skip' && chave !== 'take')
        .map((chave) => [chave, params.get(chave)]),
    );
  };
  const listagem = () => api.expectOne((r) => r.url === '/api/estadias');
  const clicar = (texto: string) => {
    const botoes = [...tela.nativeElement.querySelectorAll('button')] as HTMLButtonElement[];
    botoes.find((b) => b.textContent?.includes(texto))!.click();
    tela.detectChanges();
  };
  const marcadas = () =>
    [...tela.nativeElement.querySelectorAll('[aria-checked="true"]')].map((b: Element) =>
      b.textContent?.trim(),
    );

  it('"Entraram no mês" traz também quem já saiu e descarta a consulta anterior', () => {
    const primeira = listagem();
    expect(filtrosDe(primeira)).toEqual({ situacao: 'Em acompanhamento' });

    clicar('Entraram no mês');

    expect(primeira.cancelled).toBe(true);
    const { inicio, fim } = mesAtual();
    expect(filtrosDe(listagem())).toEqual({ data_entrada_inicio: inicio, data_entrada_fim: fim });
    expect(marcadas()).toEqual(['Todas', 'Entraram no mês']);
  });

  it('exporta com os mesmos filtros da lista, mesmo sem nenhum resultado', () => {
    const baixar = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: baixar });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    listagem();
    clicar('Saíram no mês');
    const lista = listagem();
    lista.flush({ items: [], total: 0 });

    clicar('Exportar CSV');
    const exportacao = listagem();

    expect(filtrosDe(exportacao)).toEqual(filtrosDe(lista));
    exportacao.flush({ items: [], total: 0 });
    expect(baixar).toHaveBeenCalled();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
});
