export interface EmprestimoAberto {
  id: number;
  data_emprestimo: string | null;
  data_devolucao: string | null;
  vencido: boolean;
  itens: { descricao_material: string; numero_patrimonio: string | null }[];
}

export interface PessoaResumo {
  id: number;
  nome: string;
  cpf: string | null;
  telefone_principal: string | null;
  data_nascimento: string | null;
  tem_foto: boolean;
  emprestimos_abertos: EmprestimoAberto[];
  /** Só vem preenchido no filtro "Conferir CPF". */
  problema_cpf: 'invalido' | 'repetido' | null;
}

export interface ListaPessoas {
  items: PessoaResumo[];
  total: number;
}

export interface PessoaFormulario {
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

export interface Pessoa extends PessoaFormulario {
  id: number;
  /** Só leitura: o cadastro não tem mais este campo, que hoje fica na estadia. */
  id_hospital: number | null;
  ativo: boolean;
  data_cadastro: string | null;
  tem_foto: boolean;
  telefone_principal: string | null;
}
