import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { EmprestimoConsultaPage } from './emprestimo-consulta.page';

describe('consulta de empréstimos', () => {
  let tela: ComponentFixture<EmprestimoConsultaPage>;
  let api: HttpTestingController;

  const pedido = () => api.expectOne((r) => r.url === '/api/emprestimos');
  const vazio = { items: [], total: 0 };

  function escolher(menu: string, item: string): void {
    const botoes = [...tela.nativeElement.querySelectorAll('app-filtro-menu .abrir')];
    botoes.find((b: HTMLElement) => b.ariaLabel?.startsWith(menu)).click();
    tela.detectChanges();
    const itens = [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
    itens.filter((i) => i.textContent?.includes(item)).at(-1)!.click();
    tela.detectChanges();
  }

  function filtrar(rotulo: string, menu = 'Situação') {
    escolher(menu, rotulo);
    const req = pedido();
    req.flush(vazio);
    tela.detectChanges();
    return req.request.params;
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 1, 10) });
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(HttpTestingController);
    tela = TestBed.createComponent(EmprestimoConsultaPage);
  });

  afterEach(() => vi.useRealTimers());

  it('mostra quem usa e o responsável', () => {
    const base = {
      id: 1,
      id_pessoa: 1,
      nome_pessoa: 'Maria',
      responsavel_nome: 'Ana',
      situacao: 'Pendente',
      numero_contrato: '1/2026',
      data_emprestimo: '2026-02-01',
      data_devolucao: '2026-03-01',
      itens: [],
    };
    pedido().flush({ items: [base, { ...base, id: 2, responsavel_nome: null }], total: 2 });
    tela.detectChanges();

    const texto = tela.nativeElement.textContent;
    expect(texto).toContain('Maria');
    expect(texto.match(/Responsável: Ana/g)?.length).toBeGreaterThan(0);
    expect(texto).not.toContain('Responsável: null');
  });

  it('filtra por prazo sem mandar situação', () => {
    pedido().flush(vazio);
    tela.detectChanges();

    for (const [rotulo, valor] of [
      ['Próximos a vencer', 'proximo'],
      ['Vencidos', 'vencido'],
    ]) {
      const params = filtrar(rotulo);
      expect(params.get('vencimento')).toBe(valor);
      expect(params.has('situacao')).toBe(false);
    }
  });

  it('o período do empréstimo traz também os devolvidos, e dá para juntar os dois filtros', () => {
    pedido().flush(vazio);
    tela.detectChanges();

    const mes = filtrar('Este mês', 'Empréstimo');
    expect(mes.get('data_emprestimo_inicio')).toBe('2026-02-01');
    expect(mes.get('data_emprestimo_fim')).toBe('2026-02-28');
    expect(mes.has('situacao')).toBe(false);

    const devolvidos = filtrar('Devolvidos');
    expect(devolvidos.get('situacao')).toBe('Devolvido');
    expect(devolvidos.get('data_emprestimo_inicio')).toBe('2026-02-01');
  });

  it('o CSV usa os mesmos filtros da lista', () => {
    pedido().flush(vazio);
    tela.detectChanges();
    filtrar('Vencidos');

    const botoes = [...tela.nativeElement.querySelectorAll('button')] as HTMLElement[];
    botoes.find((b) => b.textContent?.includes('Exportar CSV'))!.click();

    const { params } = pedido().request;
    expect(params.get('vencimento')).toBe('vencido');
    expect(params.get('take')).toBe('2000');
  });
});
