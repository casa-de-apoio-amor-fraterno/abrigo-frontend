import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

import { PaginaConsultaComponent } from '../../../shared/ui/pagina-consulta/pagina-consulta.component';
import { escutarRefrescoDaLista } from '../../../shared/ui/cadastro-dialog-host/lista-refresh.service';
import { Usuario } from '../usuario.model';
import { UsuarioService } from '../usuario.service';

@Component({
  selector: 'app-usuario-consulta-page',
  imports: [RouterLink, RouterOutlet, MatButtonModule, MatIconModule, PaginaConsultaComponent],
  templateUrl: './usuario-consulta.page.html',
  styleUrl: './usuario-consulta.page.scss'
})
export class UsuarioConsultaPage {
  private readonly usuarioService = inject(UsuarioService);

  protected readonly termoBusca = signal('');
  protected readonly carregando = signal(false);
  protected readonly erro = signal<string | null>(null);
  protected readonly usuarios = signal<Usuario[]>([]);

  protected readonly itensFiltrados = computed(() => {
    const termo = this.termoBusca().trim().toLowerCase();
    if (!termo) {
      return this.usuarios();
    }
    return this.usuarios().filter(
      (u) => u.nome.toLowerCase().includes(termo) || u.login.toLowerCase().includes(termo)
    );
  });

  constructor() {
    this.consultar();
    escutarRefrescoDaLista('/usuarios', () => this.consultar());
  }

  private consultar(): void {
    this.carregando.set(true);
    this.erro.set(null);

    this.usuarioService.listar().subscribe({
      next: (usuarios) => {
        this.usuarios.set(usuarios);
        this.carregando.set(false);
      },
      error: () => {
        this.erro.set('Não foi possível carregar a lista de usuários.');
        this.carregando.set(false);
      }
    });
  }
}
