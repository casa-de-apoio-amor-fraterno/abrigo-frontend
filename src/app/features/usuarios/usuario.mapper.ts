import { UsuarioDto } from './usuario.dto';
import { Usuario } from './usuario.model';

export function paraModel(dto: UsuarioDto): Usuario {
  return {
    id: dto.id,
    login: dto.login,
    nome: dto.nome,
    perfil: dto.perfil,
    ativo: dto.ativo,
    trocarSenha: dto.trocar_senha
  };
}
