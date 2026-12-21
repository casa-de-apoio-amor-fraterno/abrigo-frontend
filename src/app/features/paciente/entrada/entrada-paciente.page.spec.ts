import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { EntradaPacientePage } from './entrada-paciente.page';

describe('EntradaPacientePage', () => {
  it('formata o código digitado e abre a assinatura', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const tela = TestBed.createComponent(EntradaPacientePage);
    tela.detectChanges();
    const elemento: HTMLElement = tela.nativeElement;

    const campo = elemento.querySelector('input')!;
    campo.value = 'k7m29pqx';
    campo.dispatchEvent(new Event('input'));
    tela.detectChanges();
    elemento.querySelector<HTMLButtonElement>('.entrada__contrato-botao')!.click();

    expect(navegar).toHaveBeenCalledWith(['/assinar', 'K7M2-9PQX']);
    expect(elemento.querySelector('input[type=password]')).toBeNull();
  });
});
