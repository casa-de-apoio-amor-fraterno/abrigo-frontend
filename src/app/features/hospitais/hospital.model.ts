export type SituacaoHospital = 'ativos' | 'inativos' | 'todos';

export interface Hospital {
  id: number;
  nome: string;
  ativo: boolean;
}
