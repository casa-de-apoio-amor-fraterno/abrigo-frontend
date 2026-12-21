/**
 * Situação de empréstimo/item: combo fechado no legado — só 3 estados
 * reais. `situacao` do cabeçalho (`Emprestimo`) não é digitada pelo
 * usuário: é calculada pelo backend a partir dos itens (prioridade
 * Renovado > Pendente > Devolvido) — o front só exibe.
 */
export type SituacaoEmprestimo = 'Pendente' | 'Renovado' | 'Devolvido';

export interface EmprestimoItemResumo {
  situacao: SituacaoEmprestimo | null;
  descricaoMaterial: string;
  numeroPatrimonioMaterial: string | null;
}

/** Quem retira e assina, quando não é quem usa o material. */
export interface Responsavel {
  nome: string;
  cpf: string;
  telefone: string | null;
  endereco: string | null;
  parentesco: string | null;
}

export interface EmprestimoResumo {
  id: number;
  /** Quem usa o material. */
  idPessoa: number;
  /** `nomePessoa` e `nomeResponsavel` só vêm na listagem. */
  nomePessoa?: string;
  nomeResponsavel?: string | null;
  situacao: SituacaoEmprestimo;
  numeroContrato: string | null;
  dataEmprestimo: string | null;
  dataDevolucao: string | null;
  /** Só vem preenchido na listagem (GET /emprestimos). */
  itens?: EmprestimoItemResumo[];
}

export interface ListaEmprestimos {
  items: EmprestimoResumo[];
  total: number;
}

export interface Emprestimo extends EmprestimoResumo {
  idUsuario: number;
  observacao: string | null;
  ativo: boolean;
  responsavel: Responsavel | null;
  /** De quem assina: a própria pessoa ou o responsável. */
  emailAssinante: string | null;
  /** Gravada automaticamente pelo backend quando `situacao` vira "Devolvido". */
  dataDevolucaoEfetiva: string | null;
}

export interface EmprestimoItem {
  id: number;
  idEmprestimo: number;
  idMaterial: number;
  situacao: SituacaoEmprestimo | null;
  renovacao: string | null;
  /** Anexados pelo backend a partir do material — ver EmprestimoItemDto. */
  descricaoMaterial: string;
  temFotoMaterial: boolean;
  numeroPatrimonioMaterial: string | null;
}

export interface EmprestimoHistorico {
  id: number;
  idEmprestimo: number;
  idUsuario: number;
  nomeUsuario: string;
  tipo: string;
  observacao: string;
  dataCadastro: string;
}

/** Nível de urgência do vencimento — o front decide a partir de
 * `diasRestantes` (ver home.page.ts): "vencido" (dias < 0), "urgente"
 * (0–7 dias) ou "proximo" (8–14 dias, horizonte padrão do backend). */
export type NivelUrgenciaVencimento = 'proximo' | 'urgente' | 'vencido';

export interface AlertaVencimentoEmprestimo {
  idEmprestimo: number;
  idItem: number;
  idPessoa: number;
  nomePessoa: string;
  telefonePessoa: string | null;
  nomeResponsavel: string | null;
  telefoneResponsavel: string | null;
  descricaoMaterial: string;
  numeroPatrimonioMaterial: string | null;
  dataDevolucao: string;
  diasRestantes: number;
}

/** "Comodato" é o termo original (assinado uma vez); "Renovação" é um
 * termo aditivo assinado a cada prorrogação de prazo — pode haver vários
 * por empréstimo. */
export type TipoContrato = 'Comodato' | 'Renovação';

export type SituacaoEnvio = 'Enviando' | 'Enviado' | 'Falhou';
export type DestinoEnvio = 'assinante' | 'diretoria';

/** O que a tela precisa saber sobre o envio, sem ver os endereços. */
export interface EnvioEmail {
  configurado: boolean;
  temDiretoria: boolean;
}

/** Termo de responsabilidade assinado por toque/caneta — um empréstimo
 * pode ter vários (um "Comodato" + N "Renovação", ver `tipo`). O PDF em si
 * não vem nesse recurso, só os metadados; ver `EmprestimoService.obterPdfContrato`. */
export interface EmprestimoContrato {
  id: number;
  idEmprestimo: number;
  idUsuario: number;
  tipo: TipoContrato;
  dataAssinatura: string;
  /** Cópia por e-mail; `null` se não foi enviada. */
  envioAssinante: SituacaoEnvio | null;
  envioDiretoria: SituacaoEnvio | null;
}
