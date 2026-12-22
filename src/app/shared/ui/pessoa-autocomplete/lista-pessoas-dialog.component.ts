import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { EMPTY, Subject, catchError, debounceTime, switchMap } from 'rxjs';

import { PessoaResumo } from '../../../features/pessoas/pessoa.model';
import { PessoaService } from '../../../features/pessoas/pessoa.service';
import { mascararCpf } from '../../util/cpf';
import { CadastroDialogShellComponent } from '../cadastro-dialog-shell/cadastro-dialog-shell.component';

const POR_PAGINA = 20;

/** Para quem não lembra o nome: a lista toda, com busca. Fecha com quem foi escolhido. */
@Component({
  selector: 'app-lista-pessoas-dialog',
  imports: [
    CadastroDialogShellComponent,
    DatePipe,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ReactiveFormsModule,
  ],
  template: `
    <app-cadastro-dialog-shell titulo="Escolher pessoa" [carregando]="itens() === null && !erro()">
      <mat-form-field appearance="outline" subscriptSizing="dynamic">
        <mat-label>Nome, CPF ou telefone</mat-label>
        <mat-icon matPrefix>search</mat-icon>
        <input matInput type="search" autocomplete="off" maxlength="150" [formControl]="busca" />
      </mat-form-field>
      @if (erro()) {
        <p class="erro" role="alert">Não foi possível buscar agora. Tente de novo.</p>
      } @else if (itens(); as lista) {
        <ul>
          @for (p of lista; track p.id) {
            <li>
              <button type="button" (click)="dialogRef.close({ id: p.id, nome: p.nome })">
                <div>
                  <strong>{{ p.nome }}</strong>
                  <p>{{ descricao(p) }}</p>
                </div>
                @if (p.data_nascimento) {
                  <p>Nascimento {{ p.data_nascimento | date: 'dd/MM/yyyy' }}</p>
                }
              </button>
            </li>
          } @empty {
            <li><p>Ninguém encontrado. Tente só uma parte do nome.</p></li>
          }
        </ul>
        @if (total() > tamanho) {
          <nav aria-label="Páginas">
            <span role="status">
              {{ (pagina() - 1) * tamanho + 1 }} a {{ (pagina() - 1) * tamanho + lista.length }} de
              {{ total() }}
            </span>
            <button
              mat-icon-button
              type="button"
              aria-label="Página anterior"
              [disabled]="pagina() === 1"
              (click)="irPara(pagina() - 1)"
            >
              <mat-icon>chevron_left</mat-icon>
            </button>
            <button
              mat-icon-button
              type="button"
              aria-label="Próxima página"
              [disabled]="pagina() * tamanho >= total()"
              (click)="irPara(pagina() + 1)"
            >
              <mat-icon>chevron_right</mat-icon>
            </button>
          </nav>
        }
      }
      <button acoes mat-button type="button" mat-dialog-close>Fechar</button>
    </app-cadastro-dialog-shell>
  `,
  styles: `
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li button {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 16px;
      width: 100%;
      padding: 12px 8px;
      border: 0;
      border-bottom: 1px solid var(--abrigo-border);
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      overflow-wrap: anywhere;
      cursor: pointer;
    }
    li button:hover {
      background: var(--abrigo-surface-alt);
    }
    li button:focus-visible {
      outline: 2px solid var(--abrigo-primary-dark);
      outline-offset: -2px;
    }
    li div {
      flex: 1;
      min-width: 0;
    }
    li strong {
      font-weight: 500;
    }
    li p {
      margin: 0;
      font-size: 12px;
      color: var(--abrigo-texto-secundario);
    }
    nav {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      color: var(--abrigo-texto-secundario);
    }
    .erro {
      margin: 0;
      color: var(--mat-sys-error);
    }
  `,
})
export class ListaPessoasDialogComponent {
  private readonly service = inject(PessoaService);
  private readonly pedidos = new Subject<number>();
  protected readonly dialogRef =
    inject<MatDialogRef<unknown, { id: number; nome: string }>>(MatDialogRef);

  protected readonly tamanho = POR_PAGINA;
  protected readonly busca = new FormControl(inject<{ busca: string }>(MAT_DIALOG_DATA).busca, {
    nonNullable: true,
  });
  protected readonly itens = signal<PessoaResumo[] | null>(null);
  protected readonly total = signal(0);
  protected readonly pagina = signal(1);
  protected readonly erro = signal(false);

  constructor() {
    this.pedidos
      .pipe(
        switchMap((pagina) =>
          this.service
            .listar({
              busca: this.busca.value.trim(),
              skip: (pagina - 1) * POR_PAGINA,
              take: POR_PAGINA,
            })
            .pipe(
              catchError(() => {
                this.erro.set(true);
                return EMPTY;
              }),
            ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ items, total }) => {
        this.erro.set(false);
        this.itens.set(items);
        this.total.set(total);
      });
    this.busca.valueChanges
      .pipe(debounceTime(300), takeUntilDestroyed())
      .subscribe(() => this.irPara(1));
    this.irPara(1);
  }

  protected irPara(pagina: number): void {
    this.pagina.set(pagina);
    this.pedidos.next(pagina);
  }

  protected descricao(p: PessoaResumo): string {
    return [p.cpf && `CPF ${mascararCpf(p.cpf)}`, p.telefone_principal].filter(Boolean).join(' · ');
  }
}
