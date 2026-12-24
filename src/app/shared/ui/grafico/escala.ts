export type TipoGrafico = 'numero' | 'valor';

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const inteiro = new Intl.NumberFormat('pt-BR');
const curto = new Intl.NumberFormat('pt-BR', { notation: 'compact' });

export function escreverValor(valor: number, tipo: TipoGrafico): string {
  return (tipo === 'valor' ? reais : inteiro).format(valor);
}

/** Um estilo só para o eixo inteiro: por extenso, ou "20 mil" quando ele passa de 10.000. */
export function escreverEixo(valor: number, tipo: TipoGrafico, topo: number): string {
  const texto = (topo >= 10_000 ? curto : inteiro).format(valor);
  return tipo === 'valor' ? `R$ ${texto}` : texto;
}

/** Marcas em números redondos e inteiros, até umas cinco, começando do zero. */
export function eixo(maior: number): { topo: number; marcas: number[] } {
  const bruto = Math.max(maior / 4, 1);
  const base = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 5, 10].map((n) => n * base).find((n) => n >= bruto)!;
  const partes = Math.max(1, Math.ceil(maior / passo));
  return { topo: partes * passo, marcas: Array.from({ length: partes + 1 }, (_, i) => i * passo) };
}
