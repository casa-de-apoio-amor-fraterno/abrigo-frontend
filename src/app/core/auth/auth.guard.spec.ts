import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, UrlTree, provideRouter } from '@angular/router';
import { Observable, firstValueFrom } from 'rxjs';

import { authInterceptor } from '../http/auth.interceptor';
import { authGuard } from './auth.guard';
import { AuthService } from './auth.service';

describe('authGuard', () => {
  let api: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    api = TestBed.inject(HttpTestingController);
  });

  async function avaliar(responder: () => void): Promise<string | boolean> {
    const saida = TestBed.runInInjectionContext(() =>
      authGuard({} as never, {} as never),
    ) as Observable<boolean | UrlTree>;
    const promessa = firstValueFrom(saida);
    api.expectOne('/api/config').flush({ url_caaf: 'http://caaf' });
    responder();
    const valor = await promessa;
    return valor instanceof UrlTree ? TestBed.inject(Router).serializeUrl(valor) : valor;
  }

  const renovar = () => api.expectOne('http://caaf/api/auth/renovar');
  const semSessao = () => renovar().flush(null, { status: 401, statusText: '' });
  const entrarNoAbrigo = () => {
    const req = renovar();
    expect(req.request.withCredentials).toBe(true);
    req.flush({ token: 't', nome: 'Ana', setores: [{ chave: 'abrigo', perfil: 'geral' }] });
    return api.expectOne('/api/auth/eu');
  };

  it('libera quem tem perfil no Abrigo, com o id local e sem gravar o token', async () => {
    localStorage.setItem('abrigo.token', 'token-antigo');

    const liberado = await avaliar(() => {
      const eu = entrarNoAbrigo();
      expect(eu.request.headers.get('Authorization')).toBe('Bearer t');
      eu.flush({ id: 42, nome: 'Ana', perfil: 'geral' });
    });

    expect(liberado).toBe(true);
    const auth = TestBed.inject(AuthService);
    expect(auth.sessao()).toEqual({ token: 't', nome: 'Ana', perfil: 'geral', usuario_id: 42 });
    expect(auth.temPerfil('assistente_social')).toBe(false);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it('avisa quem só tem acesso a outro setor', async () => {
    const setores = [{ chave: 'central', perfil: 'equipe' }];
    expect(await avaliar(() => renovar().flush({ token: 't', nome: 'Ana', setores }))).toBe(
      '/aviso/sem-acesso',
    );
  });

  it('sem sessão, vai ao login do CAAF', async () => {
    const ir = vi.spyOn(TestBed.inject(AuthService), 'irParaLogin').mockReturnValue(true);
    expect(await avaliar(semSessao)).toBe(false);
    expect(ir).toHaveBeenCalled();
  });

  it('não fica indo e voltando se acabou de vir do login', async () => {
    sessionStorage.setItem('abrigo.idaAoLogin', String(Date.now()));
    expect(await avaliar(semSessao)).toBe('/aviso/sessao');
  });

  it('para também quando o CAAF aceita a sessão, mas o Abrigo recusa o token', async () => {
    sessionStorage.setItem('abrigo.idaAoLogin', String(Date.now()));
    expect(await avaliar(() => entrarNoAbrigo().flush(null, { status: 401, statusText: '' }))).toBe(
      '/aviso/sessao',
    );
  });

  it('avisa quando o CAAF está fora do ar', async () => {
    expect(await avaliar(() => renovar().error(new ProgressEvent('error')))).toBe(
      '/aviso/indisponivel',
    );
  });
});
