import { FormControl } from '@angular/forms';

import {
  ateHoje,
  dentroDe,
  desde,
  foraDe,
  mensagemLimites,
  nascimento,
  umAnoAntes,
  umAnoDepois,
} from './limites-data';

const controle = (valor: string) => new FormControl(valor, { nonNullable: true });

describe('limites de data', () => {
  beforeEach(() => {
    // 22h em Porto União: em UTC já é dia 25.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 24, 22, 0) });
  });
  afterEach(() => vi.useRealTimers());

  it('vai de um ano atrás até hoje, com a mesma mensagem em todas as telas', () => {
    expect(ateHoje()).toEqual({ de: '2025-12-24', ate: '2026-12-24' });
    expect(umAnoDepois()).toBe('2027-12-24');
    expect(nascimento()).toEqual({ de: '1906-12-24', ate: '2026-12-24' });
    expect(mensagemLimites(ateHoje())).toBe('Use uma data de 24/12/2025 a 24/12/2026');
  });

  it('para corrigir um registro antigo, conta o ano a partir da data que ele já tem', () => {
    expect(umAnoAntes('2020-05-10T08:30', null, '')).toBe('2019-05-10');
    expect(umAnoAntes('2029-05-10')).toBe('2025-12-24');
    expect(umAnoAntes('0002-01-01')).toBe('1899-01-01');
    expect(desde('2020-05-10T08:30')).toEqual({ de: '2020-05-10', ate: '2026-12-24' });
  });

  it('no dia 29 de fevereiro usa o último dia do mês', () => {
    vi.setSystemTime(new Date(2028, 1, 29));
    expect(ateHoje().de).toBe('2027-02-28');
  });

  it.each([
    ['2025-12-24', false],
    ['2025-12-23', true],
    ['2026-12-24T23:59', false],
    ['2026-12-25T00:00', true],
    ['20255-12-24', true],
    ['0026-12-24', true],
  ])('%s fora do limite: %s', (data, fora) => {
    expect(foraDe(data, ateHoje())).toBe(fora);
  });

  it('aceita o campo vazio e a data que o registro já tinha', () => {
    const validar = dentroDe(
      () => ateHoje(),
      () => '2029-01-01',
    );
    expect(validar(controle(''))).toBeNull();
    expect(validar(controle('2029-01-01'))).toBeNull();
    expect(validar(controle('2029-01-02'))).toEqual({ foraDoLimite: true });
  });
});
