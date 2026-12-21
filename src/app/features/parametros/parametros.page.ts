import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormArray, FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { descreverErroHttp } from '../../core/http/api-error';
import { VALIDADOR_EMAIL } from '../../shared/util/email';
import { Parametros, ParametrosService } from './parametros.service';

const MAXIMO_EMAILS = 10;

@Component({
  selector: 'app-parametros-page',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './parametros.page.html',
  styleUrl: './parametros.page.scss',
})
export class ParametrosPage {
  private readonly servico = inject(ParametrosService);

  protected readonly maximo = MAXIMO_EMAILS;
  protected readonly parametros = signal<Parametros | null>(null);
  protected readonly erroCarregar = signal<string | null>(null);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly salvo = signal(false);
  protected readonly emails = new FormArray<FormControl<string>>([]);

  constructor() {
    this.servico.buscar().subscribe({
      next: (parametros) => this.mostrar(parametros),
      error: (error) => this.erroCarregar.set(descreverErroHttp(error.error)),
    });
  }

  protected adicionar(email = ''): void {
    this.salvo.set(false);
    this.emails.push(
      new FormControl(email, {
        nonNullable: true,
        validators: [VALIDADOR_EMAIL],
      }),
    );
  }

  protected remover(indice: number): void {
    this.salvo.set(false);
    this.emails.removeAt(indice);
    if (this.emails.length === 0) {
      this.adicionar();
    }
  }

  protected salvar(): void {
    this.salvo.set(false);
    if (this.emails.invalid) {
      this.emails.markAllAsTouched();
      return;
    }
    this.salvando.set(true);
    this.erro.set(null);
    const preenchidos = this.emails
      .getRawValue()
      .map((e) => e.trim())
      .filter(Boolean);
    this.servico.salvar(preenchidos).subscribe({
      next: (parametros) => {
        this.salvando.set(false);
        this.mostrar(parametros);
        this.salvo.set(true);
      },
      error: (error) => {
        this.salvando.set(false);
        this.erro.set(descreverErroHttp(error.error));
      },
    });
  }

  private mostrar(parametros: Parametros): void {
    this.emails.clear();
    (parametros.emailsDiretoria.length ? parametros.emailsDiretoria : ['']).forEach((e) =>
      this.adicionar(e),
    );
    this.parametros.set(parametros);
  }
}
