export const PERFIS_USUARIO = ['Administrador', 'Assistente Social', 'Geral'] as const;

export interface Usuario {
  id: number;
  login: string;
  nome: string;
  perfil: string;
  ativo: boolean;
  trocarSenha: boolean;
}
