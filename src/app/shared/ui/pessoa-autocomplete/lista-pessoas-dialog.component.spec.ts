import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';

import { PessoaService } from '../../../features/pessoas/pessoa.service';
import { ListaPessoasDialogComponent } from './lista-pessoas-dialog.component';

describe('ListaPessoasDialogComponent', () => {
  it('lista com o CPF escondido, muda de página e devolve quem foi escolhido', () => {
    const close = vi.fn();
    const ana = {
      id: 3,
      nome: 'Ana Teste',
      cpf: '11144477735',
      telefone_principal: null,
      data_nascimento: '1990-02-01',
    };
    const listar = vi.fn().mockReturnValue(of({ items: [ana], total: 45 }));
    TestBed.configureTestingModule({
      providers: [
        { provide: PessoaService, useValue: { listar } },
        { provide: MatDialogRef, useValue: { close } },
        { provide: MAT_DIALOG_DATA, useValue: { busca: 'ana' } },
      ],
    });
    const tela = TestBed.createComponent(ListaPessoasDialogComponent);
    tela.detectChanges();
    const raiz = tela.nativeElement as HTMLElement;
    expect(listar).toHaveBeenCalledWith({ busca: 'ana', skip: 0, take: 20 });
    expect(raiz.textContent).toContain('01/02/1990');
    expect(raiz.textContent).not.toContain('11144477735');
    expect(raiz.textContent).not.toContain('111.444.777-35');

    (raiz.querySelector('[aria-label="Próxima página"]') as HTMLElement).click();
    expect(listar).toHaveBeenLastCalledWith({ busca: 'ana', skip: 20, take: 20 });
    (raiz.querySelector('li button') as HTMLElement).click();
    expect(close).toHaveBeenCalledWith({ id: 3, nome: 'Ana Teste' });
  });
});
