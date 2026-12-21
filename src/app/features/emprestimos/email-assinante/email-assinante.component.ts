import { Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

/** E-mail de quem assina, pedido junto da assinatura (no balcão e por link). */
@Component({
  selector: 'app-email-assinante',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule],
  template: `
    <mat-form-field appearance="outline" class="email-assinante">
      <mat-label>E-mail de quem assina (opcional)</mat-label>
      <input
        matInput
        type="email"
        autocomplete="off"
        maxlength="254"
        placeholder="nome@exemplo.org"
        [formControl]="controle()"
      />
      @if (envioLigado()) {
        <mat-hint>A cópia assinada vai para este endereço.</mat-hint>
      } @else if (avisarDesligado()) {
        <mat-hint>O envio de e-mails está desligado: a cópia não será enviada.</mat-hint>
      }
      <mat-error>Informe um e-mail válido, como nome&#64;exemplo.org.</mat-error>
    </mat-form-field>
  `,
  styles: `
    .email-assinante {
      width: 100%;
      margin: 8px 0 16px;
    }
  `,
})
export class EmailAssinanteComponent {
  readonly controle = input.required<FormControl<string>>();
  readonly envioLigado = input(false);
  /** Só faz sentido para a equipe; na página pública a pessoa não tem o que fazer. */
  readonly avisarDesligado = input(false);
}
