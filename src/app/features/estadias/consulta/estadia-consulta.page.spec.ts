import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { EstadiaConsultaPage } from './estadia-consulta.page';
import { periodosDaLista } from '../../../shared/ui/filtro-menu/filtro-datas.component';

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
  function escolher(menu: string, item: string): void {
    const botoes = [...tela.nativeElement.querySelectorAll('app-filtro-menu .abrir')];
    botoes.find((b: HTMLElement) => b.ariaLabel?.startsWith(menu)).click();
    tela.detectChanges();
    const itens = [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
    itens.filter((i) => i.textContent?.includes(item)).at(-1)!.click();
    tela.detectChanges();
  }

  it('a data de entrada traz também quem já saiu e descarta a consulta anterior', () => {
    const primeira = listagem();
    expect(filtrosDe(primeira)).toEqual({ situacao: 'Em acompanhamento' });

    escolher('Entrada', 'Este mês');

    expect(primeira.cancelled).toBe(true);
    const { de, ate } = periodosDaLista(false)[1];
    expect(filtrosDe(listagem())).toEqual({ data_entrada_inicio: de, data_entrada_fim: ate });
    expect(tela.nativeElement.textContent).toContain('Situação: Todas');
  });

  it('exporta com os mesmos filtros da lista, mesmo sem nenhum resultado', () => {
    const baixar = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: baixar });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    listagem();
    escolher('Saída', 'Este mês');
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
