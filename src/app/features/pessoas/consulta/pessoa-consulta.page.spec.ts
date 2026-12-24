import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { periodosDaLista } from '../../../shared/ui/filtro-menu/filtro-datas.component';
import { PessoaConsultaPage } from './pessoa-consulta.page';

const pessoa = (id: number, nome: string, emprestimos_abertos: unknown[]) => ({
  id,
  nome,
  cpf: null,
  telefone_principal: null,
  data_nascimento: '1950-01-01',
  tem_foto: false,
  emprestimos_abertos,
});

const emprestimo = {
  id: 7,
  data_emprestimo: '2026-10-01',
  data_devolucao: '2026-11-01',
  vencido: true,
  itens: [{ descricao_material: 'Cadeira de rodas', numero_patrimonio: '0042' }],
};

describe('PessoaConsultaPage', () => {
  let fixture: ComponentFixture<PessoaConsultaPage>;
  let api: HttpTestingController;
  const tela = () => fixture.nativeElement as HTMLElement;

  function escolher(menu: string, item: string): void {
    const botoes = [...tela().querySelectorAll<HTMLElement>('app-filtro-menu .abrir')];
    botoes.find((b) => b.ariaLabel?.startsWith(menu))!.click();
    fixture.detectChanges();
    const itens = [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
    itens.filter((i) => i.textContent?.includes(item)).at(-1)!.click();
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PessoaConsultaPage);
    fixture.detectChanges();
    api
      .expectOne((r) => r.url === '/api/pessoas')
      .flush({ items: [pessoa(1, 'Ana', [emprestimo]), pessoa(2, 'Bia', [])], total: 2 });
    fixture.detectChanges();
  });

  it('mostra quantos empréstimos há em aberto e expande sem nova consulta', () => {
    const botoes = tela().querySelectorAll<HTMLButtonElement>('.pessoas__emprestimos');
    expect(botoes.length).toBe(1);
    expect(botoes[0].textContent).toContain('1 em aberto, 1 vencido');
    expect(botoes[0].getAttribute('aria-expanded')).toBe('false');

    botoes[0].click();
    fixture.detectChanges();

    const detalhe = tela().querySelector('.pessoas__detalhe')!;
    expect(detalhe.textContent).toContain('Cadeira de rodas');
    expect(detalhe.textContent).toContain('Patrimônio 0042');
    expect(detalhe.textContent).toContain('01/11/2026');
    expect(detalhe.querySelector('a')!.getAttribute('href')).toBe('/emprestimos/7/editar');
    expect(botoes[0].getAttribute('aria-expanded')).toBe('true');

    botoes[0].click();
    fixture.detectChanges();
    expect(tela().querySelector('.pessoas__detalhe')).toBeNull();
    api.verify();
  });

  it('envia o período e o filtro escolhidos', () => {
    const { de, ate } = periodosDaLista(false)[2];
    escolher('Cadastro', 'Mês passado');
    api.expectOne((r) => r.url === '/api/pessoas');
    escolher('Mostrar', 'empréstimo');

    const { params } = api.expectOne((r) => r.url === '/api/pessoas').request;
    expect(params.get('cadastro_inicio')).toBe(de);
    expect(params.get('cadastro_fim')).toBe(ate);
    expect(params.get('com_emprestimo_aberto')).toBe('true');
    expect(params.has('sem_contato')).toBe(false);
  });

  it('Conferir CPF mostra o motivo em cada ficha', () => {
    expect(tela().querySelector('.pessoas__problema-cpf')).toBeNull();
    escolher('Mostrar', 'Conferir CPF');

    const consulta = api.expectOne((r) => r.url === '/api/pessoas');
    expect(consulta.request.params.get('conferir_cpf')).toBe('true');
    consulta.flush({
      items: [
        { ...pessoa(1, 'Ana', []), problema_cpf: 'invalido' },
        { ...pessoa(2, 'Bia', []), problema_cpf: 'repetido' },
      ],
      total: 2,
    });
    fixture.detectChanges();
    const motivos = [...tela().querySelectorAll('.pessoas__problema-cpf')];
    expect(motivos.map((m) => m.textContent)).toEqual(['CPF inválido', 'CPF repetido']);
  });
});
