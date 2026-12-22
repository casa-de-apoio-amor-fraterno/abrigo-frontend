import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { ContatoFormulario } from '../../../shared/data/contato/contato.model';
import { PessoaCadastroPage } from './pessoa-cadastro.page';

const contato = (numero: string): ContatoFormulario => ({
  numero,
  nomeContato: null,
  observacao: null,
  principal: false,
});

describe('PessoaCadastroPage', () => {
  let fixture: ComponentFixture<PessoaCadastroPage>;
  let api: HttpTestingController;

  function abrir(id: string | null): void {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', component: PessoaCadastroPage }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MatDialogRef, useValue: { close: () => undefined } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } },
        },
      ],
    });
    api = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PessoaCadastroPage);
    fixture.detectChanges();
    api.expectOne('/api/estados').flush([]);
  }

  const texto = () => (fixture.nativeElement as HTMLElement).textContent ?? '';
  const pills = () =>
    [...fixture.nativeElement.querySelectorAll('.cadastro-dialog__pill')] as HTMLButtonElement[];
  const abaAtiva = () =>
    fixture.nativeElement.querySelector('.cadastro-dialog__pill--ativa').textContent.trim();

  async function atualizar(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function irPara(rotulo: string): Promise<void> {
    pills()
      .find((p) => p.textContent?.trim() === rotulo)!
      .click();
    await atualizar();
  }

  async function salvar(): Promise<void> {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await atualizar();
  }

  function preencher(controle: string, valor: string): void {
    const campo = fixture.nativeElement.querySelector(`[formControlName="${controle}"]`);
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  }

  async function adicionarContato(numero: string): Promise<void> {
    vi.spyOn(MatDialog.prototype, 'open').mockReturnValueOnce({
      afterClosed: () => of({ tipo: 'local-salvar', dados: contato(numero) }),
    } as never);
    fixture.nativeElement.querySelector('.contatos__novo').click();
    await atualizar();
  }

  it('sem contato, leva até a aba com a mensagem e não envia', async () => {
    abrir(null);
    preencher('nome', 'Ana');
    preencher('dataNascimento', '1990-01-01');

    await salvar();

    expect(abaAtiva()).toBe('Contatos *');
    expect(texto()).toContain('Informe ao menos um contato antes de salvar.');
    api.expectNone('/api/pessoas');
  });

  it('com campo obrigatório vazio, volta para a aba dos dados', async () => {
    abrir(null);
    await irPara('Contatos *');

    await salvar();

    expect(abaAtiva()).toBe('Dados pessoais');
  });

  it('guarda os contatos ao trocar de aba e envia todos, sem o Cartão SUS', async () => {
    abrir(null);
    preencher('nome', 'Ana');
    preencher('dataNascimento', '1990-01-01');
    await irPara('Contatos *');
    await adicionarContato('111');
    await irPara('Dados pessoais');
    await irPara('Contatos *');
    expect(texto()).toContain('111');
    await adicionarContato('222');

    await salvar();

    const corpo = api.expectOne('/api/pessoas').request.body;
    expect(corpo.contatos.map((c: { numero: string }) => c.numero)).toEqual(['111', '222']);
    expect(corpo).not.toHaveProperty('cartao_sus');
  });

  it('pessoa antiga sem contato abre, avisa e só salva depois de ganhar um', async () => {
    abrir('5');
    api.expectOne('/api/pessoas/5').flush({
      id: 5,
      nome: 'Antiga',
      data_nascimento: '1950-01-01',
      telefone_principal: null,
      tem_foto: false,
      id_estado: null,
      id_municipio: null,
    });
    await atualizar();
    expect(texto()).toContain('Esta pessoa ainda não tem contato.');

    await salvar();
    expect(abaAtiva()).toBe('Contatos *');
    api.expectOne('/api/pessoas/5/contatos').flush([]);
    await atualizar();
    expect(texto()).toContain('Informe ao menos um contato antes de salvar.');

    vi.spyOn(MatDialog.prototype, 'open').mockReturnValueOnce({
      afterClosed: () => of({ tipo: 'persistido' }),
    } as never);
    fixture.nativeElement.querySelector('.contatos__novo').click();
    api
      .expectOne('/api/pessoas/5/contatos')
      .flush([{ id: 1, numero: '111', nome_contato: null, observacao: null, principal: true }]);
    await atualizar();
    expect(texto()).not.toContain('Informe ao menos um contato antes de salvar.');

    await salvar();
    expect(api.expectOne('/api/pessoas/5').request.method).toBe('PUT');
  });

  describe('CPF que já existe com outro nome', () => {
    const aviso = 'O nome não confere com este CPF. Confira os dois.';
    const confirmar = (): HTMLButtonElement | null =>
      fixture.nativeElement.querySelector('.pessoa-cadastro__conferir');

    beforeEach(async () => {
      abrir(null);
      preencher('nome', 'Ana');
      preencher('dataNascimento', '1990-01-01');
      preencher('cpf', '52998224725');
      await irPara('Contatos *');
      await adicionarContato('111');
      await irPara('Dados pessoais');
      await salvar();
      const primeira = api.expectOne('/api/pessoas');
      expect(primeira.request.body.confirmar_nome_diferente).toBe(false);
      primeira.flush({ codigo: 'nome_diferente', detail: aviso }, { status: 409, statusText: '' });
      await atualizar();
    });

    it('mostra o aviso e salva depois da conferência', () => {
      expect(texto()).toContain(aviso);
      confirmar()!.click();
      expect(api.expectOne('/api/pessoas').request.body.confirmar_nome_diferente).toBe(true);
    });

    it('corrigir o CPF desfaz o pedido de conferência', async () => {
      preencher('cpf', '11144477735');
      await atualizar();
      expect(confirmar()).toBeNull();
      expect(texto()).not.toContain(aviso);
      await salvar();
      expect(api.expectOne('/api/pessoas').request.body.confirmar_nome_diferente).toBe(false);
    });
  });
});
