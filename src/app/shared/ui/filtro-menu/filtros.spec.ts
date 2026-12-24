import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BarraFiltrosComponent, CampoBuscaComponent } from './barra-filtros.component';
import { Datas } from './escolher-datas-dialog.component';
import { FiltroDatasComponent, periodosDaLista } from './filtro-datas.component';
import { FiltroOpcoesComponent } from './filtro-opcoes.component';

@Component({
  imports: [
    BarraFiltrosComponent,
    CampoBuscaComponent,
    FiltroDatasComponent,
    FiltroOpcoesComponent,
  ],
  template: `
    <app-barra-filtros>
      <app-campo-busca busca ajuda="Nome" [valor]="busca()" (buscar)="procurar($event)" />
      <app-filtro-opcoes
        padrao="ativos"
        [opcoes]="opcoes"
        [valor]="situacao()"
        (mudanca)="situacao.set($event)"
      />
      <app-filtro-datas
        rotulo="Entrada"
        [de]="datas().de"
        [ate]="datas().ate"
        (mudanca)="datas.set($event)"
      />
    </app-barra-filtros>
  `,
})
class Tela {
  readonly opcoes = [
    { valor: 'ativos', rotulo: 'Ativos' },
    { valor: 'todos', rotulo: 'Todos' },
  ];
  readonly situacao = signal('ativos');
  readonly datas = signal<Datas>({ de: '', ate: '' });
  readonly busca = signal('');
  readonly buscas: string[] = [];

  procurar(texto: string): void {
    this.buscas.push(texto);
    this.busca.set(texto);
  }
}

describe('barra de filtros das listas', () => {
  let tela: ComponentFixture<Tela>;
  const raiz = () => tela.nativeElement as HTMLElement;
  const botao = (nome: string) =>
    [...raiz().querySelectorAll('button')].find((b) => b.ariaLabel?.startsWith(nome))!;
  const itens = () => [...document.querySelectorAll<HTMLElement>('.menu-filtro [mat-menu-item]')];

  async function usar(menu: string, item: string): Promise<void> {
    botao(menu).click();
    await tela.whenStable();
    itens()
      .find((i) => i.textContent?.includes(item))!
      .click();
    await vi.waitFor(() => expect(itens().length).toBe(0));
    await tela.whenStable();
  }

  beforeEach(async () => {
    tela = TestBed.createComponent(Tela);
    await tela.whenStable();
  });

  it('só destaca a opção diferente da padrão, e limpar volta para ela', async () => {
    expect(botao('Situação').textContent).toContain('Ativos');
    expect(botao('Limpar situação')).toBeUndefined();
    await usar('Situação', 'Todos');
    expect(botao('Situação').textContent).toContain('Situação: Todos');
    botao('Limpar situação').click();
    await tela.whenStable();
    expect(tela.componentInstance.situacao()).toBe('ativos');
  });

  it('escolhe um período pronto e limpa', async () => {
    await usar('Entrada', 'Mês passado');
    const { de, ate } = periodosDaLista(false)[2];
    expect(tela.componentInstance.datas()).toEqual({ de, ate });
    expect(botao('Entrada').textContent).toContain('Entrada: Mês passado');
    botao('Limpar entrada').click();
    expect(tela.componentInstance.datas()).toEqual({ de: '', ate: '' });
  });

  it('aceita só uma das datas', async () => {
    await usar('Entrada', 'Escolher datas');
    const popup = document.querySelector('mat-dialog-container')!;
    const aplicar = popup.querySelector<HTMLButtonElement>('button[type=submit]')!;
    aplicar.click();
    await tela.whenStable();
    expect(popup.textContent).toContain('Informe pelo menos uma data.');
    popup.querySelectorAll('input')[1].value = '2026-03-31';
    aplicar.click();
    await vi.waitFor(() =>
      expect(tela.componentInstance.datas()).toEqual({ de: '', ate: '2026-03-31' }),
    );
    await tela.whenStable();
    expect(botao('Entrada').textContent).toContain('Entrada: até 31/03/2026');
  });

  it('procura uma vez só, ao parar de digitar ou no Enter', async () => {
    const campo = raiz().querySelector('input')!;
    for (const texto of ['a', 'an', 'ana']) {
      campo.value = texto;
      campo.dispatchEvent(new Event('input'));
    }
    campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(tela.componentInstance.buscas).toEqual(['ana']);
    await new Promise((r) => setTimeout(r, 350));
    expect(tela.componentInstance.buscas).toEqual(['ana']);
    campo.value = '';
    campo.dispatchEvent(new Event('input'));
    await vi.waitFor(() => expect(tela.componentInstance.buscas).toEqual(['ana', '']));
  });
});

describe('periodosDaLista', () => {
  it('usa meses inteiros e atravessa o ano', () => {
    const datas = (futuro: boolean, dia: Date) =>
      periodosDaLista(futuro, dia).map((p) => `${p.nome}: ${p.de} ${p.ate}`);
    expect(datas(false, new Date(2028, 0, 31, 23, 59))).toEqual([
      'Hoje: 2028-01-31 2028-01-31',
      'Este mês: 2028-01-01 2028-01-31',
      'Mês passado: 2027-12-01 2027-12-31',
      'Este ano: 2028-01-01 2028-12-31',
    ]);
    expect(datas(true, new Date(2028, 0, 31))[2]).toBe('Mês que vem: 2028-02-01 2028-02-29');
  });
});
