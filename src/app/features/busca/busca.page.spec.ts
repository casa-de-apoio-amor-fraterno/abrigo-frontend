import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { BuscaPage } from './busca.page';

const VAZIO = { items: [], total: 0 };
const emprestimo = (id: number, usa: string, responsavel: string | null) => ({
  id,
  id_pessoa: id,
  nome_pessoa: usa,
  responsavel_nome: responsavel,
  situacao: 'Pendente',
  numero_contrato: `${id}/2026`,
  data_emprestimo: null,
  data_devolucao: null,
  itens: [],
});

describe('pesquisa geral', () => {
  function pesquisar(pessoas: object[]) {
    const params = convertToParamMap({ q: 'Ana' });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: params }, queryParamMap: of(params) },
        },
      ],
    });
    const api = TestBed.inject(HttpTestingController);
    const tela = TestBed.createComponent(BuscaPage);
    tela.detectChanges();
    api.expectOne((r) => r.url === '/api/pessoas').flush({ items: pessoas, total: 1 });
    api.expectOne((r) => r.url === '/api/materiais').flush(VAZIO);
    api.expectOne((r) => r.url === '/api/voluntarios').flush(VAZIO);
    api.match((r) => r.url === '/api/estadias').forEach((r) => r.flush(VAZIO));
    const pedido = (chave: string) =>
      api.expectOne((r) => r.url === '/api/emprestimos' && r.params.has(chave));
    const nomes = () => {
      tela.detectChanges();
      return [...tela.nativeElement.querySelectorAll('.busca__item strong')].map((e) =>
        (e as HTMLElement).textContent?.trim(),
      );
    };
    return { api, tela, pedido, nomes, texto: () => tela.nativeElement.textContent as string };
  }

  it('acha o empréstimo de quem só assinou, sem cadastro de pessoa', () => {
    const { pedido, nomes, texto } = pesquisar([]);
    const req = pedido('responsavel');
    expect(req.request.params.get('responsavel')).toBe('Ana');
    req.flush({ items: [emprestimo(1, 'Maria', 'Ana Paula')], total: 1 });

    expect(nomes()).toEqual(['Maria']);
    expect(texto()).toContain('Responsável: Ana Paula');
  });

  it('junta com os de quem usa, sem repetir', () => {
    const { pedido, nomes } = pesquisar([{ id: 1, nome: 'Ana', cpf: null }]);
    const um = emprestimo(1, 'Ana', 'Ana Paula');
    pedido('id_pessoa').flush({ items: [um, emprestimo(2, 'Ana', null)], total: 2 });
    pedido('responsavel').flush({ items: [um, emprestimo(3, 'José', 'Ana Paula')], total: 2 });

    expect(nomes()).toEqual(['Ana', 'Ana', 'José']);
  });

  it('no popup de devolver, lista só o que ainda está com a pessoa', () => {
    const { api, tela, pedido } = pesquisar([]);
    pedido('responsavel').flush({ items: [emprestimo(1, 'Maria', 'Ana Paula')], total: 1 });
    tela.detectChanges();
    const botoes = [...tela.nativeElement.querySelectorAll('button')] as HTMLElement[];
    botoes.find((b) => b.textContent?.trim() === 'Devolver')!.click();

    const item = (id: number, descricao: string, situacao: string) => ({
      id,
      id_emprestimo: 1,
      id_material: id,
      descricao_material: descricao,
      tem_foto_material: false,
      situacao,
    });
    api
      .expectOne('/api/emprestimos/1/itens')
      .flush([
        item(1, 'Andador', 'Devolvido'),
        item(2, 'Muleta', 'Pendente'),
        item(3, 'Cama', 'Renovado'),
      ]);
    tela.detectChanges();

    // O popup de ação pode ser levado para o <body>, fora da tela.
    const itens = [...document.querySelectorAll('.busca__itens-devolver li > span')];
    expect(itens.map((i) => i.textContent?.trim())).toEqual(['Muleta', 'Cama']);
  });
});
