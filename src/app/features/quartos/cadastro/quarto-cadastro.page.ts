import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

import { descreverErroHttp } from '../../../core/http/api-error';
import { QuartoService } from '../quarto.service';
import { CadastroDialogShellComponent } from '../../../shared/ui/cadastro-dialog-shell/cadastro-dialog-shell.component';
import { CadastroAcoesComponent } from '../../../shared/ui/cadastro-acoes/cadastro-acoes.component';

@Component({
  selector: 'app-quarto-cadastro-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    CadastroDialogShellComponent,
    CadastroAcoesComponent
  ],
  templateUrl: './quarto-cadastro.page.html'
})
export class QuartoCadastroPage {
  private readonly fb = inject(FormBuilder);
  private readonly quartoService = inject(QuartoService);
  private readonly route = inject(ActivatedRoute);
  protected readonly dialogRef = inject(MatDialogRef);

  protected readonly quartoId = this.route.snapshot.paramMap.get('id')
    ? Number(this.route.snapshot.paramMap.get('id'))
    : null;
  protected readonly modoEdicao = this.quartoId !== null;

  protected readonly carregando = signal(this.modoEdicao);
  protected readonly salvando = signal(false);
  protected readonly inativando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly ativo = signal(true);

  protected readonly form = this.fb.nonNullable.group({
    numero: ['', [Validators.required]],
    leito: [1, [Validators.required, Validators.min(1)]],
    descricao: ['']
  });

  constructor() {
    if (this.quartoId !== null) {
      this.quartoService.buscar(this.quartoId).subscribe({
        next: (quarto) => {
          this.form.patchValue({
            numero: quarto.numero,
            leito: quarto.leito,
            descricao: quarto.descricao ?? ''
          });
          this.ativo.set(quarto.ativo);
          this.carregando.set(false);
        },
        error: () => {
          this.erro.set('Não foi possível carregar os dados do quarto.');
          this.carregando.set(false);
        }
      });
    }
  }

  protected salvar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const valores = this.form.getRawValue();
    const dados = {
      numero: valores.numero,
      leito: valores.leito,
      descricao: valores.descricao || null
    };

    this.salvando.set(true);
    this.erro.set(null);

    const operacao =
      this.quartoId !== null
        ? this.quartoService.atualizar(this.quartoId, dados)
        : this.quartoService.criar(dados);

    operacao.subscribe({
      next: () => {
        this.dialogRef.close();
      },
      error: (error) => {
        this.salvando.set(false);
        this.erro.set(descreverErroHttp(error.error));
      }
    });
  }

  protected inativar(): void {
    if (this.quartoId === null || !confirm('Inativar este quarto? Ele deixará de aparecer nas seleções de estadia.')) {
      return;
    }

    this.inativando.set(true);
    this.erro.set(null);

    this.quartoService.inativar(this.quartoId).subscribe({
      next: () => {
        this.dialogRef.close();
      },
      error: (error) => {
        this.inativando.set(false);
        this.erro.set(descreverErroHttp(error.error));
      }
    });
  }
}
