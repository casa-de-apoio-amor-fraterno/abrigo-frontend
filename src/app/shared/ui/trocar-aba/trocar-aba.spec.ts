import { trocarAba } from './trocar-aba';

describe('trocarAba', () => {
  const animate = vi.fn(() => ({ cancel: vi.fn() }));

  function conteudo(): HTMLElement {
    const elemento = document.createElement('div');
    elemento.animate = animate as unknown as HTMLElement['animate'];
    document.body.append(elemento);
    return elemento;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    animate.mockClear();
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it('troca entre a saída e a entrada, e em cliques seguidos vale o último', () => {
    const elemento = conteudo();
    const [primeira, segunda] = [vi.fn(), vi.fn()];
    trocarAba(elemento, true, primeira);
    trocarAba(elemento, true, segunda);
    expect(segunda).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(primeira).not.toHaveBeenCalled();
    expect(segunda).toHaveBeenCalledOnce();
    expect(animate).toHaveBeenCalledTimes(3);
  });

  it('não troca depois que a tela fechou', () => {
    const elemento = conteudo();
    const trocar = vi.fn();
    trocarAba(elemento, false, trocar);
    elemento.remove();
    vi.runAllTimers();
    expect(trocar).not.toHaveBeenCalled();
  });
});
