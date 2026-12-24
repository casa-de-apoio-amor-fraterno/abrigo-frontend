import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { RelatoriosPage } from './relatorios.page';

describe('RelatoriosPage', () => {
  let api: HttpTestingController;

  async function abrir(tipo: string) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'relatorios', pathMatch: 'full', redirectTo: 'relatorios/pessoas' },
          { path: 'relatorios/:tipo', component: RelatoriosPage },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    api = TestBed.inject(HttpTestingController);
    const tela = await RouterTestingHarness.create(`/relatorios/${tipo}`);
    const raiz = tela.routeNativeElement as HTMLElement;
    const itens = () => [...document.querySelectorAll<HTMLElement>('.menu-filtro [mat-menu-item]')];
    const abrirMenu = async (menu: string) => {
      [...raiz.querySelectorAll('button')].find((b) => b.textContent?.includes(menu))!.click();
      await tela.fixture.whenStable();
    };
    const usar = async (menu: string, item: string) => {
      await abrirMenu(menu);
      itens()
        .find((i) => i.textContent?.includes(item))!
        .click();
      await vi.waitFor(() => expect(itens().length).toBe(0));
    };
    return { tela, raiz, abrirMenu, usar };
  }

  /** Confere os filtros enviados e responde. */
  function responder(caminho: string, filtros: Record<string, string>): void {
    const pedido = api.expectOne((r) => r.url.endsWith(caminho));
    const { params } = pedido.request;
    expect(Object.fromEntries(params.keys().map((k) => [k, params.get(k)]))).toEqual(filtros);
    pedido.flush({ itens: [{ rotulo: 'Total', valor: '42' }] });
  }

  afterEach(() => api.verify());

  it('troca de relatório pela lista separada, sem perder o período', async () => {
    const { tela, raiz, abrirMenu, usar } = await abrir('pessoas');
    responder('/pessoas/resumo', { periodo: 'mensal' });
    await usar('Últimos 30 dias', 'Últimos 7 dias');
    responder('/pessoas/resumo', { periodo: 'semanal' });
    await abrirMenu('Pessoas');
    const titulos = [...document.querySelectorAll('.menu-filtro__titulo')];
    expect(titulos.map((t) => t.textContent?.trim())).toEqual([
      'Pessoas e estadias',
      'Empréstimo Solidário',
    ]);
    [...document.querySelectorAll<HTMLElement>('.menu-filtro [mat-menu-item]')]
      .find((i) => i.textContent?.includes('Estadias'))!
      .click();
    await vi.waitFor(() =>
      responder('/estadias/resumo', { periodo: 'semanal', situacao: 'todos' }),
    );
    await tela.fixture.whenStable();
    expect(raiz.textContent).toContain('42');
  });

  it('mostra o gráfico do período e o das partes', async () => {
    const { tela, raiz, abrirMenu } = await abrir('pessoas');
    const grafico = (titulo: string, forma: string, rotulos: string[]) => ({
      titulo,
      forma,
      pontos: rotulos.map((rotulo, i) => ({ rotulo, valor: i + 1 })),
    });
    api
      .expectOne((r) => r.url.endsWith('/pessoas/resumo'))
      .flush({ itens: [], grafico: grafico('Cadastros por dia', 'periodo', ['01/11', '02/11']) });
    await tela.fixture.whenStable();
    const controle = raiz.querySelector<HTMLInputElement>('app-grafico-area input')!;
    controle.dispatchEvent(new Event('focus'));
    await tela.fixture.whenStable();
    expect(controle.getAttribute('aria-valuetext')).toBe('02/11: cadastros 2');

    await abrirMenu('Pessoas');
    [...document.querySelectorAll<HTMLElement>('.menu-filtro [mat-menu-item]')]
      .find((i) => i.textContent?.includes('Materiais'))!
      .click();
    await vi.waitFor(() =>
      api
        .expectOne((r) => r.url.endsWith('/materiais/resumo'))
        .flush({ itens: [], grafico: grafico('Por situação', 'partes', ['Disponível']) }),
    );
    await tela.fixture.whenStable();
    expect(raiz.querySelector('app-grafico-area')).toBeNull();
    expect(raiz.querySelector('app-grafico-barras')?.textContent).toContain('Disponível');
  });

  it('filtra a situação e limpa', async () => {
    const { tela, raiz, usar } = await abrir('emprestimos');
    responder('/emprestimos/resumo', { periodo: 'mensal', situacao: 'todos' });
    await usar('Situação', 'Vencidos');
    responder('/emprestimos/resumo', { periodo: 'mensal', situacao: 'vencidos' });
    await tela.fixture.whenStable();
    expect(raiz.textContent).toContain('Situação: Vencidos');
    raiz.querySelector<HTMLButtonElement>('[aria-label="Limpar situação"]')!.click();
    responder('/emprestimos/resumo', { periodo: 'mensal', situacao: 'todos' });
  });

  it('usa as datas escolhidas no lugar do período', async () => {
    const { tela, raiz, usar } = await abrir('pessoas');
    responder('/pessoas/resumo', { periodo: 'mensal' });
    await usar('Últimos 30 dias', 'Escolher datas');
    await tela.fixture.whenStable();
    const popup = document.querySelector('mat-dialog-container')!;
    const [de, ate] = popup.querySelectorAll('input');
    [de.value, ate.value] = ['2026-11-01', '2026-11-20'];
    popup.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    await vi.waitFor(() => responder('/pessoas/resumo', { de: '2026-11-01', ate: '2026-11-20' }));
    await tela.fixture.whenStable();
    expect(raiz.textContent).toContain('01/11/2026 a 20/11/2026');
  });

  it('pede o item antes de buscar, e não deixa baixar sem ele', async () => {
    const { raiz } = await abrir('historico-material');
    expect(raiz.textContent).toContain('Escolha um item');
    expect(raiz.querySelector<HTMLButtonElement>('.relatorios__baixar')!.disabled).toBe(true);
  });

  it('mostra a mensagem da API quando o PDF falha', async () => {
    const { tela, raiz } = await abrir('materiais');
    responder('/materiais/resumo', {});
    await tela.fixture.whenStable();
    raiz.querySelector<HTMLButtonElement>('.relatorios__baixar')!.click();
    api
      .expectOne((r) => r.url.endsWith('/materiais/pdf'))
      .flush(new Blob(['{"detail":"Tente mais tarde"}']), { status: 500, statusText: 'Erro' });
    await vi.waitFor(() =>
      expect(raiz.querySelector('[role=alert]')?.textContent).toContain('Tente mais tarde'),
    );
  });

  it('endereço desconhecido abre o primeiro relatório', async () => {
    await abrir('nao-existe');
    await vi.waitFor(() => responder('/pessoas/resumo', { periodo: 'mensal' }));
  });
});
