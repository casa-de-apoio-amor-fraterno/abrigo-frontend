import {
  EstadiaAcompanhanteDto,
  EstadiaDto,
  EstadiaHistoricoDto,
  EstadiaResumoDto,
  ListaEstadiasDto
} from './estadia.dto';
import {
  Estadia,
  EstadiaAcompanhante,
  EstadiaHistorico,
  EstadiaResumo,
  ListaEstadias
} from './estadia.model';

export function paraResumoModel(dto: EstadiaResumoDto): EstadiaResumo {
  return {
    id: dto.id,
    idPessoa: dto.id_pessoa,
    idQuarto: dto.id_quarto,
    dataEntrada: dto.data_entrada,
    dataSaida: dto.data_saida,
    situacao: dto.situacao,
    tipoPessoa: dto.tipo_pessoa,
    tempoEstadiaValor: dto.tempo_estadia_valor,
    tempoEstadiaUnidade: dto.tempo_estadia_unidade
  };
}

export function paraListaModel(dto: ListaEstadiasDto): ListaEstadias {
  return { items: dto.items.map(paraResumoModel), total: dto.total };
}

export function paraModel(dto: EstadiaDto): Estadia {
  return {
    ...paraResumoModel(dto),
    idUsuario: dto.id_usuario,
    nomeUsuario: dto.nome_usuario,
    idHospital: dto.id_hospital,
    tempoEstadia: dto.tempo_estadia,
    tempoEstadiaValor: dto.tempo_estadia_valor,
    tempoEstadiaUnidade: dto.tempo_estadia_unidade,
    observacao: dto.observacao,
    ativo: dto.ativo
  };
}

export function paraAcompanhanteModel(dto: EstadiaAcompanhanteDto): EstadiaAcompanhante {
  return {
    id: dto.id,
    idEstadia: dto.id_estadia,
    idPessoa: dto.id_pessoa,
    dataEntrada: dto.data_entrada,
    dataSaida: dto.data_saida,
    grauParentesco: dto.grau_parentesco,
    ocupaLeito: dto.ocupa_leito
  };
}

export function paraHistoricoModel(dto: EstadiaHistoricoDto): EstadiaHistorico {
  return {
    id: dto.id,
    idEstadia: dto.id_estadia,
    idUsuario: dto.id_usuario,
    nomeUsuario: dto.nome_usuario,
    tipo: dto.tipo,
    observacao: dto.observacao,
    dataCadastro: dto.data_cadastro
  };
}
