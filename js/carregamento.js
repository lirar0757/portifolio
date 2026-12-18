/* ==========================================================
   Tela de carregamento: a abertura do portfólio

   Simples: o nome no centro e, embaixo, uma linha fina que
   vai enchendo, com a porcentagem. Quando chega a 100%, o
   nome sobe, a tela se desfaz e a página entra. Nenhum
   clique é preciso.

   A porcentagem segue o carregamento de verdade (fonte,
   imagens, scripts e a montagem da página), com:
   - um tempo mínimo, contado de quando a tela aparece, para
     a abertura ter o seu momento e não virar um piscar
   - um tempo máximo, para nunca prender ninguém
   - um avanço lento garantido, para a linha nunca empacar

   Este arquivo roda sozinho, assim que chega (async no HTML),
   e o principal.js usa o objeto "carregamento" para saber
   quando começar a animação da página.

   Segurança:
   - sem JavaScript, a tela nem aparece (o <head> só liga a
     classe "carregando" em navegadores que rodam módulos)
   - se este arquivo não chegar, o <head> esconde a tela
     depois de 9 s
   - se algo der errado aqui dentro, a tela sai na hora
   ========================================================== */


/* ---------- Configuração ---------- */

// Tempos em segundos
const TEMPO = {
  minimo: 3.5,          // a linha leva pelo menos isso para encher, desde que a tela aparece (chega a 100% em uns 4 s)
  maximo: 8,            // passou disso (desde que a página começou a abrir), entra de qualquer jeito
  pausaNoCem: 0.35,     // o 100% fica um instante na tela antes de sair
  abrirDepois: 0.45,    // a página começa a entrar quando o fundo começa a sumir
  fim: 1.1,             // o fundo terminou de sumir (bate com o CSS)
};

// Como a linha persegue o carregamento (maior = mais rápido)
const RAPIDEZ = 7;


/* ---------- Estado ---------- */

const raiz = document.documentElement;
const tela = document.querySelector(".carregamento");
const menosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// A tela só roda se o <head> ligou a abertura (e ela ainda não foi escondida)
const ativa = Boolean(tela) && raiz.classList.contains("carregando");

const esperandoAbrir = [];
let aberta = !ativa;
let saindo = false;

let avisarQueAPaginaEstaPronta = () => {};
const paginaPronta = new Promise((resolver) => {
  avisarQueAPaginaEstaPronta = resolver;
});


/* ---------- O que o resto do site usa ---------- */

export const carregamento = {

  // true depois que a tela começa a sair (ou se não houver abertura)
  get aberta() {
    return aberta;
  },

  // Roda a ação quando a página aparecer (na hora, se já apareceu)
  aoAbrir(acao) {
    if (aberta) {
      acao();
    } else {
      esperandoAbrir.push(acao);
    }
  },

  // O principal.js avisa quando terminou de montar a página
  pronta() {
    avisarQueAPaginaEstaPronta();
  },
};


/* ---------- Funções de apoio ---------- */

function quandoMontar() {
  if (document.readyState !== "loading") {
    return Promise.resolve();
  }

  return new Promise((resolver) => {
    document.addEventListener("DOMContentLoaded", resolver, { once: true });
  });
}

function quandoCarregarTudo() {
  if (document.readyState === "complete") {
    return Promise.resolve();
  }

  return new Promise((resolver) => {
    window.addEventListener("load", resolver, { once: true });
  });
}


/* ---------- Progresso real ---------- */

// Cada tarefa tem um peso; o progresso é a soma dos pesos das que terminaram
const tarefas = [];

function contar(promessa, peso) {
  const tarefa = { peso, feita: false };

  tarefas.push(tarefa);

  const marcar = () => {
    tarefa.feita = true;
  };

  Promise.resolve(promessa).then(marcar, marcar);
}

function progressoReal() {
  let total = 0;
  let feito = 0;

  for (const tarefa of tarefas) {
    total += tarefa.peso;

    if (tarefa.feita) {
      feito += tarefa.peso;
    }
  }

  return total ? feito / total : 1;
}


/* ---------- A abertura ---------- */

function rodar() {
  const painel = tela.querySelector(".carregamento__painel");
  const numero = tela.querySelector(".carregamento__numero");

  // O relógio da abertura começa quando ela aparece
  const comeco = performance.now() / 1000;

  contar(quandoMontar(), 1);
  contar(document.fonts ? document.fonts.ready : null, 1);
  contar(quandoCarregarTudo(), 3);
  contar(paginaPronta, 2);

  let mostrado = 0;
  let ultimo = null;
  let porcentagemNaTela = 0;
  let chegouAoCem = null;

  function desenhar(progresso) {
    painel.style.setProperty("--progresso", progresso.toFixed(4));

    const porcentagem = Math.floor(progresso * 100 + 1e-6);

    if (porcentagem !== porcentagemNaTela) {
      porcentagemNaTela = porcentagem;
      numero.textContent = `${porcentagem}%`;
    }
  }

  function quadro(momento) {
    if (saindo) {
      return;
    }

    try {
      const agora = momento / 1000;
      const passo = ultimo === null ? 0 : Math.min(agora - ultimo, 0.1);

      ultimo = agora;

      // Para onde a linha vai:
      // - o carregamento de verdade (ou tudo, se passou do tempo máximo)
      // - nunca menos que um avanço lento, que chega perto de 90%
      // - nunca mais que o relógio permite, para respeitar o tempo mínimo
      const relogio = Math.max(0, agora - comeco);
      const real = agora >= TEMPO.maximo ? 1 : progressoReal();
      const devagar = 0.88 * (1 - Math.exp(-relogio / 2.4));
      const peloRelogio = Math.min(1, relogio / TEMPO.minimo);
      const alvo = Math.min(peloRelogio, Math.max(real, devagar));

      mostrado += (alvo - mostrado) * (1 - Math.exp(-passo * RAPIDEZ));

      if (alvo >= 1 && mostrado > 0.997) {
        mostrado = 1;
      }

      desenhar(mostrado);

      if (mostrado >= 1) {
        chegouAoCem ??= agora;

        if (agora - chegouAoCem >= TEMPO.pausaNoCem) {
          sair();
          return;
        }
      }

      requestAnimationFrame(quadro);
    } catch (erro) {
      console.error(erro);
      sair({ depressa: true });
    }
  }

  requestAnimationFrame(quadro);
}

function abrir() {
  if (aberta) {
    return;
  }

  aberta = true;
  raiz.classList.remove("carregando");

  esperandoAbrir.splice(0).forEach((acao) => {
    try {
      acao();
    } catch (erro) {
      console.error(erro);
    }
  });
}

function sair({ depressa = false } = {}) {
  if (saindo) {
    return;
  }

  saindo = true;

  if (depressa || menosMovimento) {
    abrir();
    terminar();

    return;
  }

  // A saída é toda feita no CSS: o nome sobe, a linha apaga
  // e o fundo se desfaz, mostrando a página
  tela.classList.add("carregamento--saindo");

  setTimeout(abrir, TEMPO.abrirDepois * 1000);
  setTimeout(terminar, TEMPO.fim * 1000 + 50);
}

function terminar() {
  tela.remove();
  delete raiz.dataset.abertura;
}


/* ---------- Início ---------- */

if (ativa) {
  // Avisa o <head> que a abertura está sob controle (ele não precisa esconder a tela)
  raiz.dataset.abertura = "rodando";
  rodar();
} else {
  tela?.remove();
}
