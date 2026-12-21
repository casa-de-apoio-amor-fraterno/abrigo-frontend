import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { HomePage } from './home.page';

describe('avisos de vencimento da tela Início', () => {
  let tela: ComponentFixture<HomePage>;

  const alerta = (id: number, mudancas: object) => ({
    id_emprestimo: id,
    id_item: id,
    id_pessoa: id,
    nome_pessoa: 'Maria Silva',
    telefone_pessoa: '(42) 98888-0000',
    responsavel_nome: null,
    responsavel_telefone: null,
    descricao_material: 'Andador',
    numero_patrimonio_material: null,
    data_devolucao: '2026-02-10',
    dias_restantes: 3,
    ...mudancas,
  });

  function abrir(...alertas: object[]): HTMLElement {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const api = TestBed.inject(HttpTestingController);
    tela = TestBed.createComponent(HomePage);
    api.expectOne('/api/emprestimos/alertas-vencimento').flush(alertas);
    tela.detectChanges();
    return tela.nativeElement;
  }

  const contatos = (el: HTMLElement) =>
    [...el.querySelectorAll<HTMLAnchorElement>('.vencimentos__ligar')].map((a) => ({
      texto: a.textContent!.replace(/\s+/g, ' ').replace('chat', '').trim(),
      url: decodeURIComponent(a.href),
    }));

  it('mostra o responsável e o contato de cada um, com o nome', () => {
    const el = abrir(
      alerta(1, { responsavel_nome: 'Ana Souza', responsavel_telefone: '(42) 90000-0000' }),
    );
    expect(el.textContent).toContain('Responsável: Ana Souza');

    const [ana, maria] = contatos(el);
    expect(ana.texto).toBe('Ana: (42) 90000-0000');
    expect(ana.url).toContain('wa.me/5542900000000');
    expect(ana.url).toContain('Olá, Ana Souza!');
    expect(ana.url).toContain('para uso de Maria Silva');
    expect(maria.texto).toBe('Maria: (42) 98888-0000');
    expect(maria.url).toContain('Olá, Maria Silva!');
  });

  it('sem responsável, continua como antes', () => {
    const el = abrir(alerta(1, {}));
    expect(el.textContent).not.toContain('Responsável:');
    expect(contatos(el).map((c) => c.texto)).toEqual(['(42) 98888-0000']);
  });

  it('responsável sem telefone deixa só o contato de quem usa', () => {
    const el = abrir(alerta(1, { responsavel_nome: 'Ana Souza' }));
    expect(contatos(el).map((c) => c.texto)).toEqual(['Maria: (42) 98888-0000']);
  });

  it('a busca acha pelo responsável', () => {
    const el = abrir(alerta(1, { responsavel_nome: 'Ana Souza' }), alerta(2, {}));
    const busca = el.querySelector<HTMLInputElement>('.vencimentos__busca')!;
    busca.value = 'ana s';
    busca.dispatchEvent(new Event('input'));
    tela.detectChanges();
    expect(el.querySelectorAll('.vencimentos__card').length).toBe(1);
  });
});
