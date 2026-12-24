import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

export type TipoRelatorio =
  'pessoas' | 'estadias' | 'materiais' | 'emprestimos' | 'historico-material';

export type PeriodoRelatorio = 'semanal' | 'quinzenal' | 'mensal' | 'semestral' | 'anual';

export interface OpcaoSituacaoRelatorio {
  valor: string;
  rotulo: string;
}

export interface RelatorioDisponivel {
  tipo: TipoRelatorio;
  titulo: string;
  descricao: string;
  /** O que o gráfico conta, escrito ao lado do valor. */
  unidade: string;
  /** Nome do grupo no seletor de relatório. */
  grupo: string;
  /** Materiais não tem campo de data no legado (ver
   * `app/features/relatorios/schemas.py` no backend) — não faz sentido
   * filtrar por período. */
  suportaPeriodo: boolean;
  /** Opções do filtro de situação, quando o relatório tiver um (Estadias:
   * todos/em acompanhamento; Empréstimos: todos/alugados/vencidos) — a
   * primeira opção é o valor padrão ao abrir a tela. `undefined` pra
   * relatórios sem esse filtro (Pessoas, Materiais). */
  opcoesSituacao?: OpcaoSituacaoRelatorio[];
  /** Relatório de um item específico: precisa escolher um Material antes de
   * mostrar o resumo/gerar o PDF (Histórico de empréstimos por item). */
  exigeMaterial?: boolean;
}

/** `periodo` ou `de` e `ate` (aaaa-mm-dd), mais os filtros próprios do relatório. */
export type FiltrosRelatorio = Record<string, string | number>;

export interface RelatorioResumoItem {
  rotulo: string;
  valor: string;
}

/** `periodo`: um ponto por dia ou mês. `partes`: divisão do total de hoje. */
export interface RelatorioGrafico {
  titulo: string;
  forma: 'periodo' | 'partes';
  pontos: { rotulo: string; valor: number }[];
}

export interface RelatorioResumo {
  itens: RelatorioResumoItem[];
  grafico?: RelatorioGrafico | null;
}

const OPCOES_SITUACAO_ESTADIA: OpcaoSituacaoRelatorio[] = [
  { valor: 'todos', rotulo: 'Todas' },
  { valor: 'em_acompanhamento', rotulo: 'Em acompanhamento' },
];

const OPCOES_SITUACAO_EMPRESTIMO: OpcaoSituacaoRelatorio[] = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'alugados', rotulo: 'Alugados' },
  { valor: 'vencidos', rotulo: 'Vencidos' },
];

/** Na ordem em que aparecem no seletor. */
export const RELATORIOS_DISPONIVEIS: RelatorioDisponivel[] = [
  {
    tipo: 'pessoas',
    titulo: 'Pessoas',
    unidade: 'cadastros',
    descricao: 'Lista de pessoas cadastradas.',
    grupo: 'Pessoas e estadias',
    suportaPeriodo: true,
  },
  {
    tipo: 'estadias',
    titulo: 'Estadias',
    unidade: 'estadias',
    descricao: 'Estadias registradas nos quartos.',
    grupo: 'Pessoas e estadias',
    suportaPeriodo: true,
    opcoesSituacao: OPCOES_SITUACAO_ESTADIA,
  },
  {
    tipo: 'materiais',
    titulo: 'Materiais',
    unidade: 'materiais',
    descricao: 'Materiais do Empréstimo Solidário.',
    grupo: 'Empréstimo Solidário',
    suportaPeriodo: false,
  },
  {
    tipo: 'emprestimos',
    titulo: 'Empréstimos',
    unidade: 'itens',
    descricao: 'Empréstimos e seus itens.',
    grupo: 'Empréstimo Solidário',
    suportaPeriodo: true,
    opcoesSituacao: OPCOES_SITUACAO_EMPRESTIMO,
  },
  {
    tipo: 'historico-material',
    titulo: 'Pessoas atendidas por item',
    unidade: 'empréstimos',
    descricao: 'Escolha um item e veja, por data, todas as pessoas que o receberam emprestado.',
    grupo: 'Empréstimo Solidário',
    suportaPeriodo: false,
    exigeMaterial: true,
  },
];

export const OPCOES_PERIODO_RELATORIO: { valor: PeriodoRelatorio; rotulo: string }[] = [
  { valor: 'semanal', rotulo: 'Últimos 7 dias' },
  { valor: 'quinzenal', rotulo: 'Últimos 15 dias' },
  { valor: 'mensal', rotulo: 'Últimos 30 dias' },
  { valor: 'semestral', rotulo: 'Últimos 6 meses' },
  { valor: 'anual', rotulo: 'Últimos 12 meses' },
];

/** Relatórios em PDF (listagens gerais) — diferente do contrato de
 * empréstimo (ver `ContratoDemoService`), gerados sob demanda a partir do
 * estado atual do banco, sem persistência. Ver
 * `app/features/relatorios/router.py` no backend. */
@Injectable({ providedIn: 'root' })
export class RelatorioService {
  private readonly http = inject(HttpClient);
  private readonly resource = `${environment.apiBaseUrl}/relatorios`;

  gerarPdf(tipo: TipoRelatorio, params: FiltrosRelatorio): Observable<Blob> {
    return this.http.get(`${this.resource}/${tipo}/pdf`, { responseType: 'blob', params });
  }

  buscarResumo(tipo: TipoRelatorio, params: FiltrosRelatorio): Observable<RelatorioResumo> {
    return this.http.get<RelatorioResumo>(`${this.resource}/${tipo}/resumo`, {
      params,
    });
  }
}
