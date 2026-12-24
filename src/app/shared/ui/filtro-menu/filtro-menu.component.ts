import { Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';

export interface ItemFiltro {
  nome: string;
  /** Sem ele, o item é uma ação, e não uma escolha. */
  marcado?: boolean;
  icone?: string;
  usar: () => void;
}

export interface GrupoFiltro {
  titulo?: string;
  itens: ItemFiltro[];
}

/**
 * Botão da barra de filtros: mostra o que está escolhido e abre a lista de opções.
 * No celular, a lista sobe da parte de baixo da tela (`estilos/_filtros.scss`).
 */
@Component({
  selector: 'app-filtro-menu',
  imports: [MatIconModule, MatMenuModule],
  template: `
    <button
      type="button"
      class="abrir"
      [matMenuTriggerFor]="menu"
      [disabled]="desativado()"
      [attr.aria-label]="descricao()"
    >
      @if (icone(); as i) {
        <mat-icon>{{ i }}</mat-icon>
      }
      <span class="texto">{{ limpavel() ? descricao() : (valor() ?? rotulo()) }}</span>
      @if (!discreto() && !limpavel()) {
        <mat-icon>expand_more</mat-icon>
      }
    </button>
    @if (limpavel()) {
      <button
        type="button"
        class="limpar"
        [attr.aria-label]="'Limpar ' + rotulo().toLowerCase()"
        (click)="limpar.emit()"
      >
        <mat-icon>close</mat-icon>
      </button>
    }
    <mat-menu #menu="matMenu" class="menu-filtro" backdropClass="menu-filtro-fundo">
      @for (g of grupos(); track $index) {
        <div class="menu-filtro__grupo" role="group" [attr.aria-label]="g.titulo">
          @if (g.titulo) {
            <!-- Clicar no nome do grupo não fecha a lista. -->
            <div class="menu-filtro__titulo" aria-hidden="true" (click)="$event.stopPropagation()">
              {{ g.titulo }}
            </div>
          }
          @for (item of g.itens; track $index) {
            <button
              mat-menu-item
              type="button"
              [role]="item.marcado === undefined ? 'menuitem' : 'menuitemradio'"
              [attr.aria-checked]="item.marcado"
              (click)="item.usar()"
            >
              @if (item.icone) {
                <mat-icon>{{ item.icone }}</mat-icon>
              }
              <span class="menu-filtro__item">
                {{ item.nome }}
                @if (item.marcado) {
                  <mat-icon class="menu-filtro__marca">check</mat-icon>
                }
              </span>
            </button>
          }
        </div>
      }
    </mat-menu>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      max-width: 100%;
      border: 1px solid var(--campo-borda);
      border-radius: 8px;
      background: var(--abrigo-surface);
    }
    :host(:hover) {
      border-color: var(--campo-borda-hover);
    }
    :host(.em-uso) {
      border-color: var(--abrigo-link);
      background: var(--abrigo-pill-ativo-bg);
    }
    :host(.discreto),
    :host(.discreto:hover) {
      border-color: transparent;
      background: none;
    }
    /* Pelas classes: os itens da lista também são botões deste componente. */
    .abrir,
    .limpar {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      height: 38px;
      padding: 0 12px;
      border: 0;
      border-radius: 7px;
      background: none;
      color: var(--abrigo-ink);
      font:
        500 14px Roboto,
        sans-serif;
      cursor: pointer;
    }
    .abrir:focus-visible,
    .limpar:focus-visible {
      outline: 2px solid var(--abrigo-link);
      outline-offset: 1px;
    }
    .abrir:disabled {
      color: var(--abrigo-texto-secundario);
      cursor: default;
      opacity: 0.6;
    }
    :host(.discreto) .abrir:hover:not(:disabled) {
      color: var(--abrigo-link);
    }
    .limpar {
      padding: 0 8px 0 0;
    }
    .texto {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    @media (max-width: 680px) {
      /* Os botões dividem a largura da linha, com a seta na ponta. */
      :host(:not(.discreto)) {
        flex: 1 1 auto;
      }
      :host(:not(.discreto)) .abrir {
        flex: 1;
      }
      :host(:not(.discreto)) .texto {
        flex: 1;
        text-align: left;
      }
      /* No discreto fica só o ícone; o nome continua para o leitor de tela. */
      :host(.discreto) .texto {
        display: none;
      }
    }
    .abrir mat-icon,
    .limpar mat-icon {
      flex: none;
      width: 18px;
      height: 18px;
      color: var(--abrigo-texto-secundario);
      font-size: 18px;
    }
  `,
  host: { '[class.em-uso]': 'limpavel()', '[class.discreto]': 'discreto()' },
})
export class FiltroMenuComponent {
  readonly rotulo = input.required<string>();
  /** O que está escolhido; sem ele, o botão mostra o rótulo. */
  readonly valor = input<string | null>(null);
  readonly grupos = input.required<GrupoFiltro[]>();
  readonly icone = input<string>();
  /** Filtro opcional em uso: fica destacado e ganha o botão de limpar. */
  readonly limpavel = input(false);
  /** Sem borda, para o que não é filtro. */
  readonly discreto = input(false);
  readonly desativado = input(false);
  readonly limpar = output();

  protected readonly descricao = computed(() =>
    this.valor() ? `${this.rotulo()}: ${this.valor()}` : this.rotulo(),
  );
}
