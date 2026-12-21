import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { timer, switchMap } from 'rxjs';

import { descreverErroHttp } from '../../../core/http/api-error';
import { DestinoEnvio, EmprestimoContrato } from '../emprestimo.model';
import { EmprestimoService } from '../emprestimo.service';

const INTERVALO_MS = 3000;
const MAXIMO_CONSULTAS = 10;

/** Situação da cópia por e-mail de um contrato assinado, com reenvio. */
@Component({
  selector: 'app-envio-contrato',
  imports: [MatButtonModule],
  templateUrl: './envio-contrato.component.html',
  styleUrl: './envio-contrato.component.scss',
})
export class EnvioContratoComponent {
  readonly contrato = input.required<EmprestimoContrato>();

  private readonly emprestimoService = inject(EmprestimoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly consultas = signal(0);

  protected readonly atual = linkedSignal(() => this.contrato());
  protected readonly enviando = signal<DestinoEnvio | null>(null);
  protected readonly erro = signal<string | null>(null);
  /** Parou de esperar: o servidor pode ter caído no meio do envio. */
  private readonly desistiu = computed(() => this.consultas() >= MAXIMO_CONSULTAS);

  protected readonly linhas = computed(() =>
    (
      [
        ['assinante', 'Quem assinou', this.atual().envioAssinante],
        ['diretoria', 'Diretoria', this.atual().envioDiretoria],
      ] as const
    ).map(([destino, rotulo, situacao]) => {
      const emAndamento =
        this.enviando() === destino || (situacao === 'Enviando' && !this.desistiu());
      return {
        destino,
        rotulo,
        emAndamento,
        falhou: !emAndamento && (situacao === 'Falhou' || situacao === 'Enviando'),
        texto: emAndamento
          ? 'enviando...'
          : situacao === 'Enviado'
            ? 'enviado'
            : situacao === null
              ? 'não enviado'
              : 'falhou',
        acao: situacao === null ? 'Enviar' : 'Reenviar',
      };
    }),
  );

  constructor() {
    // O envio acontece depois da resposta da assinatura: confere até terminar.
    effect((limpar) => {
      const { envioAssinante, envioDiretoria, id, idEmprestimo } = this.atual();
      const pendente = envioAssinante === 'Enviando' || envioDiretoria === 'Enviando';
      if (!pendente || this.desistiu()) {
        return;
      }
      const espera = timer(INTERVALO_MS)
        .pipe(switchMap(() => this.emprestimoService.listarContratos(idEmprestimo)))
        .subscribe({
          next: (contratos) => {
            this.consultas.update((n) => n + 1);
            const novo = contratos.find((c) => c.id === id);
            if (novo) {
              this.atual.set(novo);
            }
          },
          error: () => this.consultas.set(MAXIMO_CONSULTAS),
        });
      limpar(() => espera.unsubscribe());
    });
  }

  protected enviar(destino: DestinoEnvio): void {
    this.enviando.set(destino);
    this.erro.set(null);
    this.emprestimoService
      .reenviarContrato(this.atual().idEmprestimo, this.atual().id, destino)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (contrato) => {
          this.enviando.set(null);
          this.atual.set(contrato);
          const situacao =
            destino === 'assinante' ? contrato.envioAssinante : contrato.envioDiretoria;
          if (situacao !== 'Enviado') {
            this.erro.set('O e-mail não foi enviado. O motivo está no histórico do empréstimo.');
          }
        },
        error: (error) => {
          this.enviando.set(null);
          this.erro.set(descreverErroHttp(error.error));
        },
      });
  }
}
