import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Subscription } from 'rxjs';

import { descreverErroHttp } from '../../../core/http/api-error';
import { MaterialService } from '../material.service';
import { SituacaoMaterial } from '../material.model';
import { MaterialLocalService } from '../../materiais-locais/material-local.service';
import { MaterialLocal } from '../../materiais-locais/material-local.model';
import {
  CadastroDialogAba,
  CadastroDialogShellComponent
} from '../../../shared/ui/cadastro-dialog-shell/cadastro-dialog-shell.component';
import { CadastroAcoesComponent } from '../../../shared/ui/cadastro-acoes/cadastro-acoes.component';
import { UploadFotoComponent } from '../../../shared/ui/upload-foto/upload-foto.component';

const NOME_LOCAL_PADRAO = 'Casa';

@Component({
  selector: 'app-material-cadastro-page',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    CadastroDialogShellComponent,
    CadastroAcoesComponent,
    UploadFotoComponent
  ],
  templateUrl: './material-cadastro.page.html',
  styleUrl: './material-cadastro.page.scss'
})
export class MaterialCadastroPage {
  private readonly fb = inject(FormBuilder);
  private readonly materialService = inject(MaterialService);
  private readonly materialLocalService = inject(MaterialLocalService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly materialId = this.route.snapshot.paramMap.get('id')
    ? Number(this.route.snapshot.paramMap.get('id'))
    : null;
  protected readonly modoEdicao = this.materialId !== null;

  protected readonly abas: CadastroDialogAba[] = [
    { id: 'dados', rotulo: 'Dados' },
    { id: 'observacoes', rotulo: 'Observações' }
  ];
  protected readonly abaAtiva = signal('dados');

  protected readonly carregando = signal(this.modoEdicao);
  protected readonly salvando = signal(false);
  protected readonly inativando = signal(false);
  protected readonly inutilizando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly ativo = signal(true);

  // Situação nunca é escolhida livremente aqui — só reflete o que os
  // eventos (empréstimo, inutilizar, alocar) já decidiram no backend (ver
  // material.model.ts, `idLocal`, e materiais/service.py). Some default
  // "Disponível" na criação, porque é a situação inicial de todo material
  // novo (ninguém emprestou/alocou/inutilizou ainda).
  protected readonly situacaoAtual = signal<SituacaoMaterial>('Disponível');
  protected readonly motivoBaixaAtual = signal<string | null>(null);

  protected readonly locais = signal<MaterialLocal[]>([]);
  protected readonly idLocalAtual = signal<number | null>(null);
  protected readonly nomeLocalAtual = computed(
    () => this.locais().find((l) => l.id === this.idLocalAtual())?.nome ?? null
  );

  protected readonly alocando = signal(false);
  protected readonly idLocalSelecionado = signal<number | null>(null);
  protected readonly salvandoAlocacao = signal(false);
  protected readonly erroAlocacao = signal<string | null>(null);

  // Foto: mesmo padrão de pessoa-cadastro.page.ts — na criação ainda não
  // existe `id_material` pra usar `PUT /materiais/{id}/foto`, então a foto
  // enviada fica local (Blob + object URL de prévia) e só é mandada depois
  // que `salvar()` cria o material e recebe o id.
  protected readonly temFoto = signal(false);
  protected readonly erroFoto = signal<string | null>(null);
  protected readonly fotoLocal = signal<Blob | null>(null);
  protected readonly fotoLocalUrl = signal<string | null>(null);
  protected readonly fotoRemotaUrl = signal<string | null>(null);
  private buscaFoto?: Subscription;

  protected readonly form = this.fb.nonNullable.group({
    descricao: ['', [Validators.required]],
    numeroPatrimonio: [''],
    disponivelEmprestimo: [false],
    observacao: ['']
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      const url = this.fotoLocalUrl();
      if (url) {
        URL.revokeObjectURL(url);
      }
      this.descartarFotoRemota();
    });

    this.materialLocalService.listar().subscribe((locais) => {
      this.locais.set(locais);
      if (!this.modoEdicao) {
        this.idLocalAtual.set(locais.find((l) => l.nome === NOME_LOCAL_PADRAO)?.id ?? null);
      }
    });

    if (this.materialId !== null) {
      this.materialService.buscar(this.materialId).subscribe({
        next: (material) => {
          this.form.patchValue({
            descricao: material.descricao,
            numeroPatrimonio: material.numeroPatrimonio ?? '',
            disponivelEmprestimo: material.disponivelEmprestimo,
            observacao: material.observacao ?? ''
          });
          this.situacaoAtual.set(material.situacao);
          this.motivoBaixaAtual.set(material.motivoBaixa);
          this.idLocalAtual.set(material.idLocal);
          this.ativo.set(material.ativo ?? true);
          this.temFoto.set(material.tem_foto);
          this.carregarFotoRemota();
          this.carregando.set(false);
        },
        error: () => {
          this.erro.set('Não foi possível carregar os dados do material.');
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

    const idLocal = this.idLocalAtual();
    if (idLocal === null) {
      this.erro.set('Não foi possível determinar o local do material — tente novamente.');
      return;
    }

    const valores = this.form.getRawValue();
    const dados = {
      descricao: valores.descricao,
      numero_patrimonio: valores.numeroPatrimonio || null,
      situacao: this.situacaoAtual(),
      id_local: idLocal,
      disponivel_emprestimo: valores.disponivelEmprestimo,
      observacao: valores.observacao || null,
      motivo_baixa: this.motivoBaixaAtual()
    };

    this.salvando.set(true);
    this.erro.set(null);

    if (this.materialId !== null) {
      this.materialService.atualizar(this.materialId, dados).subscribe({
        next: () => void this.router.navigateByUrl('/materiais'),
        error: (error) => {
          this.salvando.set(false);
          this.erro.set(descreverErroHttp(error.error));
        }
      });
      return;
    }

    this.materialService.criar(dados).subscribe({
      next: (materialCriado) => {
        const foto = this.fotoLocal();
        if (!foto) {
          void this.router.navigateByUrl('/materiais');
          return;
        }

        // Material já foi criado nesse ponto — se o upload da foto falhar,
        // não desfaz a criação, só avisa (a foto pode ser adicionada
        // depois, em edição).
        this.materialService.salvarFoto(materialCriado.id, foto).subscribe({
          next: () => void this.router.navigateByUrl('/materiais'),
          error: (error) => {
            this.salvando.set(false);
            this.erro.set(`Material criado, mas não foi possível salvar a foto: ${descreverErroHttp(error.error)}`);
          }
        });
      },
      error: (error) => {
        this.salvando.set(false);
        this.erro.set(descreverErroHttp(error.error));
      }
    });
  }

  protected inativar(): void {
    if (this.materialId === null || !confirm('Inativar este material?')) {
      return;
    }

    this.inativando.set(true);
    this.erro.set(null);

    this.materialService.inativar(this.materialId).subscribe({
      next: () => {
        void this.router.navigateByUrl('/materiais');
      },
      error: (error) => {
        this.inativando.set(false);
        this.erro.set(descreverErroHttp(error.error));
      }
    });
  }

  protected inutilizar(): void {
    if (this.materialId === null) {
      return;
    }
    const motivo = prompt('Motivo da inutilização (opcional):');
    if (motivo === null) {
      return;
    }

    this.inutilizando.set(true);
    this.erro.set(null);

    this.materialService.inutilizar(this.materialId, motivo.trim() || null).subscribe({
      next: (material) => {
        this.inutilizando.set(false);
        this.situacaoAtual.set(material.situacao);
        this.motivoBaixaAtual.set(material.motivoBaixa);
        this.form.patchValue({ disponivelEmprestimo: material.disponivelEmprestimo });
      },
      error: (error) => {
        this.inutilizando.set(false);
        this.erro.set(descreverErroHttp(error.error));
      }
    });
  }

  protected abrirAlocar(): void {
    this.erroAlocacao.set(null);
    this.idLocalSelecionado.set(this.idLocalAtual());
    this.alocando.set(true);
  }

  protected cancelarAlocar(): void {
    this.alocando.set(false);
    this.erroAlocacao.set(null);
  }

  protected confirmarAlocar(): void {
    const idLocal = this.idLocalSelecionado();
    if (this.materialId === null || idLocal === null) {
      this.erroAlocacao.set('Selecione o local.');
      return;
    }

    this.salvandoAlocacao.set(true);
    this.erroAlocacao.set(null);

    this.materialService.alocar(this.materialId, idLocal).subscribe({
      next: (material) => {
        this.salvandoAlocacao.set(false);
        this.situacaoAtual.set(material.situacao);
        this.idLocalAtual.set(material.idLocal);
        this.form.patchValue({ disponivelEmprestimo: material.disponivelEmprestimo });
        this.alocando.set(false);
      },
      error: (error) => {
        this.salvandoAlocacao.set(false);
        this.erroAlocacao.set(descreverErroHttp(error.error));
      }
    });
  }

  protected get fotoUrlAtual(): string | null {
    if (this.materialId === null) {
      return this.fotoLocalUrl();
    }
    return this.fotoRemotaUrl();
  }

  private carregarFotoRemota(): void {
    this.descartarFotoRemota();
    // O popup pode ter sido fechado enquanto a foto nova era enviada.
    if (this.materialId === null || !this.temFoto() || this.destroyRef.destroyed) {
      return;
    }
    this.buscaFoto = this.materialService.buscarFoto(this.materialId).subscribe({
      next: (blob) => this.fotoRemotaUrl.set(URL.createObjectURL(blob)),
      error: () => this.erroFoto.set('Não foi possível carregar a foto. Abra o cadastro de novo.')
    });
  }

  /** Cancela a busca em andamento e libera a object URL da foto do servidor. */
  private descartarFotoRemota(): void {
    this.buscaFoto?.unsubscribe();
    const url = this.fotoRemotaUrl();
    if (url) {
      URL.revokeObjectURL(url);
      this.fotoRemotaUrl.set(null);
    }
  }

  protected salvarFoto(arquivo: Blob): void {
    this.erroFoto.set(null);

    if (this.materialId === null) {
      const anterior = this.fotoLocalUrl();
      if (anterior) {
        URL.revokeObjectURL(anterior);
      }
      this.fotoLocal.set(arquivo);
      this.fotoLocalUrl.set(URL.createObjectURL(arquivo));
      return;
    }

    this.materialService.salvarFoto(this.materialId, arquivo).subscribe({
      next: () => {
        this.temFoto.set(true);
        this.carregarFotoRemota();
      },
      error: (error) => this.erroFoto.set(descreverErroHttp(error.error))
    });
  }

  protected removerFoto(): void {
    if (this.materialId === null) {
      if (this.fotoLocal() && confirm('Remover a foto?')) {
        const anterior = this.fotoLocalUrl();
        if (anterior) {
          URL.revokeObjectURL(anterior);
        }
        this.fotoLocal.set(null);
        this.fotoLocalUrl.set(null);
      }
      return;
    }

    if (!confirm('Remover a foto deste material?')) {
      return;
    }

    this.erroFoto.set(null);
    this.materialService.removerFoto(this.materialId).subscribe({
      next: () => {
        this.temFoto.set(false);
        this.carregarFotoRemota();
      },
      error: (error) => this.erroFoto.set(descreverErroHttp(error.error))
    });
  }
}
