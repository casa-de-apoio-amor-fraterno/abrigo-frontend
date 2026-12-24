import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { MaterialConsultaPage } from './material-consulta.page';

describe('consulta de materiais', () => {
  it('mostra quantas pessoas cada material ajudou e filtra por situação', () => {
    TestBed.configureTestingModule({
      imports: [MaterialConsultaPage],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const api = TestBed.inject(HttpTestingController);
    const tela = TestBed.createComponent(MaterialConsultaPage);
    const material = {
      id: 1,
      descricao: 'Andador',
      numero_patrimonio: null,
      situacao: 'Disponível',
      disponivel_emprestimo: true,
      tem_foto: false,
    };
    api
      .expectOne((r) => r.url === '/api/materiais')
      .flush({
        items: [
          { ...material, pessoas_ajudadas: 1 },
          { ...material, id: 2, pessoas_ajudadas: 7 },
        ],
        total: 2,
      });
    tela.detectChanges();

    const texto = tela.nativeElement.textContent.replace(/\s+/g, ' ');
    expect(texto).toContain('1 pessoa ajudada');
    expect(texto).toContain('7 pessoas ajudadas');

    tela.nativeElement.querySelector('app-filtro-menu .abrir').click();
    tela.detectChanges();
    [...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
      .find((i) => i.textContent?.includes('Alocado'))!
      .click();
    const { params } = api.expectOne((r) => r.url === '/api/materiais').request;
    expect(params.get('situacao')).toBe('Alocado');
    expect(params.get('ordem')).toBe('descricao');
    expect(params.has('id_local')).toBe(false);
  });
});
