import { Pipe, PipeTransform, inject } from '@angular/core';
import { Router } from '@angular/router';

/** A tela que está aberta, sem o popup: `/inicio/contribuintes/5` → `inicio`. */
export function telaDeFundo(router: Router): string {
  return router.url.split(/[/?#]/)[1];
}

/** O caminho do popup por cima da tela aberta, em vez da listagem dele. */
export function porCima(router: Router, rota: [string, ...unknown[]]): unknown[] {
  const [modulo, ...resto] = rota;
  const fundo = '/' + telaDeFundo(router);
  return fundo === modulo ? rota : [fundo, modulo.slice(1), ...resto];
}

/**
 * Para link que abre popup de outro módulo sem trocar a tela de fundo:
 * `[routerLink]="['/estadias', id] | porCima"`. A tela de fundo precisa ter as
 * rotas desse popup como filhas (ver `app.routes.ts`).
 */
@Pipe({ name: 'porCima' })
export class PorCimaPipe implements PipeTransform {
  private readonly router = inject(Router);

  transform(rota: [string, ...unknown[]]): unknown[] {
    return porCima(this.router, rota);
  }
}
