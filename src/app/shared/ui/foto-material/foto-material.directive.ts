import { Directive, effect, inject, input, signal } from '@angular/core';

import { MaterialService } from '../../../features/materiais/material.service';

/** Foto de um material num `<img>`. A rota exige login e o `<img>` não envia o
 * token, então a imagem vem pelo `HttpClient` e vira object URL. Use só em
 * material com foto: cada `<img>` faz uma chamada. */
@Directive({
  selector: 'img[appFotoMaterial]',
  host: { '[attr.src]': 'url()' },
})
export class FotoMaterialDirective {
  readonly idMaterial = input.required<number>({ alias: 'appFotoMaterial' });
  readonly miniatura = input(false);
  /** Baixa de novo quando muda. Na lista é o próprio item: a foto pode ter sido
   * trocada no popup de edição, e o id continua o mesmo. */
  readonly versao = input<unknown>();

  protected readonly url = signal<string | null>(null);

  constructor() {
    const materialService = inject(MaterialService);

    effect((aoLimpar) => {
      this.versao();
      let url: string | null = null;
      const busca = materialService.buscarFoto(this.idMaterial(), this.miniatura()).subscribe({
        next: (blob) => {
          url = URL.createObjectURL(blob);
          this.url.set(url);
        },
        error: () => this.url.set(null),
      });
      aoLimpar(() => {
        busca.unsubscribe();
        if (url) {
          URL.revokeObjectURL(url);
        }
      });
    });
  }
}
