import { AbstractControl, ValidationErrors } from '@angular/forms';

/** Regras mínimas conferidas no navegador para dar retorno rápido; a API
 * (app/core/senha.py) é quem decide — ela também recusa senhas comuns. */
export function senhaForte(controle: AbstractControl): ValidationErrors | null {
  const valor = String(controle.value ?? '');
  if (!valor) {
    return null;
  }
  if (valor.length < 8) {
    return { senhaForte: 'Use pelo menos 8 caracteres.' };
  }
  if (!/\p{L}/u.test(valor) || !/\d/.test(valor)) {
    return { senhaForte: 'Misture letras e números.' };
  }
  return null;
}
