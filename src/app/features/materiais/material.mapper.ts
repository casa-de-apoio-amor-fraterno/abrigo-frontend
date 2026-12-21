import {
  ListaMateriaisDto,
  MaterialDetalheDto,
  MaterialDto,
  MaterialResumoDto
} from './material.dto';
import { ListaMateriais, Material, MaterialDetalhe, MaterialResumo } from './material.model';

export function paraResumoModel(dto: MaterialResumoDto): MaterialResumo {
  return {
    id: dto.id,
    descricao: dto.descricao,
    numeroPatrimonio: dto.numero_patrimonio,
    situacao: dto.situacao,
    disponivelEmprestimo: dto.disponivel_emprestimo,
    tem_foto: dto.tem_foto,
    pessoasAjudadas: dto.pessoas_ajudadas
  };
}

export function paraListaModel(dto: ListaMateriaisDto): ListaMateriais {
  return { items: dto.items.map(paraResumoModel), total: dto.total };
}

export function paraModel(dto: MaterialDto): Material {
  return {
    id: dto.id,
    descricao: dto.descricao,
    numeroPatrimonio: dto.numero_patrimonio,
    situacao: dto.situacao,
    disponivelEmprestimo: dto.disponivel_emprestimo,
    tem_foto: dto.tem_foto,
    idLocal: dto.id_local,
    observacao: dto.observacao,
    motivoBaixa: dto.motivo_baixa,
    ativo: dto.ativo
  };
}

export function paraDetalheModel(dto: MaterialDetalheDto): MaterialDetalhe {
  return {
    ...paraModel(dto),
    pessoasAjudadas: dto.pessoas_ajudadas,
    totalEmprestimos: dto.total_emprestimos
  };
}
