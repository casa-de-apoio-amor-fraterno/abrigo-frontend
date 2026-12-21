import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ContatosTabComponent } from './contatos-tab.component';

const dto = (id: number) => ({
  id,
  numero: `9999-000${id}`,
  nome_contato: null,
  observacao: null,
  principal: false,
});

describe('ContatosTabComponent', () => {
  let fixture: ComponentFixture<ContatosTabComponent>;

  async function editarPrimeiro(quantos: number, obrigatorio?: boolean): Promise<string> {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(ContatosTabComponent);
    fixture.componentRef.setInput('recursoBase', '/c');
    if (obrigatorio) {
      fixture.componentRef.setInput('obrigatorio', true);
    }
    fixture.detectChanges();
    const contatos = Array.from({ length: quantos }, (_, i) => dto(i + 1));
    TestBed.inject(HttpTestingController).expectOne('/c').flush(contatos);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.contatos__cartao').click();
    await fixture.whenStable();
    return document.querySelector('mat-dialog-container')?.textContent ?? '';
  }

  it('não deixa remover o único contato quando é obrigatório', async () => {
    const popup = await editarPrimeiro(1, true);
    expect(popup).toContain('Este é o único contato.');
    expect(popup).not.toContain('Remover ');
  });

  it('deixa remover quando há outro', async () => {
    expect(await editarPrimeiro(2, true)).toContain('Remover ');
  });

  it('sem ser obrigatório (voluntários), tudo continua como antes', async () => {
    const popup = await editarPrimeiro(1);
    expect(popup).toContain('Remover ');
    expect(popup).not.toContain('único contato');
    expect(fixture.nativeElement.textContent).not.toContain('Informe ao menos um');
  });
});
