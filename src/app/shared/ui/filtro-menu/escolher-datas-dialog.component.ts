import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

/** Datas no formato aaaa-mm-dd. */
export interface Datas {
  de: string;
  ate: string;
}

export interface DadosDatas extends Datas {
  titulo?: string;
  /** Aceita só a primeira ou só a última data. */
  umaBasta?: boolean;
}

@Component({
  selector: 'app-escolher-datas-dialog',
  imports: [MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule],
  template: `
    <h2 mat-dialog-title>{{ datas.titulo ?? 'Escolher datas' }}</h2>
    <form (submit)="aplicar($event, de.value, ate.value)">
      <mat-dialog-content>
        <div class="datas">
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>De</mat-label>
            <input #de matInput type="date" [value]="datas.de" />
          </mat-form-field>
          <mat-form-field appearance="outline" subscriptSizing="dynamic">
            <mat-label>Até</mat-label>
            <input #ate matInput type="date" [value]="datas.ate" />
          </mat-form-field>
        </div>
        @if (erro()) {
          <p class="erro" role="alert">{{ erro() }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button mat-button type="button" mat-dialog-close>Cancelar</button>
        <button mat-flat-button type="submit">Aplicar</button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    .datas {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 160px), 1fr));
      gap: 16px;
    }
    .erro {
      margin: 16px 0 0;
      color: var(--abrigo-erro);
    }
  `,
})
export class EscolherDatasDialogComponent {
  private readonly ref = inject<MatDialogRef<EscolherDatasDialogComponent, Datas>>(MatDialogRef);
  protected readonly datas = inject<DadosDatas>(MAT_DIALOG_DATA);
  protected readonly erro = signal<string | null>(null);

  protected aplicar(evento: Event, de: string, ate: string): void {
    evento.preventDefault();
    if (this.datas.umaBasta ? !de && !ate : !de || !ate) {
      this.erro.set(
        this.datas.umaBasta ? 'Informe pelo menos uma data.' : 'Informe as duas datas.',
      );
    } else if (de && ate && de > ate) this.erro.set('A data inicial precisa vir antes da final.');
    else this.ref.close({ de, ate });
  }
}
