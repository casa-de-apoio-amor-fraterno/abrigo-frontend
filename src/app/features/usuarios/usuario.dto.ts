/** Espelha UsuarioResponse (abrigo-backend, app/features/usuarios/schemas.py). */
export interface UsuarioDto {
  id: number;
  login: string;
  nome: string;
  perfil: string;
  ativo: boolean;
  trocar_senha: boolean;
}

export interface UsuarioCreateDto {
  login: string;
  nome: string;
  perfil: string;
  senha: string;
}

export interface UsuarioUpdateDto {
  nome: string;
  perfil: string;
  ativo: boolean;
}
