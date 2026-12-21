import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';

/**
 * Entrada pública de paciente ou acompanhante: leva ao auto-cadastro
 * (/cadastro-paciente) e à assinatura de contrato por código (/assinar/:token).
 * A equipe entra pelo login do CAAF, não por aqui.
 */
@Component({
  selector: 'app-entrada-paciente-page',
  imports: [RouterLink, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule],
  templateUrl: './entrada-paciente.page.html',
  styleUrl: './entrada-paciente.page.scss',
})
export class EntradaPacientePage {
  private readonly router = inject(Router);

  protected readonly codigoContrato = signal('');

  /** Código curto do contrato (ex.: K7M2-9PQX) — maiúsculas, com hífen
   * automático depois do 4º caractere. */
  protected digitarCodigoContrato(valor: string): void {
    const limpo = valor
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 8);
    this.codigoContrato.set(limpo.length > 4 ? `${limpo.slice(0, 4)}-${limpo.slice(4)}` : limpo);
  }

  protected assinarContrato(): void {
    if (this.codigoContrato().length < 9) {
      return;
    }
    void this.router.navigate(['/assinar', this.codigoContrato()]);
  }
}
