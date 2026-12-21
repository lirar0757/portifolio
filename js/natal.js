/* ==========================================================
   Natal

   De 1º de dezembro a 6 de janeiro (Dia de Reis), a última
   página ganha neve: os flocos começam fracos, engrossam, caem
   atrás do texto e se acumulam em cima da linha antes dos
   créditos, que vai ficando branca. Uma árvore de Natal de pixel,
   com luzinhas piscando e um presente embaixo, fica encostada na
   parede da direita; embaixo dela não acumula neve (os galhos
   seguram), então o presente e o tronco ficam sempre à mostra. O Debug ganha um gorro de Papai Noel, anda
   por cima da neve e, de vez em quando, vai fazer xixi na árvore
   (ver mascote.js). Vez ou outra, bem discreta, a silhueta do
   Papai Noel no trenó com as renas atravessa o céu na diagonal,
   atrás de tudo, deixando cair uns presentes que somem no ar.

   Para ver fora de época, abra o site com ?natal no endereço
   (e ?natal=nao para desligar mesmo em dezembro).

   Quem pediu menos movimento vê a linha já coberta de neve,
   sem flocos caindo nem trenó passando, e as luzinhas da árvore
   acesas, sem piscar.
   ========================================================== */

const PIXEL = 3;                 // a neve é de pixel, como o Debug
const MAIS_ALTA = 4 * PIXEL;     // a neve acumulada chega a 12px, no máximo
const COMECO = 5;                // segundos até a neve chegar à força total
const COR = "#EEEAF7";


/* ---------- É época de Natal? ---------- */

export function ehNatal(hoje = new Date()) {
  const pedido = new URLSearchParams(window.location.search).get("natal");

  if (pedido !== null) {
    return pedido !== "nao" && pedido !== "0";
  }

  return hoje.getMonth() === 11 || (hoje.getMonth() === 0 && hoje.getDate() <= 6);
}


/* ---------- A árvore de Natal ----------

   Desenhada como o Debug: cada letra é uma cor (as cores ficam no
   CSS) e "." é vazio. y amarelo (a estrela e o laço do presente),
   g e G os dois verdes, w neve, m tronco, v vermelho (o presente).
   As luzinhas ficam por cima, em três grupos que piscam cada um
   no seu ritmo. */

const ARVORE = [
  "............y............",
  "............y............",
  "..........yyyyy..........",
  "...........yyy...........",
  "...........y.y...........",
  "...........www...........",
  "..........gggGG..........",
  ".........ggggGGG.........",
  "........wggggGGGw........",
  ".........ggwwwGG.........",
  "........gggggGGGG........",
  ".......ggggggGGGGG.......",
  "......wwgggggGGGGGw......",
  ".......ggggwwwGGGG.......",
  "......gggggggGGGGGG......",
  ".....ggggggggGGGGGGG.....",
  "....wwgggggggGGGGGGGw....",
  ".....ggggggwwwGGGGGG.....",
  "....gggggggggGGGGGGGG....",
  "...ggggggggggGGGGGGGGG...",
  "..wwgggggggggGGGGGGGGGw..",
  "...ggggggggwwwGGGGGGGG...",
  "..gggggggggggGGGGGyyGGG..",
  ".ggggggggggggGGGvvyyvvGG.",
  "wwgggggggggggGGGvvyyvvGGw",
  "...........mmm..yyyyyy...",
  "...........mmm..vvyyvv...",
  "...........mmm..vvyyvv...",
];

const ESTRELA = 5; // as primeiras linhas são a estrela, que brilha

const LUZES = {
  vermelha: [[11, 7], [15, 11], [8, 15], [17, 19], [5, 23], [14, 21]],
  azul: [[13, 9], [9, 13], [16, 16], [6, 20], [10, 23]],
  amarela: [[10, 10], [14, 14], [11, 18], [18, 21], [3, 24]],
};

function retangulos(linhas, primeira = 0) {
  let svg = "";

  linhas.forEach((linha, y) => {
    for (let x = 0; x < linha.length;) {
      let fim = x + 1;

      while (linha[fim] === linha[x]) {
        fim += 1;
      }

      if (linha[x] !== ".") {
        svg += `<rect class="${linha[x]}" x="${x}" y="${y + primeira}" width="${fim - x}" height="1"/>`;
      }

      x = fim;
    }
  });

  return svg;
}

function montarArvore(rodape) {
  const arvore = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const largura = ARVORE[0].length;
  const luzes = Object.entries(LUZES).map(([cor, pontos]) => `<g class="arvore__luz arvore__luz--${cor}">${
    pontos.map(([x, y]) => `<rect x="${x}" y="${y}" width="1" height="1"/>`).join("")}</g>`);

  arvore.setAttribute("class", "arvore");
  arvore.setAttribute("viewBox", `0 0 ${largura} ${ARVORE.length}`);
  arvore.setAttribute("shape-rendering", "crispEdges");
  arvore.setAttribute("aria-hidden", "true");
  arvore.style.width = `${largura * PIXEL}px`;
  arvore.style.height = `${ARVORE.length * PIXEL}px`;
  arvore.innerHTML = `<g class="arvore__estrela">${retangulos(ARVORE.slice(0, ESTRELA))}</g>`
    + retangulos(ARVORE.slice(ESTRELA), ESTRELA) + luzes.join("");
  rodape.append(arvore);

  return arvore;
}


/* ---------- O trenó do Papai Noel (só a silhueta) ----------

   O trenó com o saco de presentes e o Papai Noel vai atrás, e as
   quatro renas puxam na frente, galopando (dois desenhos de pernas). */

const RENA = [
  "............x.x.",
  ".............xx.",
  "..........x.xxx.",
  "...........xxxxx",
  "..x.......xxx...",
  "..xxxxxxxxxxx...",
  "...xxxxxxxxxx...",
  "...xxxxxxxxx....",
];

const PERNAS = [
  ["..x.x.....x.x...", ".x...x...x...x..", "x.....x.x.....x."],
  ["...xx.....xx....", "...x.x...x.x....", "...x..x.x..x...."],
];

const TRENO = [
  "..........xx.............",
  "...........xxx...........",
  "....x.......xxxx.........",
  "...xxx.....xxxxx.........",
  "..xxxxx....xxxxx.........",
  ".xxxxxxx..xxxxxxx........",
  ".xxxxxxx.xxxxxxxxxxxxx...",
  ".xxxxxxx.xxxxxxxxx....xx.",
  "xxxxxxxxxxxxxxxxxxxxxxxx.",
  "xxxxxxxxxxxxxxxxxxxxxxx..",
  ".xxxxxxxxxxxxxxxxxxxxx...",
  "..xxxxxxxxxxxxxxxxxxx....",
  "...x.......x.......x.....",
  "x..x.......x.......x...x.",
  ".xxxxxxxxxxxxxxxxxxxxxxx.",
];

// um presente que cai do saco (com laço em cima)
const PRESENTE = [
  ".x.x.",
  "..x..",
  "xxxxx",
  "xxxxx",
  "xxxxx",
];

const PIXEL_DO_TRENO = 2;                     // está longe: pixels menores
const COR_DO_TRENO = "rgba(238, 234, 247, 0.1)"; // uma sombra clarinha no céu escuro
const LARGURA_DO_TRENO = 25 + 3 + 4 * 17;
const ALTURA_DO_TRENO = 15;

// Monta um dos dois quadros do galope: quais pixels são silhueta
function quadroDoTreno(galope) {
  const grade = Array.from({ length: ALTURA_DO_TRENO }, () => new Array(LARGURA_DO_TRENO).fill(false));
  const pintar = (linhas, x0, y0) => linhas.forEach((linha, y) => {
    [...linha].forEach((letra, x) => {
      if (letra === "x" && grade[y0 + y]) {
        grade[y0 + y][x0 + x] = true;
      }
    });
  });

  pintar(TRENO, 0, 0);

  for (let rena = 0; rena < 4; rena += 1) {
    const passo = (rena + galope) % 2;
    const x = 28 + rena * 17;
    const y = 3 - passo;            // a rena que encolhe as pernas sobe um pouquinho

    pintar([...RENA, ...PERNAS[passo]], x, y);
  }

  // as rédeas: da mão do Papai Noel até a última rena, passando pelas outras
  for (let x = 22; x < 28 + 3 * 17 + 3; x += 1) {
    const y = x < 31 ? 6 : (Math.floor((x - 28) / 17) + galope) % 2 === 0 ? 8 : 7;

    grade[y][x] = true;
  }

  return grade;
}


/* ---------- Natal na última página ----------

   Põe a árvore e a neve e devolve o que o Debug precisa saber:
   { altura(x), afundar(x, raio, fundo), aoMudar(acao), fimDaLinha() }:
   quanto de neve há em cima da linha no ponto x da tela (em px);
   o buraco que ele faz quando cai na neve; um aviso para quando a
   neve acumulada muda; e onde a linha livre acaba (na árvore). */

export function iniciarNatal() {
  const secao = document.querySelector(".contato");
  const rodape = document.querySelector(".rodape");

  if (!secao || !rodape) {
    return null;
  }

  const arvore = montarArvore(rodape);
  const neve = "IntersectionObserver" in window ? iniciarNeve(secao, rodape, arvore) : null;

  // a árvore fica na frente da neve acumulada: nada cobre ela nem o presente
  rodape.append(arvore);

  return {
    altura: (x) => (neve ? neve.altura(x) : 0),
    afundar: (x, raio, fundo) => (neve ? neve.afundar(x, raio, fundo) : 0),
    aoMudar: (acao) => neve?.aoMudar(acao),
    fimDaLinha: () => arvore.getBoundingClientRect().left,
  };
}


/* ---------- Neve ---------- */

function iniciarNeve(secao, rodape, arvore) {
  const menosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const relogio = window.gsap?.ticker;
  const aleatorio = (minimo, maximo) => minimo + Math.random() * (maximo - minimo);
  const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));

  // Os flocos ficam numa tela fixa, atrás do conteúdo
  const ceu = document.createElement("canvas");

  ceu.className = "neve";
  ceu.setAttribute("aria-hidden", "true");

  // A neve acumulada fica numa faixa presa em cima da linha (rola junto com a página)
  const chao = document.createElement("canvas");

  chao.className = "neve__chao";
  chao.setAttribute("aria-hidden", "true");
  chao.style.height = `${MAIS_ALTA}px`;
  chao.style.top = `${-MAIS_ALTA}px`;

  document.body.append(ceu);
  rodape.append(chao);

  const pincelDoCeu = ceu.getContext("2d");
  const pincelDoChao = chao.getContext("2d");

  if (!pincelDoCeu || !pincelDoChao) {
    ceu.remove();
    chao.remove();

    return null;
  }


  /* Estado */

  let monte = new Float32Array(0); // quanta neve caiu em cada coluna de 3px da linha
  let forca = 0;                   // 0 a 1: a neve começa fraca e engrossa
  let largura = 0;
  let altura = 0;
  let escala = 1;
  let ativa = false;
  let acordada = false;
  let pedido = 0;
  let anterior = 0;
  let chaoMudou = true;
  let abrigo = Infinity;           // a partir desta coluna, embaixo da árvore: ali não acumula neve
  let nevando = 0;                 // segundos de neve com a última página na tela
  let proximoTreno = 8;            // quando o trenó passa (em segundos de neve)
  let treno = null;                // a passagem do trenó: { comeco, duracao, sentido, y }
  let desenhosDoTreno = [];        // os dois quadros do galope, já desenhados
  let desenhoDoPresente = null;
  let proximoPresente = 0;
  const presentes = [];            // presentes que caíram do trenó e vão sumindo
  const flocos = [];
  const avisos = [];


  /* Tamanhos */

  function medir() {
    escala = Math.min(window.devicePixelRatio || 1, 2);
    largura = window.innerWidth;
    altura = window.innerHeight;
    ceu.width = Math.round(largura * escala);
    ceu.height = Math.round(altura * escala);

    const larguraDoChao = rodape.clientWidth;
    const colunas = Math.ceil(larguraDoChao / PIXEL);

    chao.width = Math.round(larguraDoChao * escala);
    chao.height = Math.round(MAIS_ALTA * escala);

    // a neve pode chegar só até a ponta dos galhos de baixo
    abrigo = Math.floor((arvore.getBoundingClientRect().left - rodape.getBoundingClientRect().left) / PIXEL) + 2;

    // o trenó (nos dois quadros do galope) e o presente são desenhados uma vez só
    const desenharSilhueta = (grade) => {
      const tela = document.createElement("canvas");
      const pincel = tela.getContext("2d");
      const tamanho = PIXEL_DO_TRENO * escala;

      tela.width = Math.ceil(grade[0].length * tamanho);
      tela.height = Math.ceil(grade.length * tamanho);
      pincel.fillStyle = COR_DO_TRENO;
      grade.forEach((linha, y) => linha.forEach((cheio, x) => {
        if (cheio) {
          pincel.fillRect(Math.round(x * tamanho), Math.round(y * tamanho), Math.ceil(tamanho), Math.ceil(tamanho));
        }
      }));

      return tela;
    };

    desenhosDoTreno = [0, 1].map((galope) => desenharSilhueta(quadroDoTreno(galope)));
    desenhoDoPresente = desenharSilhueta(PRESENTE.map((linha) => [...linha].map((letra) => letra === "x")));

    // a neve que já caiu continua lá
    if (colunas !== monte.length) {
      const novo = new Float32Array(colunas);

      novo.set(monte.subarray(0, Math.min(colunas, monte.length)));
      monte = novo;
    }

    chaoMudou = true;
  }

  // Altura desenhada da coluna (inclui o 1px que cobre a própria linha):
  // os primeiros flocos só branqueiam a linha; depois a neve cresce de 3 em 3px
  function alturaDaColuna(coluna) {
    const neve = coluna < abrigo ? monte[coluna] || 0 : 0;

    if (neve < 1) {
      return 0;
    }

    return neve < PIXEL ? Math.floor(neve) : Math.min(MAIS_ALTA, Math.floor(neve / PIXEL) * PIXEL);
  }

  function colunaEm(x) {
    return Math.floor((x - rodape.getBoundingClientRect().left) / PIXEL);
  }

  // Quanto de neve há em cima da linha no ponto x da tela
  function alturaEm(x) {
    const coluna = colunaEm(x);

    if (coluna < 0 || coluna >= monte.length) {
      return 0;
    }

    return Math.max(0, alturaDaColuna(coluna) - 1);
  }

  // Algo caiu na neve no ponto x: abre um buraco, mais fundo no meio, e a neve
  // tirada dali vai para as beiradas. Devolve quanto de neve saiu do lugar.
  function afundar(x, raio = 5, fundo = 1) {
    const centro = colunaEm(x);
    let tirada = 0;

    for (let lado = -raio; lado <= raio; lado += 1) {
      const i = centro + lado;

      if (i >= 0 && i < monte.length) {
        const antes = monte[i];

        monte[i] *= 1 - fundo * (1 - Math.abs(lado) / (raio + 1));
        tirada += antes - monte[i];
      }
    }

    // uma parte forma as beiradas do buraco; o resto espirra para longe
    for (const lado of [-1, 1]) {
      [[raio + 1, 0.22], [raio + 2, 0.12]].forEach(([distancia, parte]) => {
        const i = centro + lado * distancia;

        if (i >= 0 && i < Math.min(monte.length, abrigo)) {
          monte[i] = Math.min(MAIS_ALTA + 1, monte[i] + tirada * parte);
        }
      });
    }

    desenharChao();

    return tirada;
  }


  /* Flocos */

  function novoFloco(floco = {}) {
    const tamanho = Math.random() < 0.6 ? 2 : Math.random() < 0.75 ? 3 : 4;
    const caixa = secao.getBoundingClientRect();

    floco.tamanho = tamanho;
    floco.base = aleatorio(0, largura);
    // nasce logo acima da parte visível da seção (ou do alto dela)
    floco.y = Math.max(0, -caixa.top) - aleatorio(4, 60);
    floco.velocidade = 16 + tamanho * 9 + aleatorio(0, 10);
    floco.balanco = aleatorio(6, 18);
    floco.ritmo = aleatorio(0.4, 1);
    floco.fase = aleatorio(0, Math.PI * 2);
    floco.brilho = 0.35 + tamanho * 0.15 + aleatorio(0, 0.15);

    return floco;
  }

  // Um floco que chega no chão engrossa o monte ali (e um pouco dos lados)
  function acumular(x) {
    const coluna = Math.floor((x - rodape.getBoundingClientRect().left) / PIXEL);

    // caiu nos galhos da árvore (ou fora da linha): não acumula
    const fim = Math.min(monte.length, abrigo);

    if (coluna < 0 || coluna >= fim) {
      return;
    }

    const teto = MAIS_ALTA + 1;

    [[0, 3], [-1, 2], [1, 2], [-2, 1.5], [2, 1.5], [-3, 1], [3, 1], [-4, 0.5], [4, 0.5]].forEach(([lado, quanto]) => {
      const i = coluna + lado;

      if (i >= 0 && i < fim) {
        monte[i] = Math.min(teto, monte[i] + quanto);
      }
    });

    // neve não fica em pé: o que sobra escorrega para os lados
    for (let i = Math.max(1, coluna - 3); i < Math.min(fim - 1, coluna + 4); i += 1) {
      for (const vizinha of [i - 1, i + 1]) {
        const sobra = monte[i] - monte[vizinha] - 2 * PIXEL;

        if (sobra > 0) {
          monte[i] -= sobra / 2;
          monte[vizinha] += sobra / 2;
        }
      }
    }

    chaoMudou = true;
  }


  /* Desenho */

  function desenharChao() {
    pincelDoChao.setTransform(escala, 0, 0, escala, 0, 0);
    pincelDoChao.clearRect(0, 0, chao.width, chao.height);
    pincelDoChao.fillStyle = COR;

    for (let coluna = 0; coluna < monte.length; coluna += 1) {
      const h = alturaDaColuna(coluna);

      if (h > 0) {
        pincelDoChao.fillRect(coluna * PIXEL, MAIS_ALTA - h, PIXEL, h);
      }
    }

    chaoMudou = false;
    avisos.forEach((avisar) => avisar());
  }

  // Vez ou outra, a silhueta do trenó atravessa o céu na diagonal, devagar, subindo
  function desenharTreno(agora, topoDaSecao) {
    const larguraDoTreno = LARGURA_DO_TRENO * PIXEL_DO_TRENO;
    const alturaDoTreno = ALTURA_DO_TRENO * PIXEL_DO_TRENO;
    const parte = (agora - treno.comeco) / treno.duracao;

    if (parte >= 1) {
      treno = null;
      proximoTreno = nevando + aleatorio(40, 75);

      return;
    }

    const caminho = largura + larguraDoTreno;
    const subida = treno.yFim - treno.yComeco;

    // o meio do trenó: de uma ponta da tela à outra, subindo
    const x = treno.sentido > 0 ? parte * caminho - larguraDoTreno / 2 : largura + larguraDoTreno / 2 - parte * caminho;
    const y = topoDaSecao + treno.yComeco + parte * subida + Math.sin(agora * 1.7) * 3;
    const desenho = desenhosDoTreno[Math.floor(agora / 0.18) % 2];

    pincelDoCeu.save();
    pincelDoCeu.imageSmoothingEnabled = false;
    pincelDoCeu.translate(Math.round(x), Math.round(y));

    // inclinado na direção do voo, com as renas sempre na frente (para a esquerda, o desenho é espelhado)
    pincelDoCeu.rotate(treno.sentido * Math.atan2(subida, caminho));
    pincelDoCeu.scale(treno.sentido, 1);
    pincelDoCeu.drawImage(desenho, -larguraDoTreno / 2, -alturaDoTreno / 2, larguraDoTreno, alturaDoTreno);
    pincelDoCeu.restore();

    // de vez em quando, um presente escapa do saco (lá atrás, no trenó)
    if (agora >= proximoPresente && x > 0 && x < largura) {
      const angulo = treno.sentido * Math.atan2(subida, caminho);
      const sacoX = (4 - LARGURA_DO_TRENO / 2) * PIXEL_DO_TRENO * treno.sentido;
      const sacoY = (3 - ALTURA_DO_TRENO / 2) * PIXEL_DO_TRENO;
      const velocidade = caminho / treno.duracao;

      proximoPresente = agora + aleatorio(0.5, 1.1);
      presentes.push({
        x: x + sacoX * Math.cos(angulo) - sacoY * Math.sin(angulo),
        y: y - topoDaSecao + sacoX * Math.sin(angulo) + sacoY * Math.cos(angulo),
        vx: treno.sentido * velocidade * aleatorio(0.2, 0.45),
        vy: aleatorio(-25, 5),
        giro: aleatorio(-0.6, 0.6),
        rodando: aleatorio(-2.5, 2.5),
        nasceu: agora,
        vida: aleatorio(1.2, 1.9),
      });
    }
  }

  // Os presentes caem girando, freiam no ar e somem antes de chegar ao chão
  function desenharPresentes(agora, dt, topoDaSecao) {
    const lado = PRESENTE[0].length * PIXEL_DO_TRENO;

    for (let i = presentes.length - 1; i >= 0; i -= 1) {
      const presente = presentes[i];
      const idade = (agora - presente.nasceu) / presente.vida;

      if (idade >= 1) {
        presentes.splice(i, 1);
        continue;
      }

      presente.vx *= Math.exp(-1.2 * dt);
      presente.vy += 160 * dt;
      presente.x += presente.vx * dt;
      presente.y += presente.vy * dt;
      presente.giro += presente.rodando * dt;

      pincelDoCeu.save();
      pincelDoCeu.imageSmoothingEnabled = false;
      pincelDoCeu.globalAlpha = idade < 0.4 ? 1 : 1 - (idade - 0.4) / 0.6;
      pincelDoCeu.translate(Math.round(presente.x), Math.round(topoDaSecao + presente.y));
      pincelDoCeu.rotate(presente.giro);
      pincelDoCeu.drawImage(desenhoDoPresente, -lado / 2, -lado / 2, lado, lado);
      pincelDoCeu.restore();
    }
  }

  // Começa uma passagem pelo céu que está à vista: entra mais baixo de um lado
  // e sai mais alto do outro (uma diagonal, no máximo uns 18 graus)
  function chamarTreno(agora, topoDaSecao, linha) {
    const cima = Math.max(topoDaSecao, 80);
    const baixo = Math.min(linha - 60, altura);

    if (baixo - cima < 120) {
      proximoTreno = nevando + 5;   // pouco céu à vista agora: tenta daqui a pouco

      return;
    }

    const caminho = largura + LARGURA_DO_TRENO * PIXEL_DO_TRENO;
    const yFim = cima + (baixo - cima) * aleatorio(0, 0.12);
    const yComeco = Math.min(cima + (baixo - cima) * aleatorio(0.6, 0.85), yFim + caminho * 0.32);

    treno = {
      comeco: agora,
      duracao: limitar(caminho / 100, 7, 16),
      sentido: Math.random() < 0.5 ? 1 : -1,
      yComeco: yComeco - topoDaSecao,
      yFim: yFim - topoDaSecao,
    };
  }

  function desenharCeu(agora, dt, topoDaSecao) {
    pincelDoCeu.setTransform(escala, 0, 0, escala, 0, 0);
    pincelDoCeu.clearRect(0, 0, largura, altura);

    if (treno) {
      desenharTreno(agora, topoDaSecao);
    }

    if (presentes.length) {
      desenharPresentes(agora, dt, topoDaSecao);
    }

    pincelDoCeu.fillStyle = COR;

    for (const floco of flocos) {
      const y = topoDaSecao + floco.y;

      if (y > -8 && y < altura + 8) {
        pincelDoCeu.globalAlpha = floco.brilho;
        pincelDoCeu.fillRect(Math.round(floco.x), Math.round(y), floco.tamanho, floco.tamanho);
      }
    }

    pincelDoCeu.globalAlpha = 1;
  }


  /* Cada quadro */

  function quadro() {
    const agora = performance.now() / 1000;
    const dt = Math.min(0.05, agora - anterior);

    anterior = agora;

    const topoDaSecao = secao.getBoundingClientRect().top;
    const linha = rodape.getBoundingClientRect().top;
    const quantos = Math.round(Math.min(180, (largura * altura) / 7000) * forca);
    const vento = Math.sin(agora * 0.12) * 10;

    forca = Math.min(1, forca + dt / COMECO);
    nevando += dt;

    if (!treno && nevando >= proximoTreno) {
      chamarTreno(agora, topoDaSecao, linha);
    }

    while (flocos.length < quantos) {
      flocos.push(novoFloco());
    }

    for (const floco of flocos) {
      floco.y += floco.velocidade * dt;
      floco.base += vento * dt;

      // dá a volta pelos lados
      if (floco.base < -20) floco.base += largura + 40;
      if (floco.base > largura + 20) floco.base -= largura + 40;

      floco.x = floco.base + Math.sin(agora * floco.ritmo * Math.PI * 2 * 0.25 + floco.fase) * floco.balanco;

      // chegou no chão (na linha ou em cima da neve): acumula e volta lá para cima
      if (topoDaSecao + floco.y + floco.tamanho >= linha - alturaEm(floco.x)) {
        acumular(floco.x);
        novoFloco(floco);
      }
    }

    desenharCeu(agora, dt, topoDaSecao);

    if (chaoMudou) {
      desenharChao();
    }
  }

  function rodarSozinha() {
    pedido = requestAnimationFrame(rodarSozinha);
    quadro();
  }

  function acordar() {
    if (acordada) {
      return;
    }

    acordada = true;
    anterior = performance.now() / 1000;

    // Com o GSAP, os flocos andam junto com a rolagem suave (no mesmo quadro)
    if (relogio) {
      relogio.add(quadro);
    } else {
      pedido = requestAnimationFrame(rodarSozinha);
    }
  }

  function dormir() {
    acordada = false;

    if (relogio) {
      relogio.remove(quadro);
    } else {
      cancelAnimationFrame(pedido);
    }

    pincelDoCeu.clearRect(0, 0, ceu.width, ceu.height);
  }


  /* Começo */

  medir();

  window.addEventListener("resize", () => {
    medir();

    if (!ativa || menosMovimento) {
      desenharChao();
    }
  }, { passive: true });

  if (menosMovimento) {
    // sem flocos: a linha já aparece coberta, com uns montinhos
    for (let i = 0; i < monte.length; i += 1) {
      monte[i] = PIXEL + Math.max(0, Math.sin(i * 0.37) * 4 + Math.sin(i * 0.11 + 1) * 3);
    }

    desenharChao();
  } else {
    // só neva enquanto a última página está na tela
    new IntersectionObserver(([entrada]) => {
      ativa = entrada.isIntersecting;

      if (ativa) {
        acordar();
      } else {
        dormir();
      }
    }).observe(secao);
  }

  return {
    altura: alturaEm,
    afundar,
    aoMudar: (acao) => avisos.push(acao),
  };
}
