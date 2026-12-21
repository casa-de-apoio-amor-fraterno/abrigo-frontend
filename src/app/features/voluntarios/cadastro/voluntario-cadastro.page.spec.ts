import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';

import { VoluntarioCadastroPage } from './voluntario-cadastro.page';

describe('VoluntarioCadastroPage', () => {
  it('mantém os contatos digitados ao trocar de aba', () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: MatDialogRef, useValue: { close: () => undefined } },
      ],
    });
    const fixture = TestBed.createComponent(VoluntarioCadastroPage);
    const tela = fixture.componentInstance as unknown as {
      abaAtiva: WritableSignal<string>;
      contatosLocais: WritableSignal<object[]>;
    };
    const texto = () => fixture.nativeElement.textContent;

    tela.contatosLocais.set([
      { numero: '42 99999-0001', nomeContato: null, observacao: null, principal: true },
    ]);
    for (const aba of ['contatos', 'dados', 'contatos']) {
      tela.abaAtiva.set(aba);
      fixture.detectChanges();
      expect(texto().includes('42 99999-0001')).toBe(aba === 'contatos');
    }
  });
});
