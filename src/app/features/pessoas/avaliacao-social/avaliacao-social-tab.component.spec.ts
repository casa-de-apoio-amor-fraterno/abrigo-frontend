import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AvaliacaoSocialTabComponent } from './avaliacao-social-tab.component';

describe('AvaliacaoSocialTabComponent', () => {
  it('carrega uma vez só as avaliações da pessoa aberta', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(AvaliacaoSocialTabComponent);
    fixture.componentRef.setInput('pessoaId', 7);
    fixture.detectChanges();

    const api = TestBed.inject(HttpTestingController);
    api
      .expectOne('/api/pessoas/7/avaliacoes-sociais')
      .flush([{ id: 1, id_pessoa: 7, diagnostico: 'Diagnóstico de teste', data_movimento: null }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Diagnóstico de teste');
    api.verify();
  });
});
