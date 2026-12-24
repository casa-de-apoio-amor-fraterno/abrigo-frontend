import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { merge } from 'rxjs';

import { AuthService } from '../../../core/auth/auth.service';
import { descreverErroHttp } from '../../../core/http/api-error';
import { AvaliacaoSocialTabComponent } from '../avaliacao-social/avaliacao-social-tab.component';
import { ComposicaoFamiliarTabComponent } from '../composicao-familiar/composicao-familiar-tab.component';
import { ComposicaoFamiliarCreateDto } from '../composicao-familiar/composicao-familiar.dto';
import { ContatoFormulario } from '../../../shared/data/contato/contato.model';
import { EstadoService } from '../../estados/estado.service';
import { Estado } from '../../estados/estado.model';
import { MunicipioService } from '../../municipios/municipio.service';
import { Municipio } from '../../municipios/municipio.model';
import { PessoaService } from '../pessoa.service';
import {
  CadastroDialogAba,
  CadastroDialogShellComponent,
} from '../../../shared/ui/cadastro-dialog-shell/cadastro-dialog-shell.component';
import { CadastroAcoesComponent } from '../../../shared/ui/cadastro-acoes/cadastro-acoes.component';
import { CapturaFotoComponent } from '../../../shared/ui/captura-foto/captura-foto.component';
import { dentroDe, mensagemLimites, nascimento } from '../../../shared/util/limites-data';
import { ContatosTabComponent } from '../../../shared/ui/contatos-tab/contatos-tab.component';

@Component({
  selector: 'app-pessoa-cadastro-page',
  imports: [
    ReactiveFormsModule,
    AvaliacaoSocialTabComponent,
    ComposicaoFamiliarTabComponent,
    CapturaFotoComponent,
    ContatosTabComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    CadastroDialogShellComponent,
    CadastroAcoesComponent,
  ],
  templateUrl: './pessoa-cadastro.page.html',
  styles: `
    .pessoa-cadastro__erro-contato {
      margin-bottom: 16px;
    }

    .pessoa-cadastro__conferir {
      margin-top: 8px;
    }
  `,
})
export class PessoaCadastroPage {
  private readonly fb = inject(FormBuilder);
  private readonly pessoaService = inject(PessoaService);
  private readonly estadoService = inject(EstadoService);
  private readonly municipioService = inject(MunicipioService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  protected readonly dialogRef = inject(MatDialogRef);

  protected readonly pessoaId = this.route.snapshot.paramMap.get('id')
    ? Number(this.route.snapshot.paramMap.get('id'))
    : null;
  protected readonly modoEdicao = this.pessoaId !== null;

  // Avaliação Social é dado sensível (ver `avaliacao_social.legacy.md`) —
  // o backend restringe os endpoints ao perfil `assistente_social`
  // (`exigir_perfil`); aqui só escondemos a aba de quem não tem
  // esse perfil, pra não mostrar uma UI que resultaria em 403.
  // Composição Familiar não tem mais essa restrição (decisão do time —
  // não é dado sensível o bastante pra justificar a trava, e é a provável
  // causa da aba ter parado de ser usada a partir de 2025).
  protected readonly podeVerAssistenteSocial = this.auth.temPerfil('assistente_social');

  // Avaliação Social continua só em edição (registro próprio, não dá pra
  // juntar no POST de criação). Composição Familiar e Contatos já dão — ver
  // `composicaoFamiliarLocal`/`contatosLocais` e os DTOs aninhados em
  // `PessoaCreate` (abrigo-backend/app/features/pessoas/schemas.py) —
  // então ficam disponíveis também ao criar uma pessoa nova.
  protected readonly abas: CadastroDialogAba[] = [
    { id: 'dados', rotulo: 'Dados pessoais' },
    { id: 'endereco', rotulo: 'Endereço' },
    { id: 'observacao', rotulo: 'Observação' },
    ...(this.modoEdicao && this.podeVerAssistenteSocial
      ? [{ id: 'avaliacao', rotulo: 'Avaliação Social' }]
      : []),
    { id: 'composicao', rotulo: 'Composição Familiar' },
    // O asterisco é o mesmo que o Material põe nos campos obrigatórios.
    { id: 'contatos', rotulo: 'Contatos *' },
  ];
  protected readonly abaAtiva = signal('dados');

  protected readonly composicaoFamiliarLocal = signal<ComposicaoFamiliarCreateDto[]>([]);
  protected readonly contatosLocais = signal<ContatoFormulario[]>([]);

  // Ao menos um contato é obrigatório. Em edição, os contatos são gravados
  // direto pela aba, que avisa quantos há; antes de ela abrir, vale o que a
  // pessoa trouxe. Pessoas antigas podem não ter nenhum.
  protected readonly quantidadeContatos = signal(0);
  protected readonly semContato = computed(
    () => (this.modoEdicao ? this.quantidadeContatos() : this.contatosLocais().length) === 0,
  );
  protected readonly avisarContato = signal(false);

  protected readonly carregando = signal(this.modoEdicao);
  protected readonly salvando = signal(false);
  protected readonly erro = signal<string | null>(null);
  /** O CPF já existe no CAAF com outro nome: a equipe confere e confirma, ou corrige. */
  protected readonly conferirNome = signal(false);

  // Foto (feature nova, 2026-09-11 — ver pessoa.legacy.md): na criação
  // ainda não existe `id_pessoa` pra usar `PUT /pessoas/{id}/foto`, então a
  // foto capturada fica local (Blob + object URL de prévia, ver
  // `fotoLocal`/`fotoLocalUrl`) e só é enviada depois que `salvar()` cria a
  // pessoa e recebe o id.
  protected readonly temFoto = signal(false);
  protected readonly erroFoto = signal<string | null>(null);
  protected readonly fotoLocal = signal<Blob | null>(null);
  protected readonly fotoLocalUrl = signal<string | null>(null);
  // GET /pessoas/{id}/foto exige autenticação — não dá pra usar a URL direto
  // num <img [src]>, então busca o blob via HttpClient (authInterceptor
  // anexa o token) e guarda como object URL (ver carregarFotoRemota).
  protected readonly fotoRemotaUrl = signal<string | null>(null);

  protected readonly estados = signal<Estado[]>([]);
  protected readonly municipios = signal<Municipio[]>([]);

  private nascimentoAtual = '';
  protected readonly limitesNascimento = nascimento();
  protected readonly mensagemLimites = mensagemLimites;

  protected readonly form = this.fb.nonNullable.group({
    nome: ['', [Validators.required, Validators.minLength(2)]],
    dataNascimento: ['', [Validators.required, dentroDe(nascimento, () => this.nascimentoAtual)]],
    rg: [''],
    cpf: [''],
    profissao: [''],
    idEstado: this.fb.control<number | null>(null),
    idMunicipio: this.fb.control<number | null>(null),
    endereco: [''],
    pontoReferencia: [''],
    observacao: [''],
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      const url = this.fotoLocalUrl();
      if (url) {
        URL.revokeObjectURL(url);
      }
      const remota = this.fotoRemotaUrl();
      if (remota) {
        URL.revokeObjectURL(remota);
      }
    });

    // Mudou o nome ou o CPF: a conferência pedida era sobre os anteriores.
    merge(this.form.controls.nome.valueChanges, this.form.controls.cpf.valueChanges)
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (this.conferirNome()) {
          this.conferirNome.set(false);
          this.erro.set(null);
        }
      });

    this.estadoService.listar().subscribe((estados) => this.estados.set(estados));

    this.form.controls.idEstado.valueChanges.subscribe((idEstado) => {
      this.form.controls.idMunicipio.setValue(null);
      this.municipios.set([]);
      if (idEstado) {
        this.municipioService
          .listar({ idEstado })
          .subscribe((municipios) => this.municipios.set(municipios));
      }
    });

    if (this.pessoaId !== null) {
      this.pessoaService.buscar(this.pessoaId).subscribe({
        next: (pessoa) => {
          if (pessoa.id_estado) {
            this.municipioService
              .listar({ idEstado: pessoa.id_estado })
              .subscribe((municipios) => this.municipios.set(municipios));
          }

          this.nascimentoAtual = pessoa.data_nascimento;
          this.form.patchValue({
            nome: pessoa.nome,
            dataNascimento: pessoa.data_nascimento,
            rg: pessoa.rg ?? '',
            cpf: pessoa.cpf ?? '',
            profissao: pessoa.profissao ?? '',
            idEstado: pessoa.id_estado,
            idMunicipio: pessoa.id_municipio,
            endereco: pessoa.endereco ?? '',
            pontoReferencia: pessoa.ponto_referencia ?? '',
            observacao: pessoa.observacao ?? '',
          });
          this.quantidadeContatos.set(pessoa.telefone_principal === null ? 0 : 1);
          this.temFoto.set(pessoa.tem_foto);
          this.carregarFotoRemota();
          this.carregando.set(false);
        },
        error: () => {
          this.erro.set('Não foi possível carregar os dados da pessoa.');
          this.carregando.set(false);
        },
      });
    }
  }

  protected salvar(confirmarNomeDiferente = false): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      // Os campos obrigatórios ficam todos nesta aba.
      this.abaAtiva.set('dados');
      return;
    }

    if (this.semContato()) {
      this.avisarContato.set(true);
      this.abaAtiva.set('contatos');
      return;
    }

    const valores = this.form.getRawValue();
    const formulario = {
      nome: valores.nome,
      data_nascimento: valores.dataNascimento,
      rg: valores.rg || null,
      cpf: valores.cpf || null,
      profissao: valores.profissao || null,
      endereco: valores.endereco || null,
      ponto_referencia: valores.pontoReferencia || null,
      id_municipio: valores.idMunicipio,
      id_estado: valores.idEstado,
      observacao: valores.observacao || null,
    };

    this.salvando.set(true);
    this.erro.set(null);
    this.conferirNome.set(false);

    if (this.pessoaId !== null) {
      this.pessoaService.atualizar(this.pessoaId, formulario, confirmarNomeDiferente).subscribe({
        next: () => this.dialogRef.close(),
        error: (error) => this.mostrarErroAoSalvar(error),
      });
      return;
    }

    this.pessoaService
      .criar(
        formulario,
        this.composicaoFamiliarLocal(),
        this.contatosLocais(),
        confirmarNomeDiferente,
      )
      .subscribe({
        next: (pessoaCriada) => {
          const foto = this.fotoLocal();
          if (!foto) {
            this.dialogRef.close();
            return;
          }

          // Pessoa já foi criada nesse ponto — se o upload da foto falhar,
          // não desfaz a criação, só avisa (a foto pode ser adicionada
          // depois, em edição).
          this.pessoaService.salvarFoto(pessoaCriada.id, foto).subscribe({
            next: () => this.dialogRef.close(),
            error: (error) => {
              this.salvando.set(false);
              this.erro.set(
                `Pessoa criada, mas não foi possível salvar a foto: ${descreverErroHttp(error.error)}`,
              );
            },
          });
        },
        error: (error) => this.mostrarErroAoSalvar(error),
      });
  }

  private mostrarErroAoSalvar(error: HttpErrorResponse): void {
    this.salvando.set(false);
    this.erro.set(descreverErroHttp(error.error));
    this.conferirNome.set(error.error?.codigo === 'nome_diferente');
  }

  protected get contatosUrl(): string | null {
    return this.pessoaId === null ? null : this.pessoaService.contatosUrl(this.pessoaId);
  }

  protected get fotoUrlAtual(): string | null {
    if (this.pessoaId === null) {
      return this.fotoLocalUrl();
    }
    return this.fotoRemotaUrl();
  }

  private carregarFotoRemota(): void {
    const anterior = this.fotoRemotaUrl();
    if (anterior) {
      URL.revokeObjectURL(anterior);
    }
    if (this.pessoaId === null || !this.temFoto()) {
      this.fotoRemotaUrl.set(null);
      return;
    }
    this.pessoaService
      .buscarFoto(this.pessoaId)
      .subscribe((blob) => this.fotoRemotaUrl.set(URL.createObjectURL(blob)));
  }

  protected salvarFoto(arquivo: Blob): void {
    this.erroFoto.set(null);

    if (this.pessoaId === null) {
      const anterior = this.fotoLocalUrl();
      if (anterior) {
        URL.revokeObjectURL(anterior);
      }
      this.fotoLocal.set(arquivo);
      this.fotoLocalUrl.set(URL.createObjectURL(arquivo));
      return;
    }

    this.pessoaService.salvarFoto(this.pessoaId, arquivo).subscribe({
      next: () => {
        this.temFoto.set(true);
        this.carregarFotoRemota();
      },
      error: (error) => this.erroFoto.set(descreverErroHttp(error.error)),
    });
  }

  protected removerFoto(): void {
    if (this.pessoaId === null) {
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

    if (!confirm('Remover a foto desta pessoa?')) {
      return;
    }

    this.erroFoto.set(null);
    this.pessoaService.removerFoto(this.pessoaId).subscribe({
      next: () => {
        this.temFoto.set(false);
        this.carregarFotoRemota();
      },
      error: (error) => this.erroFoto.set(descreverErroHttp(error.error)),
    });
  }
}
