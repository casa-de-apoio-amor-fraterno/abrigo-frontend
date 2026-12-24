import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { paraEntradaDto as paraContatoEntradaDto } from '../../shared/data/contato/contato.mapper';
import { ContatoFormulario } from '../../shared/data/contato/contato.model';
import { ComposicaoFamiliarCreateDto } from './composicao-familiar/composicao-familiar.dto';
import { ListaPessoasDto, PessoaDto } from './pessoa.dto';
import { paraEntradaDto, paraListaModel, paraPessoaModel } from './pessoa.mapper';
import { ListaPessoas, Pessoa, PessoaFormulario } from './pessoa.model';

export interface ConsultaPessoasQuery {
  busca?: string;
  /** Datas no formato `yyyy-MM-dd`. */
  cadastroInicio?: string;
  cadastroFim?: string;
  comEmprestimoAberto?: boolean;
  semContato?: boolean;
  /** Só fichas com CPF inválido ou repetido. */
  conferirCpf?: boolean;
  skip?: number;
  take?: number;
}

@Injectable({ providedIn: 'root' })
export class PessoaService {
  private readonly http = inject(HttpClient);
  private readonly resource = `${environment.apiBaseUrl}/pessoas`;

  listar(query: ConsultaPessoasQuery): Observable<ListaPessoas> {
    const params: Record<string, string> = {
      skip: String(query.skip ?? 0),
      take: String(query.take ?? 20),
    };
    if (query.busca) {
      params['busca'] = query.busca;
    }
    if (query.cadastroInicio) {
      params['cadastro_inicio'] = query.cadastroInicio;
    }
    if (query.cadastroFim) {
      params['cadastro_fim'] = query.cadastroFim;
    }
    if (query.comEmprestimoAberto) {
      params['com_emprestimo_aberto'] = 'true';
    }
    if (query.semContato) {
      params['sem_contato'] = 'true';
    }
    if (query.conferirCpf) {
      params['conferir_cpf'] = 'true';
    }

    return this.http.get<ListaPessoasDto>(this.resource, { params }).pipe(map(paraListaModel));
  }

  buscar(id: number): Observable<Pessoa> {
    return this.http.get<PessoaDto>(`${this.resource}/${id}`).pipe(map(paraPessoaModel));
  }

  // Composição familiar e contatos (ao menos um) vão junto só na criação — a pessoa ainda não tem id pra usar os sub-recursos próprios
  // (POST /pessoas/{id}/composicao-familiar, POST /pessoas/{id}/contatos),
  // então o backend aceita ambos aninhados no mesmo payload (ver
  // PessoaCreate em abrigo-backend/app/features/pessoas/schemas.py) e cria
  // tudo numa transação só.
  criar(
    formulario: PessoaFormulario,
    composicaoFamiliar: ComposicaoFamiliarCreateDto[],
    contatos: ContatoFormulario[],
    confirmarNomeDiferente = false,
  ): Observable<Pessoa> {
    return this.http
      .post<PessoaDto>(this.resource, {
        ...paraEntradaDto(formulario),
        composicao_familiar: composicaoFamiliar,
        contatos: contatos.map(paraContatoEntradaDto),
        confirmar_nome_diferente: confirmarNomeDiferente,
      })
      .pipe(map(paraPessoaModel));
  }

  atualizar(
    id: number,
    formulario: PessoaFormulario,
    confirmarNomeDiferente = false,
  ): Observable<Pessoa> {
    return this.http
      .put<PessoaDto>(`${this.resource}/${id}`, {
        ...paraEntradaDto(formulario),
        confirmar_nome_diferente: confirmarNomeDiferente,
      })
      .pipe(map(paraPessoaModel));
  }

  /** GET /api/pessoas/{id}/foto exige autenticação (foto de pessoa
   * atendida é dado sensível), então não dá pra usar direto num
   * `<img [src]>` — precisa passar pelo `HttpClient` (que o
   * `authInterceptor` anexa o Bearer token) e virar object URL. */
  buscarFoto(id: number): Observable<Blob> {
    return this.http.get(`${this.resource}/${id}/foto`, { responseType: 'blob' });
  }

  salvarFoto(id: number, arquivo: Blob): Observable<Pessoa> {
    const formData = new FormData();
    formData.append('arquivo', arquivo, 'foto.jpg');
    return this.http
      .put<PessoaDto>(`${this.resource}/${id}/foto`, formData)
      .pipe(map(paraPessoaModel));
  }

  removerFoto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.resource}/${id}/foto`);
  }

  /** URL do sub-recurso de contatos — ver shared/ui/contatos-tab. */
  contatosUrl(id: number): string {
    return `${this.resource}/${id}/contatos`;
  }
}
