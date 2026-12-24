import { AbstractControl, ValidationErrors } from '@angular/forms';

import { paraDatetimeLocal } from './data';

/** Trava de data estranha, quase sempre um ano digitado errado. A API usa os mesmos
 * limites, em `core/datas.py`. */
export interface Limites {
  /** Dias no formato do campo de data: "2026-12-24". */
  de: string;
  ate: string;
}

type Data = string | null | undefined;

const MESES = 12;
const IDADE_MAXIMA = 120;
/** Data gravada com ano como 0002 não serve de referência. */
const MAIS_ANTIGA = '1900-01-01';

const dia = (data: string) => data.split('T')[0];

export const hojeIso = () => dia(paraDatetimeLocal(new Date()));

export const menorDia = (...datas: Data[]) =>
  datas
    .filter((data) => !!data)
    .map((data) => dia(data!))
    .sort()[0];

/** Mantém o dia; se o mês não o tiver, usa o último. */
function somarMeses(data: string, meses: number): string {
  const [ano, mes, diaDoMes] = data.split('-').map(Number);
  const ultimo = new Date(ano, mes + meses, 0);
  const soma = new Date(
    ultimo.getFullYear(),
    ultimo.getMonth(),
    Math.min(diaDoMes, ultimo.getDate()),
  );
  return dia(paraDatetimeLocal(soma));
}

/** Um ano antes de hoje ou da mais antiga das outras datas informadas. */
export function umAnoAntes(...referencias: Data[]): string {
  const antiga = menorDia(hojeIso(), ...referencias);
  return somarMeses(antiga < MAIS_ANTIGA ? MAIS_ANTIGA : antiga, -MESES);
}

export const umAnoDepois = () => somarMeses(hojeIso(), MESES);

/** Do último ano até hoje. Para corrigir um registro antigo, passe as datas que ele já tem. */
export const ateHoje = (...referencias: Data[]): Limites => ({
  de: umAnoAntes(...referencias),
  ate: hojeIso(),
});

/** De um dia já registrado até hoje, como a saída a partir da entrada. */
export const desde = (inicio: Data): Limites => ({
  de: inicio ? menorDia(inicio, hojeIso()) : umAnoAntes(),
  ate: hojeIso(),
});

export const nascimento = (): Limites => ({
  de: somarMeses(hojeIso(), -MESES * IDADE_MAXIMA),
  ate: hojeIso(),
});

export const escreverDia = (data: string) => dia(data).split('-').reverse().join('/');

export const mensagemLimites = ({ de, ate }: Limites) =>
  `Use uma data de ${escreverDia(de)} a ${escreverDia(ate)}`;

export function foraDe(valor: string, { de, ate }: Limites): boolean {
  const data = dia(valor);
  // O navegador aceita ano com mais de quatro números.
  return data.length !== 10 || data < de || data > ate;
}

/** Campo vazio passa: quem o exige é o `Validators.required`. `atual`, a data que o registro
 * já tem, também passa: registro antigo continua editável. */
export function dentroDe(limites: () => Limites, atual: () => Data = () => null) {
  return ({ value }: AbstractControl<string>): ValidationErrors | null =>
    value && value !== atual() && foraDe(value, limites()) ? { foraDoLimite: true } : null;
}
