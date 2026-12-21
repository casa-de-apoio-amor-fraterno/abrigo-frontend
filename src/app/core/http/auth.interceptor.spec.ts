import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AuthService } from '../auth/auth.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let api: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    api = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.urlCaaf.set('http://caaf');
    auth.sessao.set({ token: 'velho', nome: 'Ana', perfil: 'geral', usuario_id: 42 });
  });

  const renovar = () => api.expectOne('http://caaf/api/auth/renovar');

  it('com o token vencido, renova e repete a chamada', () => {
    const resposta = vi.fn();
    TestBed.inject(HttpClient).get('/api/quartos').subscribe(resposta);

    api.expectOne('/api/quartos').flush(null, { status: 401, statusText: '' });
    renovar().flush({
      token: 'novo',
      nome: 'Ana',
      setores: [{ chave: 'abrigo', perfil: 'geral' }],
    });
    api.expectOne('/api/auth/eu').flush({ id: 42, nome: 'Ana', perfil: 'geral' });

    const repetida = api.expectOne('/api/quartos');
    expect(repetida.request.headers.get('Authorization')).toBe('Bearer novo');
    repetida.flush([]);
    expect(resposta).toHaveBeenCalledWith([]);
  });

  it('sem sessão no CAAF, vai ao login', () => {
    const ir = vi.spyOn(auth, 'irParaLogin').mockReturnValue(true);
    const falha = vi.fn();
    TestBed.inject(HttpClient).get('/api/quartos').subscribe({ error: falha });

    api.expectOne('/api/quartos').flush(null, { status: 401, statusText: '' });
    renovar().flush(null, { status: 401, statusText: '' });

    expect(ir).toHaveBeenCalled();
    expect(falha).toHaveBeenCalled();
  });

  it('com o CAAF fora do ar, mostra o erro sem tirar a pessoa da tela', () => {
    const ir = vi.spyOn(auth, 'irParaLogin');
    const falha = vi.fn();
    TestBed.inject(HttpClient).get('/api/quartos').subscribe({ error: falha });

    api.expectOne('/api/quartos').flush(null, { status: 401, statusText: '' });
    renovar().error(new ProgressEvent('error'));

    expect(ir).not.toHaveBeenCalled();
    expect(falha).toHaveBeenCalled();
  });
});
