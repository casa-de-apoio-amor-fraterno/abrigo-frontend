import { FormControl } from '@angular/forms';
import { describe, expect, it } from 'vitest';

import { senhaForte } from './senha-forte';

describe('senhaForte', () => {
  it('aceita vazio (quem exige é o required)', () => {
    expect(senhaForte(new FormControl(''))).toBeNull();
  });

  it('recusa senha curta', () => {
    expect(senhaForte(new FormControl('abc123'))).not.toBeNull();
  });

  it('recusa só letras ou só números', () => {
    expect(senhaForte(new FormControl('somenteletras'))).not.toBeNull();
    expect(senhaForte(new FormControl('123456789'))).not.toBeNull();
  });

  it('aceita letras e números com 8+ caracteres', () => {
    expect(senhaForte(new FormControl('Cafe2026ok'))).toBeNull();
  });
});
