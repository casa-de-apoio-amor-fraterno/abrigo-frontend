export type SituacaoVoluntario = 'ativos' | 'inativos' | 'todos';

export interface VoluntarioResumo {
  id: number;
  nome: string;
  telefonePrincipal: string | null;
  setor: string | null;
  ativo: boolean;
}

export interface ListaVoluntarios {
  items: VoluntarioResumo[];
  total: number;
}

export interface Voluntario extends VoluntarioResumo {
  dataNascimento: string | null;
  estadoCivil: string | null;
  cpf: string | null;
  endereco: string | null;
  formacao: string | null;
  observacao: string | null;
}
