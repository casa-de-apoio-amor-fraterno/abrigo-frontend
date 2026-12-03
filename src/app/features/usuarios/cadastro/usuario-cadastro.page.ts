import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';

import { senhaForte } from '../../../core/auth/senha-forte';
import { descreverErroHttp } from '../../../core/http/api-error';
import { CadastroAcoesComponent } from '../../../shared/ui/cadastro-acoes/cadastro-acoes.component';
import { CadastroDialogShellComponent } from '../../../shared/ui/cadastro-dialog-shell/cadastro-dialog-shell.component';
import { PERFIS_USUARIO } from '../usuario.model';
import { UsuarioService } from '../usuario.service';

@Component({
  selector: 'app-usuario-cadastro-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSlideToggleModule,
    CadastroDialogShellComponent,
    CadastroAcoesComponent
  ],
  templateUrl: './usuario-cadastro.page.html'
})
export class UsuarioCadastroPage {
  private readonly fb = inject(FormBuilder);
  private readonly usuarioService = inject(UsuarioService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly perfis = PERFIS_USUARIO;
  protected readonly usuarioId = this.route.snapshot.paramMap.get('id')
    ? Number(this.route.snapshot.paramMap.get('id'))
    : null;
  protected readonly modoEdicao = this.usuarioId !== null;

  protected readonly carregando = signal(this.modoEdicao);
  protected readonly salvando = signal(false);
  protected readonly redefinindo = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly sucesso = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    login: ['', [Validators.required, Validators.minLength(3)]],
    nome: ['', [Validators.required]],
    perfil: ['Geral', [Validators.required]],
    ativo: [true],
    // Na criação é a senha inicial; na edição, a senha provisória da redefinição.
    senha: ['', this.modoEdicao ? [senhaForte] : [Validators.required, senhaForte]]
  });

  constructor() {
    if (this.usuarioId !== null) {
      this.form.controls.login.disable();
      this.usuarioService.buscar(this.usuarioId).subscribe({
        next: (usuario) => {
          this.form.patchValue({
            login: usuario.login,
            nome: usuario.nome,
            perfil: usuario.perfil,
            ativo: usuario.ativo
          });
          this.carregando.set(false);
        },
        error: () => {
          this.erro.set('Não foi possível carregar os dados do usuário.');
          this.carregando.set(false);
        }
      });
    }
  }

  protected salvar(): void {
    const { login, nome, perfil, ativo, senha } = this.form.getRawValue();
    if (this.form.controls.nome.invalid || this.form.controls.perfil.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!this.modoEdicao && this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.salvando.set(true);
    this.erro.set(null);

    const operacao =
      this.usuarioId !== null
        ? this.usuarioService.atualizar(this.usuarioId, { nome, perfil, ativo })
        : this.usuarioService.criar({ login, nome, perfil, senha });

    operacao.subscribe({
      next: () => {
        void this.router.navigateByUrl('/usuarios');
      },
      error: (error) => {
        this.salvando.set(false);
        this.erro.set(descreverErroHttp(error.error));
      }
    });
  }

  protected redefinirSenha(): void {
    const campo = this.form.controls.senha;
    if (this.usuarioId === null || !campo.value || campo.invalid) {
      campo.markAsTouched();
      this.erro.set('Informe uma senha provisória válida (8+ caracteres, com letras e números).');
      return;
    }
    if (!confirm('Redefinir a senha deste usuário? Ele será obrigado a trocá-la no próximo login.')) {
      return;
    }

    this.redefinindo.set(true);
    this.erro.set(null);
    this.sucesso.set(null);

    this.usuarioService.redefinirSenha(this.usuarioId, campo.value).subscribe({
      next: () => {
        this.redefinindo.set(false);
        campo.reset('');
        this.sucesso.set('Senha redefinida. O usuário precisará trocá-la no próximo login.');
      },
      error: (error) => {
        this.redefinindo.set(false);
        this.erro.set(descreverErroHttp(error.error));
      }
    });
  }
}
