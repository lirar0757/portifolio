/* ==========================================================
   Debug, o mascote

   Um beagle de pixel, bem pequeno, que mora na última página,
   em cima da linha que fica antes dos créditos.

   - Quando você chega lá, ele desce de paraquedas até a linha.
   - Na linha, ele anda de um lado para o outro, fareja, abana o
     rabo, late, faz xixi (que escorre e pinga) e, se ninguém mexer
     na página por um tempo, deita e dorme.
   - Dá para pegar ele com o mouse (ou o dedo) e levar para qualquer
     lugar da página; perto da borda da tela, a página rola sozinha.
     Solto, ele abre o paraquedas e desce, no tempo dele, até a
     linha da última página. Se você rolar junto, vê ele descendo.

   No Natal, ele usa um gorro de Papai Noel e anda por cima da neve
   que se acumula na linha (ver natal.js). Quando cai na neve, abre
   um buraco e a neve espirra para os lados. Ele anda só até a árvore
   de Natal e, de vez em quando, vai até ela fazer xixi.

   Quem pediu menos movimento vê o Debug sentado na linha, sem voar.
   Ele é só enfeite: fica escondido dos leitores de tela e
   não entra na ordem do Tab.
   ========================================================== */

import { carregamento } from "./carregamento.js";


/* ---------- Medidas e tempos ---------- */

const PIXEL = 3;                 // cada "pixel" do desenho vira 3px na tela
const MEIO_PE = 5 * PIXEL;       // do meio do corpo até a pata da ponta
const PASSO = 9 * PIXEL;         // velocidade andando (px por segundo)
const ROLAGEM_PAROU = 0.4;       // segundos sem rolar para ele perceber que você parou
const SONO = 30;                 // segundos sem ninguém mexer para ele deitar e dormir
const INTERVALO_DO_XIXI = 20;    // segundos, no mínimo, entre um xixi e outro
const BORDA = 70;                // arrastando ele a esta distância da borda da tela, a página rola


/* ---------- Desenhos ----------

   Cada letra é uma cor (as cores ficam no CSS) e "." é vazio:
   c corpo, o orelha, k olho e nariz, E olho que pisca,
   p azul, w branco, f cinza, y amarelo, v vermelho.
   Os de lado olham para a direita; para a esquerda, o CSS espelha.
   As camadas "gorro" (o gorro de Papai Noel) só aparecem no Natal. */

const GORRO_DE_LADO = [
  "..ww......",
  "..wvv.....",
  "....vvv...",
  "....vvvvv.",
  "...wwwwwww",
];

const GORRO_DE_FRENTE = [
  "........ww",
  "......vvww",
  "...vvvvv..",
  "..wwwwwwww",
];

const DE_FRENTE = [
  "...cccccc...",
  "..ocEccEco..",
  "..occcccco..",
  "..occkkcco..",
  "..o.cccc.o..",
  "....cccc....",
  "...cccccc...",
  "...cc..cc...",
];

const POSES = {
  // De lado: andando (as patas trocam) ou parado abanando o rabo
  lado: {
    largura: 14, altura: 8, vira: true,
    camadas: [
      {
        linhas: [
          "........cccc..",
          "........ocEc..",
          "........occcck",
          "..ccccccoccccc",
          "..ccccccoc....",
          "..cccccccc....",
        ],
      },
      { classe: "rabo-a", linhas: ["c", "c", ".c"] },
      { classe: "rabo-b", linhas: [".c", ".c", ".c"] },
      { classe: "pernas-a", y: 6, linhas: ["..c.c..c.c....", "..c.c..c.c...."] },
      { classe: "pernas-b", y: 6, linhas: ["..c.c..c.c....", ".c...cc...c..."] },
      { classe: "gorro", x: 4, y: -4, linhas: GORRO_DE_LADO },
    ],
  },

  // Sentado, olhando para você
  frente: {
    largura: 12, altura: 8,
    camadas: [
      { linhas: DE_FRENTE },
      { classe: "gorro", x: 1, y: -3, linhas: GORRO_DE_FRENTE },
    ],
  },

  // Farejando o chão: a cabeça sobe e desce
  cheirar: {
    largura: 14, altura: 8, vira: true,
    camadas: [
      {
        classe: "focinho-a",
        linhas: [
          "c.............",
          "c.............",
          ".c......cccc..",
          "..ccccccocEc..",
          "..ccccccocccck",
          "..ccccccoccccc",
          "..c.c..coc....",
          "..c.c..c.c....",
        ],
      },
      {
        classe: "focinho-b",
        linhas: [
          "c.............",
          "c.............",
          ".c............",
          "..cccccccccc..",
          "..ccccccocEc..",
          "..ccccccocccck",
          "..c.c..coccccc",
          "..c.c..coc....",
        ],
      },
      { classe: "focinho-a gorro", x: 4, y: -2, linhas: GORRO_DE_LADO },
      { classe: "focinho-b gorro", x: 4, y: -1, linhas: GORRO_DE_LADO },
    ],
  },

  // Perninha levantada
  xixi: {
    largura: 14, altura: 8, vira: true,
    camadas: [
      {
        linhas: [
          "c.......cccc..",
          "c.......ocEc..",
          ".c......occcck",
          "..ccccccoccccc",
          "c.ccccccoc....",
          "cccccccccc....",
          "....c..c.c....",
          "....c..c.c....",
        ],
      },
      { classe: "jato", y: 6, linhas: ["...y", "...y"] },
      { classe: "gorro", x: 4, y: -4, linhas: GORRO_DE_LADO },
    ],
  },

  // Deitado, de olho fechado
  deitado: {
    largura: 14, altura: 6, vira: true,
    camadas: [{
      linhas: [
        "........cccc..",
        "........ococ..",
        "........occcck",
        "ccccccccoccccc",
        ".cccccccocc...",
        "..cc....ccccc.",
      ],
    }, {
      classe: "gorro", x: 4, y: -4, linhas: GORRO_DE_LADO,
    }],
  },

  // Pego pelo cangote: orelhas em pé e patas balançando
  seguro: {
    largura: 12, altura: 10,
    camadas: [
      {
        linhas: [
          "..o......o..",
          "..occcccco..",
          "...ckcckc...",
          "...cccccc...",
          "...cckkcc...",
          "....cccc....",
          "....cccc....",
        ],
      },
      { classe: "patas", y: 7, linhas: ["....c..c....", "....c..c....", "...c....c..."] },
      { classe: "gorro", x: 1, y: -2, linhas: GORRO_DE_FRENTE },
    ],
  },

  // Descendo de paraquedas (azul e branco)
  paraquedas: {
    largura: 16, altura: 18,
    camadas: [
      {
        classe: "lona",
        linhas: [
          ".....wwwppp.....",
          "...pwwwwppppw...",
          "..ppwwwwppppww..",
          ".pppwwwwppppwww.",
          "ppppwwwwppppwwww",
          ".f............f.",
          "..f..........f..",
          "...f........f...",
          "....f......f....",
          ".....f....f.....",
        ],
      },
      { x: 2, y: 10, linhas: DE_FRENTE },
      { classe: "gorro", x: 3, y: 7, linhas: GORRO_DE_FRENTE },
    ],
  },
};

const LETRA_Z = ["zzzz", "..z.", ".z..", "zzzz"];


/* ---------- Funções de apoio ---------- */

const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));
const sortear = (minimo, maximo) => minimo + Math.random() * (maximo - minimo);
const segundos = () => performance.now() / 1000;

// Transforma as linhas de texto em retângulos de SVG (um por trecho da mesma cor)
function retangulos(linhas, dx, dy, filtro) {
  let svg = "";

  linhas.forEach((linha, y) => {
    for (let x = 0; x < linha.length;) {
      let fim = x + 1;

      while (linha[fim] === linha[x]) {
        fim += 1;
      }

      const cor = filtro(linha[x]);

      if (cor) {
        svg += `<rect class="${cor}" x="${x + dx}" y="${y + dy}" width="${fim - x}" height="1"/>`;
      }

      x = fim;
    }
  });

  return svg;
}

// Uma camada vira um grupo; os olhos que piscam (E) ganham um grupo só deles
function desenharCamada({ linhas, classe = "", x = 0, y = 0 }) {
  const corpo = retangulos(linhas, x, y, (letra) => (letra === "." ? "" : letra === "E" ? "c" : letra));
  const olhos = retangulos(linhas, x, y, (letra) => (letra === "E" ? "k" : ""));

  return `<g class="${classe}">${corpo}${olhos ? `<g class="olhos">${olhos}</g>` : ""}</g>`;
}

function criarSvg(classe, largura, altura) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");

  svg.setAttribute("class", classe);
  svg.setAttribute("viewBox", `0 0 ${largura} ${altura}`);
  svg.setAttribute("shape-rendering", "crispEdges");

  return svg;
}

function criarDesenho(nome, { largura, altura, vira, camadas }) {
  const svg = criarSvg(`debug__pose debug__pose--${nome}${vira ? " debug__pose--vira" : ""}`, largura, altura);

  svg.style.width = `${largura * PIXEL}px`;
  svg.style.height = `${altura * PIXEL}px`;
  svg.style.left = `${(-largura * PIXEL) / 2}px`;
  svg.style.top = `${-altura * PIXEL}px`;
  svg.innerHTML = camadas.map(desenharCamada).join("");

  return svg;
}

function criarZ() {
  const svg = criarSvg("debug__z", 4, 4);

  svg.innerHTML = retangulos(LETRA_Z, 0, 0, (letra) => (letra === "." ? "" : letra));

  return svg;
}


/* ---------- O mascote ---------- */

/**
 * @param {object} [opcoes]
 * @param {{ scrollTo(alvo: number, opcoes: object): void } | null} [opcoes.rolagem]
 *   a rolagem suave (Lenis), para rolar a página quando ele é arrastado até a borda
 * @param {{ altura(x: number): number, afundar(x: number, raio: number, fundo: number): number,
 *   aoMudar(acao: Function): void, fimDaLinha(): number } | null} [opcoes.natal]
 *   o Natal da última página (ver natal.js): com ele, o Debug põe o gorro, anda por cima
 *   da neve, afunda nela ao cair e anda só até a árvore
 */
export function iniciarMascote({ rolagem = null, natal = null } = {}) {
  // Ele é um extra: se algo falhar ao montar, a página segue sem ele
  try {
    montarMascote(rolagem, natal);
  } catch (erro) {
    console.error(erro);
  }
}

function montarMascote(rolagem, natal) {
  const linha = document.querySelector(".rodape");

  if (!linha || !window.matchMedia) {
    return;
  }

  const menosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const relogio = window.gsap?.ticker;

  const debug = document.createElement("div");

  debug.className = natal ? "debug debug--natal" : "debug";
  debug.setAttribute("aria-hidden", "true");
  debug.dataset.pose = "";

  for (const [nome, pose] of Object.entries(POSES)) {
    debug.append(criarDesenho(nome, pose));
  }

  const balao = document.createElement("span");

  balao.className = "debug__balao";
  balao.textContent = "au!";
  debug.append(criarZ(), criarZ(), balao);
  document.body.append(debug);

  // Poeira e a lona que cai ficam numa camada logo abaixo dele
  const efeitos = document.createElement("div");

  efeitos.className = "debug-efeitos";
  efeitos.setAttribute("aria-hidden", "true");
  document.body.append(efeitos);

  const paraquedas = debug.querySelector(".debug__pose--paraquedas");
  const seguro = debug.querySelector(".debug__pose--seguro");


  /* Estado */

  let modo = "fora";             // fora | a-caminho | queda | pulo | pousado | seguro
  let px = 0;                    // posição na PÁGINA (não na tela): ele não segue a rolagem
  let py = 0;
  let vx = 0;
  let vy = 0;
  let olhando = 1;               // 1: para a direita, -1: para a esquerda
  let lugar = 0;                 // pousado: a quantos px do começo da linha ele está
  let aberto = false;            // paraquedas aberto?
  let comecoDoVoo = 0;
  let angulo = 0;                // balanço do corpo (embaixo da lona ou seguro pelo cangote)
  let giro = 0;
  let semente = sortear(0, 100); // cada descida com um vento diferente
  let pulo = null;               // solto abaixo da linha: o pulo de volta para cima dela

  let atividade = "";
  let fimDaAtividade = 0;
  let destino = 0;
  let ultimoXixi = -Infinity;
  let xixiNaArvore = false;      // indo até a árvore para fazer xixi nela
  let ultimaMexida = segundos();

  let ultimaRolagem = -Infinity;
  let mouseEmCima = false;
  let toque = null;              // dedo ou mouse segurando ele
  let xDoPonteiro = 0;           // para o balanço quando está seguro
  let velocidadeDoPonteiro = 0;

  let acordado = false;
  let pedido = 0;
  let despertador = 0;
  let conferida = 0;
  let chegada = 0;
  let anterior = segundos();

  const pocas = [];


  /* A linha antes dos créditos: onde ele mora */

  let recuo = 0;

  function medirRecuo() {
    // ele anda na mesma largura do texto dos créditos
    recuo = parseFloat(getComputedStyle(linha).paddingLeft) || 0;
  }

  // a linha na tela: { esq, dir, topo } (no Natal, ela acaba na árvore)
  function chao() {
    const caixa = linha.getBoundingClientRect();
    const esq = caixa.left + Math.max(recuo, MEIO_PE);
    const dir = Math.min(caixa.right - Math.max(recuo, MEIO_PE), natal ? natal.fimDaLinha() - MEIO_PE : Infinity);

    return { esq, dir: Math.max(esq, dir), topo: caixa.top };
  }

  // Onde as patas ficam no ponto x: em cima da linha ou da neve acumulada nela
  function pisoEm(x, topo = chao().topo) {
    if (!natal) {
      return topo;
    }

    return topo - Math.round((natal.altura(x - 3 * PIXEL) + natal.altura(x) + natal.altura(x + 3 * PIXEL)) / 3);
  }

  function linhaNaTela() {
    const { topo } = chao();

    return topo > 9 * PIXEL && topo < window.innerHeight - 4;
  }


  /* Rolagem: na primeira vez que você chega na última página, ele vem */

  function aoRolar() {
    ultimaRolagem = segundos();
    ultimaMexida = ultimaRolagem;

    // Carregado pelo mouse: continua embaixo do ponteiro enquanto a página rola
    if (modo === "seguro" && toque) {
      px = toque.cx + window.scrollX;
      py = toque.cy + 9 * PIXEL + window.scrollY;
    }

    // Você chegou e ele estava dormindo: acorda
    if (modo === "pousado" && atividade === "dormir" && linhaNaTela()) {
      comecar("olhar", ultimaRolagem, 2);
    }

    if (menosMovimento) {
      posicionarParado();
    } else {
      acordar();
    }

    clearTimeout(conferida);
    conferida = setTimeout(conferir, ROLAGEM_PAROU * 1000);
  }

  function conferir() {
    if (modo !== "fora" || document.hidden || !linhaNaTela()) {
      return;
    }

    if (menosMovimento) {
      modo = "pousado";
      atividade = "olhar";
      lugar = (chao().dir - chao().esq) * sortear(0.6, 0.85);
      posicionarParado();

      return;
    }

    // um instante depois de você parar, ele aparece lá no alto, já descendo
    modo = "a-caminho";
    chegada = setTimeout(chegar, 500);
  }

  function chegar() {
    if (modo !== "a-caminho") {
      return;
    }

    if (!linhaNaTela()) {
      modo = "fora";

      return;
    }

    const linhaAgora = chao();

    px = sortear(linhaAgora.esq, linhaAgora.dir) + window.scrollX;
    py = window.scrollY - 30;
    soltarDoAlto(260);
  }

  // Começa uma descida de paraquedas a partir de onde ele está
  function soltarDoAlto(velocidade = 0) {
    modo = "queda";
    aberto = false;
    vy = velocidade;
    vx = sortear(-20, 20);
    comecoDoVoo = segundos();
    semente = sortear(0, 100);
    acordar();
  }

  function abrirParaquedas() {
    aberto = true;
    giro += sortear(-1.2, 1.2);

    // a lona estoura de uma vez
    debug.classList.remove("debug--abriu");
    void debug.offsetWidth;
    debug.classList.add("debug--abriu");
  }

  function pousar(agora) {
    const linhaAgora = chao();

    if (modo === "queda" && aberto) {
      derrubarLona();
    }

    modo = "pousado";
    pulo = null;
    lugar = limitar(px - window.scrollX - linhaAgora.esq, 0, linhaAgora.dir - linhaAgora.esq);
    vx = 0;
    vy = 0;
    angulo = 0;
    giro = 0;
    olhando = linhaAgora.esq + lugar < window.innerWidth / 2 ? 1 : -1;
    comecar("pouso", agora, 0.35);

    const x = linhaAgora.esq + lugar;
    const y = pisoEm(x, linhaAgora.topo);

    if (!cairNaNeve(x, y, 5, 0.9)) {
      levantarPoeira(x, y);
    }

    // a "amassadinha" da chegada
    debug.classList.remove("debug--pousou");
    void debug.offsetWidth;
    debug.classList.add("debug--pousou");
  }

  function comecar(nome, agora, duracao = 0) {
    atividade = nome;
    fimDaAtividade = agora + duracao;
  }

  function proximaAtividade(agora) {
    const acabou = atividade;

    if (agora - ultimaMexida > SONO) {
      comecar("dormir", agora, Infinity);

      return;
    }

    const opcoes = [
      ["andar", 4],
      ["olhar", 2],
      ["cheirar", 1.5],
      ["abanar", 1.2],
      ["latir", 0.7],
      ["pulinho", 0.5],
      ["xixi", agora - ultimoXixi > INTERVALO_DO_XIXI ? 1 : 0],
    ].filter(([nome, peso]) => peso > 0 && (nome === "andar" || nome !== acabou));

    let sorte = sortear(0, opcoes.reduce((soma, [, peso]) => soma + peso, 0));
    const [escolha] = opcoes.find(([, peso]) => (sorte -= peso) < 0) ?? opcoes[0];
    const largura = chao().dir - chao().esq;

    if (escolha === "andar") {
      // anda um bom pedaço da linha, para um lado ou para o outro
      do {
        destino = sortear(0, largura);
      } while (largura > 120 && Math.abs(destino - lugar) < 60);

      comecar("andar", agora);
    } else if (escolha === "olhar") {
      comecar("olhar", agora, sortear(1.6, 3.4));
    } else if (escolha === "cheirar") {
      comecar("cheirar", agora, sortear(1.2, 2.2));
    } else if (escolha === "abanar") {
      comecar("abanar", agora, sortear(1.4, 2.6));
    } else if (escolha === "latir") {
      comecar("latir", agora, 1.2);
    } else if (escolha === "pulinho") {
      comecar("pulinho", agora, 0.45);
    } else if (natal && Math.random() < 0.6) {
      // no Natal, quase sempre vai fazer xixi na árvore
      xixiNaArvore = true;
      destino = largura;
      comecar("andar", agora);
    } else {
      fazerXixi(agora);
    }
  }

  function fazerXixi(agora) {
    ultimoXixi = agora;
    comecar("xixi", agora, 2.2);
    setTimeout(() => modo === "pousado" && atividade === "xixi" && fazerPoca(), 350);
  }


  /* Efeitos: quadradinhos que se mexem sozinhos e somem */

  function particula(classe, x, y, lado, quadros, duracao) {
    const ponto = document.createElement("span");

    if (!ponto.animate) {
      return;
    }

    ponto.className = classe;
    ponto.style.left = `${Math.round(x - lado / 2)}px`;
    ponto.style.top = `${Math.round(y - lado)}px`;
    ponto.style.width = `${lado}px`;
    ponto.style.height = `${lado}px`;
    efeitos.append(ponto);
    ponto.animate(quadros, { duration: duracao, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)", fill: "both" })
      .onfinish = () => ponto.remove();
  }

  // Poeira: sobe dos dois lados das patas quando ele chega no chão
  function levantarPoeira(x, y, forca = 1, classe = "debug-poeira") {
    for (const lado of [-1, 1]) {
      for (let i = 0; i < 4; i += 1) {
        particula(classe, x + lado * (3 + i * 2) * PIXEL, y, (i < 2 ? 2 : 1) * PIXEL, [
          { transform: "translate(0, 0)", opacity: 0.9 },
          { transform: `translate(${lado * (10 + i * 7) * forca}px, ${-(4 + i * 3) * forca}px)`, opacity: 0 },
        ], 480 + i * 100);
      }
    }
  }

  // A lona do paraquedas murcha e cai para o lado depois do pouso
  const desenhoDaLona = desenharCamada({ ...POSES.paraquedas.camadas[0], classe: "" });

  function derrubarLona() {
    const lona = criarSvg("debug-lona", 16, 10);

    if (!lona.animate) {
      return;
    }

    const lado = Math.sign(vx) || (Math.random() < 0.5 ? -1 : 1);

    lona.style.left = `${Math.round(px - window.scrollX - 8 * PIXEL)}px`;
    lona.style.top = `${Math.round(py - window.scrollY - 18 * PIXEL)}px`;
    lona.style.width = `${16 * PIXEL}px`;
    lona.style.height = `${10 * PIXEL}px`;
    lona.innerHTML = desenhoDaLona;
    efeitos.append(lona);
    lona.animate([
      { transform: `rotate(${((angulo * 180) / Math.PI).toFixed(1)}deg)`, opacity: 1 },
      { transform: `translate(${lado * 10}px, ${10 * PIXEL}px) rotate(${lado * 70}deg) scale(0.9, 0.5)`, opacity: 0.9, offset: 0.7 },
      { transform: `translate(${lado * 14}px, ${13 * PIXEL}px) rotate(${lado * 90}deg) scale(0.9, 0.3)`, opacity: 0 },
    ], { duration: 650, easing: "cubic-bezier(0.5, 0, 0.8, 0.6)", fill: "both" }).onfinish = () => lona.remove();
  }


  // Caiu na neve: abre um buraco embaixo dele e a neve espirra, mais alto e mais longe que a poeira
  function cairNaNeve(x, y, raio, fundo) {
    const tirada = natal ? natal.afundar(x, raio, fundo) : 0;

    if (tirada < 3) {
      return false;
    }

    const forca = Math.min(1.6, 0.6 + tirada / 40);

    levantarPoeira(x, y, forca, "debug-neve");

    // uns flocos sobem e caem de volta
    for (let i = 0; i < Math.min(10, Math.round(tirada / 6)); i += 1) {
      const lado = i % 2 ? 1 : -1;
      const longe = lado * sortear(8, 26) * forca;
      const alto = sortear(10, 26) * forca;

      particula("debug-neve", x + lado * sortear(0, 4) * PIXEL, y, PIXEL, [
        { transform: "translate(0, 0)", opacity: 1 },
        { transform: `translate(${longe * 0.6}px, ${-alto}px)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${longe}px, ${-alto * 0.2}px)`, opacity: 0 },
      ], sortear(500, 800));
    }

    return true;
  }


  /* Xixi: uma pocinha amarela na linha que escorre, pinga e some sozinha */

  function fazerPoca() {
    const linhaAgora = chao();
    const largura = linhaAgora.dir - linhaAgora.esq;
    const poca = document.createElement("div");

    // sai de baixo da barriga, perto das patas de trás, e o fio escorre pela ponta de trás
    poca.className = "debug-poca";
    poca.setAttribute("aria-hidden", "true");
    poca.style.setProperty("--fio", `${Math.round(sortear(2, 5)) * PIXEL}px`);
    poca.style.setProperty("--ponta", `${olhando > 0 ? -3 * PIXEL : 2 * PIXEL}px`);
    poca.innerHTML = '<span class="debug-poca__poca"></span><span class="debug-poca__fio"></span>'
      + '<span class="debug-poca__gota"></span>'.repeat(3);
    document.body.append(poca);

    pocas.push({ elemento: poca, lugar: limitar(lugar - olhando * 3.5 * PIXEL, 0, largura) });
    setTimeout(() => {
      const posicao = pocas.findIndex((item) => item.elemento === poca);

      poca.remove();

      if (posicao >= 0) {
        pocas.splice(posicao, 1);
      }
    }, 5600);

    acordar();
  }

  function posicionarPocas() {
    if (!pocas.length) {
      return;
    }

    const linhaAgora = chao();

    for (const poca of pocas) {
      const x = linhaAgora.esq + poca.lugar;

      poca.elemento.style.transform = `translate(${Math.round(x)}px, ${Math.round(pisoEm(x, linhaAgora.topo))}px)`;
    }
  }


  /* Cada quadro */

  function quadro() {
    const agora = segundos();
    const dt = Math.min(0.05, agora - anterior);

    anterior = agora;

    try {
      if (modo === "pousado") {
        quadroPousado(agora, dt);
      } else if (modo === "seguro") {
        quadroSeguro(dt);
      } else if (modo === "queda") {
        quadroQueda(agora, dt);
      } else if (modo === "pulo") {
        quadroPulo(agora);
      }

      desenhar(agora);
      posicionarPocas();
    } catch (erro) {
      // Se algo der errado, o Debug some em silêncio e a página segue normal
      modo = "erro";
      debug.remove();
      efeitos.remove();
      dormir();
      console.error(erro);

      return;
    }

    if (!precisaDeQuadro(agora)) {
      dormir();

      if (modo === "pousado" && atividade !== "andar" && Number.isFinite(fimDaAtividade)
        && !(mouseEmCima && agora >= fimDaAtividade)) {
        despertador = setTimeout(acordar, Math.max(0, fimDaAtividade - agora) * 1000 + 30);
      }
    }
  }

  function quadroPousado(agora, dt) {
    const linhaAgora = chao();
    const largura = linhaAgora.dir - linhaAgora.esq;

    if (atividade === "andar" && !mouseEmCima) {
      const passo = PASSO * dt;

      destino = limitar(destino, 0, largura);

      if (Math.abs(destino - lugar) <= passo) {
        lugar = destino;

        if (xixiNaArvore) {
          // chegou na árvore: vira de costas para ela e levanta a perninha
          xixiNaArvore = false;
          olhando = -1;
          fazerXixi(agora);
        } else {
          proximaAtividade(agora);
        }
      } else {
        olhando = Math.sign(destino - lugar);
        lugar += olhando * passo;
      }
    } else if (atividade === "pulinho" && agora >= fimDaAtividade) {
      const x = linhaAgora.esq + lugar;
      const y = pisoEm(x, linhaAgora.topo);

      if (!cairNaNeve(x, y, 3, 0.5)) {
        levantarPoeira(x, y, 0.5);
      }

      comecar("olhar", agora, sortear(1.2, 2));
    } else if (atividade !== "dormir" && atividade !== "andar" && agora >= fimDaAtividade && !mouseEmCima) {
      proximaAtividade(agora);
    }

    // a tela pode ter mudado de largura: ele não fica fora da linha
    lugar = limitar(lugar, 0, largura);

    let altura = 0;

    if (atividade === "pulinho") {
      const parte = limitar(1 - (fimDaAtividade - agora) / 0.45, 0, 1);

      altura = 6 * PIXEL * 4 * parte * (1 - parte);
    }

    px = linhaAgora.esq + lugar + window.scrollX;
    py = pisoEm(linhaAgora.esq + lugar, linhaAgora.topo) - altura + window.scrollY;
  }

  // Seguro pelo cangote: o corpo balança para o lado contrário do movimento e volta.
  // Perto da borda de cima ou de baixo da tela, a página rola, para dar para levar ele longe.
  function quadroSeguro(dt) {
    const velocidade = (px - xDoPonteiro) / Math.max(dt, 0.001);
    const empurrao = (velocidade - velocidadeDoPonteiro) / Math.max(dt, 0.001);

    xDoPonteiro = px;
    velocidadeDoPonteiro = velocidade;
    giro += (-14 * Math.sin(angulo) - 2.2 * giro - limitar(empurrao, -6000, 6000) * 0.0012) * dt;
    angulo = limitar(angulo + giro * dt, -0.7, 0.7);

    if (!toque) {
      return;
    }

    const altura = window.innerHeight;
    const forca = toque.cy < BORDA ? toque.cy - BORDA : toque.cy > altura - BORDA ? toque.cy - (altura - BORDA) : 0;

    // quanto mais tempo na borda, mais rápido a página rola (até 3 vezes)
    toque.naBorda = forca ? (toque.naBorda ?? 0) + dt : 0;

    if (forca) {
      rolarPagina(forca * 14 * (1 + Math.min(2, toque.naBorda * 0.8)) * dt);
    }
  }

  function rolarPagina(quanto) {
    const alvo = limitar(window.scrollY + quanto, 0, document.documentElement.scrollHeight - window.innerHeight);

    if (rolagem) {
      rolagem.scrollTo(alvo, { immediate: true });
    } else {
      window.scrollTo(window.scrollX, alvo);
    }
  }

  // Paraquedas: cai um pouquinho, a lona abre com um tranco e ele desce balançando com o vento.
  // Longe da linha, desce mais rápido; chegando perto, devagar.
  function quadroQueda(agora, dt) {
    const linhaAgora = chao();
    const linhaNaPagina = pisoEm(px - window.scrollX, linhaAgora.topo) + window.scrollY;
    const falta = linhaNaPagina - py;

    if (falta < -2) {
      // ficou abaixo da linha (solto lá embaixo): pula de volta para cima dela
      comecarPulo(agora);

      return;
    }

    if (!aberto) {
      vy = Math.min(vy + 1200 * dt, 620);

      if (agora - comecoDoVoo > 0.22 && falta > 60) {
        abrirParaquedas();
      }
    } else {
      const final = limitar(falta * 0.5, 70, 650);

      vy += (final - vy) * (1 - Math.exp(-2.5 * dt));
    }

    // o vento vem em rajadas suaves, diferentes a cada descida
    const vento = Math.sin(agora * 0.8 + semente) * 14 + Math.sin(agora * 2.1 + semente * 2) * 6;
    const xNaTela = px - window.scrollX;
    let vxDesejada = aberto ? vento * 0.6 : vx;

    // chegando perto, se estiver fora da largura da linha, vai entrando nela
    if (aberto && falta < 400) {
      const dentro = limitar(xNaTela, linhaAgora.esq, linhaAgora.dir);

      vxDesejada += limitar((dentro - xNaTela) / Math.max(falta / Math.max(vy, 40), 0.5), -90, 90);
    }

    const vxAntes = vx;

    vx += (vxDesejada - vx) * (1 - Math.exp(-1.8 * dt));

    // o corpo balança embaixo da lona, empurrado pelas mudanças de rumo (um pêndulo)
    if (aberto) {
      const empurrao = (vx - vxAntes) / Math.max(dt, 0.001);

      giro += (-10 * Math.sin(angulo) - 1.4 * giro - empurrao * 0.012 + Math.sin(agora * 1.3 + semente) * 0.6) * dt;
      angulo = limitar(angulo + giro * dt, -0.4, 0.4);
    }

    px += vx * dt;
    py += vy * dt;

    // não sai pelos lados da tela
    px = limitar(px - window.scrollX, 8 * PIXEL, window.innerWidth - 8 * PIXEL) + window.scrollX;

    if (py >= linhaNaPagina) {
      py = linhaNaPagina;
      pousar(agora);
    }
  }

  // Solto abaixo da linha: um pulo em arco de volta para cima dela
  function comecarPulo(agora) {
    const linhaAgora = chao();
    const destinoX = limitar(px - window.scrollX, linhaAgora.esq, linhaAgora.dir) + window.scrollX;

    pulo = {
      inicio: agora,
      duracao: 0.55,
      x0: px,
      y0: py,
      x1: destinoX,
      altura: Math.max(0, py - (linhaAgora.topo + window.scrollY)) + 12 * PIXEL,
    };
    olhando = Math.sign(destinoX - px) || olhando;
    modo = "pulo";
  }

  function quadroPulo(agora) {
    const linhaNaPagina = pisoEm(px - window.scrollX) + window.scrollY;
    const parte = limitar((agora - pulo.inicio) / pulo.duracao, 0, 1);

    px = pulo.x0 + (pulo.x1 - pulo.x0) * parte;
    py = pulo.y0 + (linhaNaPagina - pulo.y0) * parte - pulo.altura * 4 * parte * (1 - parte);

    if (parte >= 1) {
      py = linhaNaPagina;
      pousar(agora);
    }
  }

  function precisaDeQuadro(agora) {
    if (modo === "queda" || modo === "pulo" || modo === "seguro") {
      return true;
    }

    if (modo !== "pousado") {
      return false;
    }

    return agora - ultimaRolagem < 0.6
      || (atividade === "andar" && !mouseEmCima)
      || atividade === "pulinho"
      || atividade === "pouso";
  }


  /* Desenho na tela */

  let poseNaTela = "";

  function poseAtual() {
    if (modo === "fora" || modo === "a-caminho") {
      return "";
    }

    if (modo === "queda") {
      return aberto ? "paraquedas" : "seguro";
    }

    if (modo === "pulo" || modo === "seguro") {
      return "seguro";
    }

    if (mouseEmCima && atividade !== "pulinho") {
      return "frente";
    }

    return {
      andar: "lado",
      abanar: "lado",
      cheirar: "cheirar",
      xixi: "xixi",
      dormir: "deitado",
    }[atividade] ?? "frente";
  }

  // Só escreve no elemento o que mudou
  function marcar(nome, valor) {
    if (valor === null) {
      if (nome in debug.dataset) {
        delete debug.dataset[nome];
      }
    } else if (debug.dataset[nome] !== String(valor)) {
      debug.dataset[nome] = valor;
    }
  }

  function desenhar(agora) {
    const pose = poseAtual();

    if (pose !== poseNaTela) {
      debug.dataset.pose = pose;
      poseNaTela = pose;
    }

    marcar("olhando", olhando);
    marcar("passo", pose === "lado" && atividade === "andar" && !mouseEmCima ? Math.floor(agora * 6) % 2 : 0);
    marcar("abanando", pose === "lado" && atividade === "abanar" ? "" : null);
    marcar("latindo", pose === "frente" && atividade === "latir" && !mouseEmCima ? "" : null);
    debug.style.transform = `translate(${Math.round(px - window.scrollX)}px, ${Math.round(py - window.scrollY)}px)`;

    const graus = `rotate(${((angulo * 180) / Math.PI).toFixed(2)}deg)`;

    paraquedas.style.transform = pose === "paraquedas" ? graus : "";
    seguro.style.transform = modo === "seguro" ? graus : "";
  }


  /* Relógio: só roda quando tem algo se mexendo */

  function rodarSozinho() {
    pedido = requestAnimationFrame(rodarSozinho);
    quadro();
  }

  function acordar() {
    clearTimeout(despertador);

    if (acordado || menosMovimento || modo === "fora" || modo === "a-caminho" || modo === "erro") {
      return;
    }

    acordado = true;
    anterior = segundos();

    // Com o GSAP, ele anda junto com a rolagem suave (no mesmo quadro, sem atraso)
    if (relogio) {
      relogio.add(quadro);
    } else {
      pedido = requestAnimationFrame(rodarSozinho);
    }
  }

  function dormir() {
    acordado = false;

    if (relogio) {
      relogio.remove(quadro);
    } else {
      cancelAnimationFrame(pedido);
    }
  }


  /* Mouse e dedo */

  function ponteiroNele(evento) {
    return evento.target instanceof Element && evento.target.closest(".debug__pose");
  }

  debug.addEventListener("pointerover", (evento) => {
    if (evento.pointerType === "mouse" && ponteiroNele(evento)) {
      mouseEmCima = true;
      ultimaMexida = segundos();

      if (atividade === "dormir") {
        comecar("olhar", segundos(), 2);
      }

      acordar();
    }
  });

  debug.addEventListener("pointerout", (evento) => {
    if (evento.pointerType === "mouse" && !debug.contains(evento.relatedTarget)) {
      mouseEmCima = false;
      acordar();
    }
  });

  debug.addEventListener("pointerdown", (evento) => {
    if (!ponteiroNele(evento) || menosMovimento || evento.button > 0) {
      return;
    }

    evento.preventDefault();
    toque = { id: evento.pointerId, x: evento.clientX, y: evento.clientY, cx: evento.clientX, cy: evento.clientY, arrastando: false };
    ultimaMexida = segundos();
  });

  window.addEventListener("pointermove", (evento) => {
    if (!toque || evento.pointerId !== toque.id) {
      return;
    }

    // o ponteiro fica no alto da cabeça (seguro pelo cangote), e ele não sai da tela
    toque.cx = limitar(evento.clientX, MEIO_PE * 2, window.innerWidth - MEIO_PE * 2);
    toque.cy = limitar(evento.clientY, 0, window.innerHeight - 9 * PIXEL);

    if (!toque.arrastando && Math.hypot(evento.clientX - toque.x, evento.clientY - toque.y) > 5) {
      toque.arrastando = true;
      clearTimeout(chegada);
      modo = "seguro";
      atividade = "";
      xixiNaArvore = false;
      pulo = null;
      angulo = 0;
      giro = 0;
      xDoPonteiro = toque.cx + window.scrollX;
      velocidadeDoPonteiro = 0;
      debug.classList.remove("debug--pousou");
      acordar();
    }

    if (toque.arrastando) {
      px = toque.cx + window.scrollX;
      py = toque.cy + 9 * PIXEL + window.scrollY;
      ultimaMexida = segundos();
    }
  });

  function soltar(evento) {
    if (!toque || evento.pointerId !== toque.id) {
      return;
    }

    const arrastou = toque.arrastando;

    toque = null;
    ultimaMexida = segundos();

    if (arrastou) {
      // de onde for solto, ele volta de paraquedas para a linha (ou pula, se ficou abaixo dela)
      giro *= 0.5;
      soltarDoAlto(0);
    } else if (modo === "pousado" && evento.type === "pointerup") {
      // um toque rápido: ele dá um pulinho (e acorda, se estava dormindo)
      comecar("pulinho", segundos(), 0.45);
    }

    acordar();
  }

  window.addEventListener("pointerup", soltar);
  window.addEventListener("pointercancel", soltar);


  /* Menos movimento: sem voos, ele só fica sentado na linha */

  function posicionarParado() {
    if (modo !== "pousado") {
      return;
    }

    const linhaAgora = chao();

    px = linhaAgora.esq + limitar(lugar, 0, linhaAgora.dir - linhaAgora.esq) + window.scrollX;
    py = pisoEm(px - window.scrollX, linhaAgora.topo) + window.scrollY;
    debug.classList.add("debug--parado");
    desenhar(0);
  }


  /* Começo: espera a tela de carregamento sair */

  function comecarAOuvir() {
    medirRecuo();
    window.addEventListener("scroll", aoRolar, { passive: true });
    window.addEventListener("resize", () => {
      medirRecuo();

      if (menosMovimento) {
        posicionarParado();
      } else {
        acordar();
      }

      clearTimeout(conferida);
      conferida = setTimeout(conferir, ROLAGEM_PAROU * 1000);
    }, { passive: true });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        conferir();
      }
    });

    // a neve engrossou embaixo dele: ele sobe junto, em vez de ficar enterrado
    natal?.aoMudar(() => (menosMovimento ? posicionarParado() : acordar()));

    // se a página já abriu lá embaixo, ele vem
    conferir();
  }

  carregamento.aoAbrir(() => setTimeout(comecarAOuvir, 600));
}
