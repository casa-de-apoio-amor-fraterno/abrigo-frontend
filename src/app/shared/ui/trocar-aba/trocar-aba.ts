const SAIDA = 110;
const ENTRADA = 200;
const DESVIO = 24;
const esperando = new WeakMap<Element, ReturnType<typeof setTimeout>>();

/**
 * Troca o conteúdo de uma aba com saída e entrada: o que estava some para um lado
 * e o novo chega pelo outro. `trocar` é chamado entre as duas. Quem pede menos
 * movimento no aparelho vê a troca direta.
 */
export function trocarAba(conteudo: HTMLElement, avancar: boolean, trocar: () => void): void {
  // Em cliques seguidos, vale o último.
  clearTimeout(esperando.get(conteudo));
  const semMovimento = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!conteudo.animate || semMovimento) {
    trocar();
    return;
  }
  const lado = avancar ? DESVIO : -DESVIO;
  const parado = { opacity: 1, transform: 'none' };
  const saida = conteudo.animate([parado, { opacity: 0, transform: `translateX(${-lado}px)` }], {
    duration: SAIDA,
    easing: 'ease-in',
    fill: 'forwards',
  });
  esperando.set(
    conteudo,
    setTimeout(() => {
      // A tela pode ter fechado no meio da saída.
      if (!conteudo.isConnected) return;
      trocar();
      conteudo.animate([{ opacity: 0, transform: `translateX(${lado}px)` }, parado], {
        duration: ENTRADA,
        easing: 'ease-out',
      });
      saida.cancel();
    }, SAIDA),
  );
}
