/** Empréstimo ativo com algum item não devolvido; `itens` traz só esses. */
export interface EmprestimoAbertoDto {
  id: number;
  data_emprestimo: string | null;
  data_devolucao: string | null;
  vencido: boolean;
  itens: { descricao_material: string; numero_patrimonio: string | null }[];
}

/** Espelha PessoaResumoResponse (abrigo-backend, app/features/pessoas/schemas.py). */
export interface PessoaResumoDto {
  id: number;
  nome: string;
  cpf: string | null;
  telefone_principal: string | null;
  data_nascimento: string | null;
  tem_foto: boolean;
  emprestimos_abertos: EmprestimoAbertoDto[];
  /** Só vem preenchido no filtro `conferir_cpf`. */
  problema_cpf: 'invalido' | 'repetido' | null;
}

export interface ListaPessoasDto {
  items: PessoaResumoDto[];
  total: number;
}

/** Espelha PessoaBase/PessoaCreate/PessoaUpdate (mesmo shape de entrada). */
export interface PessoaEntradaDto {
  nome: string;
  data_nascimento: string;
  rg: string | null;
  cpf: string | null;
  profissao: string | null;
  endereco: string | null;
  ponto_referencia: string | null;
  id_municipio: number | null;
  id_estado: number | null;
  observacao: string | null;
}

/** Espelha PessoaResponse. */
export interface PessoaDto extends PessoaEntradaDto {
  id: number;
  /** Só leitura: o cadastro não tem mais este campo, que hoje fica na estadia. */
  id_hospital: number | null;
  ativo: boolean;
  data_cadastro: string | null;
  tem_foto: boolean;
  telefone_principal: string | null;
}
