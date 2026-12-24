import { Component, input, output } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { Subject, debounceTime } from 'rxjs';

/**
 * Filtros de uma lista em uma linha só: a busca (atributo `busca`) e, ao lado, os botões.
 * No celular, a busca ocupa a primeira linha e os botões rolam de lado.
 */
@Component({
  selector: 'app-barra-filtros',
  template: `
    <div class="busca"><ng-content select="[busca]" /></div>
    <div class="filtros" role="group" aria-label="Filtros"><ng-content /></div>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      gap: 8px;
      width: 100%;
    }
    .busca {
      flex: 1 1 260px;
      max-width: 420px;
    }
    .filtros {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      min-width: 0;
    }
    @media (max-width: 680px) {
      .busca {
        flex: 1 0 100%;
        max-width: none;
      }
      .filtros {
        flex: 0 1 auto;
        flex-wrap: nowrap;
        max-width: calc(100% + 8px);
        /* Espaço para o contorno do foco não ser cortado. */
        margin: -4px;
        padding: 4px;
        overflow-x: auto;
        scrollbar-width: none;
      }
    }
  `,
})
export class BarraFiltrosComponent {}

/** Campo de busca da barra: procura sozinho quando a pessoa para de digitar, ou no Enter. */
@Component({
  selector: 'app-campo-busca',
  imports: [MatIconModule],
  template: `
    <mat-icon>search</mat-icon>
    <input
      #campo
      type="search"
      autocomplete="off"
      maxlength="150"
      [attr.aria-label]="ajuda()"
      [placeholder]="ajuda()"
      [value]="valor()"
      (input)="digitado.next(campo.value)"
      (keydown.enter)="procurar(campo.value)"
    />
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    mat-icon {
      position: absolute;
      top: 10px;
      left: 12px;
      width: 20px;
      height: 20px;
      color: var(--abrigo-texto-secundario);
      font-size: 20px;
      pointer-events: none;
    }
    input {
      box-sizing: border-box;
      width: 100%;
      height: 40px;
      padding: 0 12px 0 40px;
      border: 1px solid var(--campo-borda);
      border-radius: 8px;
      background: var(--campo-fundo);
      color: var(--abrigo-ink);
      font:
        400 14px Roboto,
        sans-serif;
      text-overflow: ellipsis;
    }
    input::placeholder {
      color: var(--campo-suave);
      opacity: 1;
    }
    input:hover {
      border-color: var(--campo-borda-hover);
    }
    input:focus-visible {
      border-color: var(--campo-foco);
      outline: 1px solid var(--campo-foco);
    }
  `,
})
export class CampoBuscaComponent {
  /** Diz por onde dá para procurar, como "Nome, CPF ou telefone". */
  readonly ajuda = input.required<string>();
  readonly valor = input('');
  readonly buscar = output<string>();

  protected readonly digitado = new Subject<string>();
  private ultimo = '';

  constructor() {
    toObservable(this.valor)
      .pipe(takeUntilDestroyed())
      .subscribe((valor) => (this.ultimo = valor));
    this.digitado
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe((texto) => this.procurar(texto));
  }

  protected procurar(texto: string): void {
    // Depois do Enter, a espera da digitação termina com o mesmo texto.
    if (texto === this.ultimo) return;
    this.ultimo = texto;
    this.buscar.emit(texto);
  }
}
