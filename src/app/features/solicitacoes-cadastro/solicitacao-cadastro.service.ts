import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { paraEntradaDto as paraContatoEntradaDto } from '../../shared/data/contato/contato.mapper';
import { ContatoFormulario } from '../../shared/data/contato/contato.model';
import { ListaSolicitacoesCadastroDto, SolicitacaoCadastroDto } from './solicitacao-cadastro.dto';
import { paraListaModel, paraModel } from './solicitacao-cadastro.mapper';
import {
  ListaSolicitacoesCadastro,
  SituacaoSolicitacaoCadastro,
  SolicitacaoCadastro
} from './solicitacao-cadastro.model';

export interface NovaSolicitacaoCadastro {
  nome: string;
  dataNascimento: string;
  cpf?: string | null;
  /** Vira o primeiro contato da pessoa na aprovação. */
  telefone: string;
  foto?: Blob | null;
}

export interface ConsultaSolicitacoesCadastroQuery {
  situacao?: SituacaoSolicitacaoCadastro;
  busca?: string;
  /** Datas no formato `yyyy-MM-dd`. */
  solicitacaoInicio?: string;
  solicitacaoFim?: string;
  skip?: number;
  take?: number;
}

@Injectable({ providedIn: 'root' })
export class SolicitacaoCadastroService {
  private readonly http = inject(HttpClient);
  private readonly resource = `${environment.apiBaseUrl}/solicitacoes-cadastro`;

  /** Público, sem login — é assim que o paciente se auto-cadastra pelo
   * próprio celular (ver entrada-paciente.page). */
  criar(dados: NovaSolicitacaoCadastro): Observable<SolicitacaoCadastro> {
    const formData = new FormData();
    formData.append('nome', dados.nome);
    formData.append('data_nascimento', dados.dataNascimento);
    if (dados.cpf) {
      formData.append('cpf', dados.cpf);
    }
    formData.append('telefone', dados.telefone);
    if (dados.foto) {
      formData.append('arquivo', dados.foto, 'foto.jpg');
    }
    return this.http.post<SolicitacaoCadastroDto>(this.resource, formData).pipe(map(paraModel));
  }

  listar(query: ConsultaSolicitacoesCadastroQuery = {}): Observable<ListaSolicitacoesCadastro> {
    const params: Record<string, string> = {
      skip: String(query.skip ?? 0),
      take: String(query.take ?? 50)
    };
    if (query.situacao) {
      params['situacao'] = query.situacao;
    }
    if (query.busca) {
      params['busca'] = query.busca;
    }
    if (query.solicitacaoInicio) {
      params['solicitacao_inicio'] = query.solicitacaoInicio;
    }
    if (query.solicitacaoFim) {
      params['solicitacao_fim'] = query.solicitacaoFim;
    }
    return this.http
      .get<ListaSolicitacoesCadastroDto>(this.resource, { params })
      .pipe(map(paraListaModel));
  }

  /** Endpoint exige login (diferente de `PessoaService.fotoUrl`) — não dá
   * pra usar direto num `<img src>` (o navegador não manda o Bearer token),
   * então busca como blob e o chamador monta um object URL. */
  obterFoto(id: number): Observable<Blob> {
    return this.http.get(`${this.resource}/${id}/foto`, { responseType: 'blob' });
  }

  /** `contato` só é preciso quando a solicitação não tem telefone. */
  aprovar(
    id: number,
    contato?: ContatoFormulario,
    confirmarNomeDiferente = false
  ): Observable<SolicitacaoCadastro> {
    const corpo = {
      ...(contato && { contato: paraContatoEntradaDto(contato) }),
      ...(confirmarNomeDiferente && { confirmar_nome_diferente: true })
    };
    return this.http
      .post<SolicitacaoCadastroDto>(`${this.resource}/${id}/aprovar`, corpo)
      .pipe(map(paraModel));
  }

  revogar(id: number): Observable<SolicitacaoCadastro> {
    return this.http.post<SolicitacaoCadastroDto>(`${this.resource}/${id}/revogar`, {}).pipe(map(paraModel));
  }
}
