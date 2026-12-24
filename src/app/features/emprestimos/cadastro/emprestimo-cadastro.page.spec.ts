import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { EmprestimoCadastroPage } from './emprestimo-cadastro.page';

const EMPRESTIMO = {
  id: 5,
  id_pessoa: 1,
  id_usuario: 7,
  nome_pessoa: 'Maria',
  responsavel_nome: 'Ana Paula',
  responsavel: {
    nome: 'Ana Paula',
    cpf: '52998224725',
    telefone: null,
    endereco: null,
    parentesco: 'Filha',
  },
  email_assinante: 'ana@exemplo.org',
  situacao: 'Pendente',
  numero_contrato: '5/2026',
  observacao: null,
  data_emprestimo: '2026-02-01',
  data_devolucao: '2026-03-01',
  data_devolucao_efetiva: null,
  ativo: true,
  itens: [],
};

describe('cadastro de empréstimo', () => {
  let tela: ComponentFixture<EmprestimoCadastroPage>;
  let api: HttpTestingController;

  function abrir(contratos: object[] = []): void {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MatDialogRef, useValue: { close: () => undefined } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } },
        },
      ],
    });
    api = TestBed.inject(HttpTestingController);
    tela = TestBed.createComponent(EmprestimoCadastroPage);
    api.expectOne('/api/emprestimos/envio-email').flush({ configurado: true, tem_diretoria: true });
    api.expectOne('/api/emprestimos/5').flush(EMPRESTIMO);
    api.expectOne('/api/pessoas/1').flush({ id: 1, nome: 'Maria', contatos: [] });
    api.expectOne('/api/emprestimos/5/itens').flush([]);
    api.expectOne('/api/emprestimos/5/historico').flush([]);
    api.expectOne('/api/emprestimos/5/contratos').flush(contratos);
    tela.detectChanges();
  }

  const campo = (nome: string): HTMLInputElement =>
    tela.nativeElement.querySelector(`[formControlName="${nome}"]`);

  function preencher(nome: string, valor: string): void {
    campo(nome).value = valor;
    campo(nome).dispatchEvent(new Event('input'));
  }

  function salvar(): void {
    tela.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    tela.detectChanges();
  }

  it('envia o responsável e o e-mail de quem assina', () => {
    abrir();
    preencher('telefone', '4299990000');
    salvar();

    const { body } = api.expectOne({ method: 'PUT', url: '/api/emprestimos/5' }).request;
    expect(body.id_pessoa).toBe(1);
    expect(body.responsavel).toEqual({ ...EMPRESTIMO.responsavel, telefone: '4299990000' });
    expect(body.email_assinante).toBe('ana@exemplo.org');
  });

  it('desmarcar a opção grava sem responsável', () => {
    abrir();
    tela.nativeElement.querySelector('mat-checkbox input').click();
    tela.detectChanges();
    expect(campo('cpf')).toBeNull();
    salvar();

    const { body } = api.expectOne({ method: 'PUT', url: '/api/emprestimos/5' }).request;
    expect(body.responsavel).toBeNull();
  });

  it('não envia com CPF incompleto nem com e-mail inválido', () => {
    abrir();
    preencher('cpf', '529982');
    salvar();
    api.expectNone({ method: 'PUT', url: '/api/emprestimos/5' });

    preencher('cpf', '529.982.247-25');
    tela.componentInstance['form'].controls.emailAssinante.setValue('ana@');
    salvar();
    api.expectNone({ method: 'PUT', url: '/api/emprestimos/5' });
  });

  it('com contrato assinado, nome e CPF do responsável ficam travados', () => {
    abrir([
      {
        id: 1,
        id_emprestimo: 5,
        id_usuario: 7,
        tipo: 'Comodato',
        data_assinatura: '2026-02-01T10:00:00',
        envio_assinante: 'Enviado',
        envio_diretoria: 'Falhou',
      },
    ]);
    expect(campo('nome').readOnly || campo('nome').disabled).toBe(true);
    expect(campo('cpf').readOnly || campo('cpf').disabled).toBe(true);
    expect(campo('telefone').disabled).toBe(false);
  });

  it('barra a data estranha, mas aceita a antiga que não mudou', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2030, 0, 10) });
    abrir();
    // Mudar só a observação salva, apesar de as datas terem mais de um ano.
    preencher('observacao', 'Conferido');
    salvar();
    api.expectOne({ method: 'PUT', url: '/api/emprestimos/5' });

    preencher('dataDevolucao', '2039-03-01');
    salvar();
    api.expectNone({ method: 'PUT', url: '/api/emprestimos/5' });
    expect(tela.nativeElement.textContent).toContain('Use uma data de 01/02/2026 a 10/01/2031');

    // O empréstimo passou para depois da devolução prevista.
    preencher('dataDevolucao', '2026-03-01');
    preencher('dataEmprestimo', '2026-03-02');
    salvar();
    api.expectNone({ method: 'PUT', url: '/api/emprestimos/5' });

    preencher('dataDevolucao', '2026-03-02');
    salvar();
    api.expectOne({ method: 'PUT', url: '/api/emprestimos/5' });
    vi.useRealTimers();
  });
});
