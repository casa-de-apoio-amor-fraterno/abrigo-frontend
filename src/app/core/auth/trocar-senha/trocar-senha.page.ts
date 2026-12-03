import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { descreverErroHttp } from '../../http/api-error';
import { AuthService } from '../auth.service';
import { senhaForte } from '../senha-forte';

@Component({
  selector: 'app-trocar-senha-page',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatProgressSpinnerModule],
  templateUrl: './trocar-senha.page.html',
  styleUrl: './trocar-senha.page.scss'
})
export class TrocarSenhaPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly sessao = this.auth.sessao;
  protected readonly obrigatoria = this.auth.precisaTrocarSenha();
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group(
    {
      senhaAtual: ['', [Validators.required]],
      novaSenha: ['', [Validators.required, senhaForte]],
      confirmacao: ['', [Validators.required]]
    },
    {
      validators: (grupo: AbstractControl): ValidationErrors | null =>
        grupo.get('novaSenha')?.value === grupo.get('confirmacao')?.value ? null : { diferentes: true }
    }
  );

  protected salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { senhaAtual, novaSenha } = this.form.getRawValue();
    this.salvando.set(true);
    this.erro.set(null);

    this.auth.alterarSenha(senhaAtual, novaSenha).subscribe({
      next: () => {
        void this.router.navigateByUrl('/');
      },
      error: (error) => {
        this.salvando.set(false);
        this.erro.set(descreverErroHttp(error.error));
      }
    });
  }

  protected sair(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
