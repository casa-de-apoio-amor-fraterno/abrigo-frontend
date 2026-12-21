import { Validators } from '@angular/forms';

/** Exige domínio com ponto, como o backend. Vazio passa: use junto de `required` se precisar. */
export const VALIDADOR_EMAIL = Validators.pattern(/^\s*[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+\s*$/);
