import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ComposicaoFamiliarTabComponent } from './composicao-familiar-tab.component';
import { ComposicaoFamiliarCreateDto } from './composicao-familiar.dto';

const membro = (nome: string): ComposicaoFamiliarCreateDto => ({
  nome,
  idade: '40',
  grau_parentesco: 'Filha',
  estado_civil: null,
  renda: null,
  ocupacao: null,
});

describe('ComposicaoFamiliarTabComponent', () => {
  function criar() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    return TestBed.createComponent(ComposicaoFamiliarTabComponent);
  }

  it('reabre com quem já foi digitado, e o próximo membro se junta aos anteriores', () => {
    const fixture = criar();
    const emitidos: ComposicaoFamiliarCreateDto[][] = [];
    fixture.componentInstance.membrosLocaisChange.subscribe((m) => emitidos.push(m));
    fixture.componentRef.setInput('membrosIniciais', [membro('Rosa')]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Rosa');

    const aba = fixture.componentInstance as unknown as {
      form: { patchValue(v: object): void };
      novoMembro(): void;
      salvar(): void;
    };
    aba.novoMembro();
    aba.form.patchValue({ nome: 'Lia', grauParentesco: 'Neta' });
    aba.salvar();
    expect(emitidos.at(-1)?.map((m) => m.nome)).toEqual(['Rosa', 'Lia']);
  });

  it('na edição, carrega quem já está cadastrado', () => {
    const fixture = criar();
    fixture.componentRef.setInput('pessoaId', 7);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne((r) => r.url.endsWith('/pessoas/7/composicao-familiar'))
      .flush([{ ...membro('Rosa'), id: 1, id_pessoa: 7 }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Rosa');
  });
});
