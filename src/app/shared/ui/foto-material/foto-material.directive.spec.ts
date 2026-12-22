import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { MaterialCadastroPage } from '../../../features/materiais/cadastro/material-cadastro.page';
import { MaterialConsultaPage } from '../../../features/materiais/consulta/material-consulta.page';
import { MaterialDetalheDialogComponent } from '../../../features/materiais/detalhe-dialog/material-detalhe-dialog.component';
import { ListaRefreshService } from '../cadastro-dialog-host/lista-refresh.service';
import { UploadFotoComponent } from '../upload-foto/upload-foto.component';

const MATERIAL = {
  id: 1,
  descricao: 'Andador inventado',
  numero_patrimonio: null,
  situacao: 'Disponível',
  disponivel_emprestimo: true,
  tem_foto: true,
  pessoas_ajudadas: 0,
  total_emprestimos: 0,
  id_local: 1,
  observacao: null,
  motivo_baixa: null,
  ativo: true,
};

describe('foto de material', () => {
  let liberar: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    let n = 0;
    // O jsdom não implementa object URLs.
    URL.createObjectURL ??= () => '';
    URL.revokeObjectURL ??= () => undefined;
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:foto-${++n}`);
    liberar = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  });

  afterEach(() => vi.restoreAllMocks());

  function preparar(providers: unknown[] = []): HttpTestingController {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        ...(providers as []),
      ],
    });
    return TestBed.inject(HttpTestingController);
  }

  it('na lista, baixa só a miniatura de quem tem foto e renova ao recarregar', () => {
    const api = preparar();
    const tela = TestBed.createComponent(MaterialConsultaPage);
    const responderLista = () => {
      api
        .expectOne((r) => r.url === '/api/materiais')
        .flush({ items: [{ ...MATERIAL }, { ...MATERIAL, id: 2, tem_foto: false }], total: 2 });
      tela.detectChanges();
    };
    const src = () => tela.nativeElement.querySelector('img.consulta__thumb').getAttribute('src');
    const responderFoto = () => {
      // expectOne também garante que o material 2, sem foto, não foi pedido.
      const foto = api.expectOne((r) => r.url.includes('/foto'));
      expect(foto.request.url).toBe('/api/materiais/1/foto/thumb');
      foto.flush(new Blob(['x']));
      tela.detectChanges();
    };

    responderLista();
    responderFoto();
    expect(src()).toBe('blob:foto-1');

    // Fechar o popup de edição recarrega a lista: a foto pode ser outra.
    TestBed.inject(ListaRefreshService).notificar('/materiais');
    responderLista();
    expect(liberar).toHaveBeenCalledWith('blob:foto-1');
    responderFoto();
    expect(src()).toBe('blob:foto-2');

    tela.destroy();
    expect(liberar).toHaveBeenCalledWith('blob:foto-2');
  });

  it('mostra a foto no detalhe', () => {
    const api = preparar([
      { provide: MatDialogRef, useValue: { close: () => undefined } },
      { provide: MAT_DIALOG_DATA, useValue: { materialId: 1, linkEditar: ['/materiais'] } },
    ]);
    const tela = TestBed.createComponent(MaterialDetalheDialogComponent);
    api.expectOne('/api/materiais/1').flush(MATERIAL);
    tela.detectChanges();
    api.expectOne('/api/materiais/1/foto').flush(new Blob(['x']));
    tela.detectChanges();

    const img = tela.nativeElement.querySelector('.material-detalhe__foto');
    expect(img.getAttribute('src')).toBe('blob:foto-1');
    tela.destroy();
    expect(liberar).toHaveBeenCalledWith('blob:foto-1');
  });

  it('no cadastro, troca a foto e libera a anterior', () => {
    const api = preparar([
      { provide: MatDialogRef, useValue: { close: () => undefined } },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } },
      },
    ]);
    const tela = TestBed.createComponent(MaterialCadastroPage);
    api.expectOne('/api/materiais/1').flush(MATERIAL);
    api.expectOne('/api/materiais/1/foto').flush(new Blob(['x']));
    tela.detectChanges();
    const src = () =>
      tela.nativeElement.querySelector('.upload-foto__imagem')?.getAttribute('src') ?? null;
    expect(src()).toBe('blob:foto-1');

    const upload = tela.debugElement.query(By.directive(UploadFotoComponent));
    (upload.componentInstance as UploadFotoComponent).capturada.emit(new Blob(['y']));
    api.expectOne({ method: 'PUT', url: '/api/materiais/1/foto' }).flush(MATERIAL);
    api.expectOne({ method: 'GET', url: '/api/materiais/1/foto' }).flush(new Blob(['y']));
    tela.detectChanges();
    expect(liberar).toHaveBeenCalledWith('blob:foto-1');
    expect(src()).toBe('blob:foto-2');

    tela.destroy();
    expect(liberar).toHaveBeenCalledWith('blob:foto-2');
  });
});
