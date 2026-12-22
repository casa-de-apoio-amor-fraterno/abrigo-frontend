import { DOCUMENT } from '@angular/common';
import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatDialog } from '@angular/material/dialog';
import { NavigationEnd, NavigationStart, Router, RouterOutlet } from '@angular/router';

import { AuthService } from '../../auth/auth.service';
import { ThemeService } from '../../theme/theme.service';

/**
 * Tela de fundo vazia e transparente: em `/popup/...` o CAAF mostra só o popup,
 * por cima da tela inicial dele. O CAAF é avisado quando o popup abre, quando
 * fecha e quando um link leva a uma tela inteira.
 */
@Component({
  selector: 'app-popup-page',
  imports: [RouterOutlet],
  template: '<router-outlet />'
})
export class PopupPage {
  constructor() {
    inject(ThemeService); // aplica o tema que veio do CAAF
    const documento = inject(DOCUMENT);
    const janela = documento.defaultView!;
    const router = inject(Router);
    const caaf = inject(AuthService).urlCaaf();

    // Endereço aberto direto no navegador: a tela normal do setor.
    if (janela.parent === janela || !caaf) {
      void router.navigateByUrl(router.url.replace(/^\/popup/, '') || '/');
      return;
    }

    documento.documentElement.classList.add('em-popup');
    const avisar = (tipo: string, caminho?: string) =>
      janela.parent.postMessage({ tipo, caminho }, new URL(caaf).origin);
    inject(MatDialog)
      .afterOpened.pipe(takeUntilDestroyed())
      .subscribe(() => avisar('aberto'));
    router.events.pipe(takeUntilDestroyed()).subscribe((evento) => {
      if (evento instanceof NavigationStart && !/^\/popup(?![^/?#])/.test(evento.url)) {
        avisar('ir', evento.url);
      } else if (evento instanceof NavigationEnd && /^\/popup\/?(?=[?#]|$)/.test(evento.url)) {
        avisar('fechado');
      }
    });
  }
}
