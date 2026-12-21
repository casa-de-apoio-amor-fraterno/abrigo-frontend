import { paraDatetimeLocal } from '../../../shared/util/data';

/** Primeiro e último dia do mês, no formato de `<input type="date">`. */
export function mesAtual(hoje = new Date()): { inicio: string; fim: string } {
  const dia = (data: Date) => paraDatetimeLocal(data).slice(0, 10);
  return {
    inicio: dia(new Date(hoje.getFullYear(), hoje.getMonth(), 1)),
    fim: dia(new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0)),
  };
}
