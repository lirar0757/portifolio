/* ==========================================================
   Ano-Novo

   De 26 de dezembro a 15 de janeiro, a última página ganha fogos
   de artifício de pixel, coloridos: um foguete sobe da linha antes
   dos créditos, estoura em algum ponto do céu e as faíscas caem e
   se apagam, atrás do texto. É um de cada vez, com um respiro
   entre eles (de vez em quando, vêm dois quase juntos). Vez ou
   outra, passa um avião com uma faixa de feliz ano novo (ver
   aviao.js).

   Para ver fora de época, abra o site com ?anonovo no endereço
   (e ?anonovo=nao para desligar mesmo na época).

   Quem pediu menos movimento não vê os fogos nem o avião.
   ========================================================== */

import { criarAviao } from "./aviao.js";

const PIXEL = 3;                 // os fogos são de pixel, como o Debug
const ESPERA = [1.3, 2.6];       // segundos entre um foguete e outro
const CHANCE_DE_DUPLA = 0.2;     // às vezes, o seguinte vem logo atrás
const TELA_ESTREITA = 700;       // no celular: estouros menores, mais espaçados e sem dupla
const BRILHO = 0.55;             // discretos, para não brigar com o texto
const GRAVIDADE = 55;            // px por segundo, a cada segundo
const FREIO = 1.7;               // o ar segura as faíscas

const CORES = ["#FF8A3D", "#FFD23D", "#E8434F", "#3DBB6E", "#4DA3FF", "#A98BFF", "#FF7AB8"];
const CLARO = "#EEEAF7";

const sortear = (minimo, maximo) => minimo + Math.random() * (maximo - minimo);
const escolher = (lista) => lista[Math.floor(Math.random() * lista.length)];


/* ---------- É época de Ano-Novo? ---------- */

export function ehAnoNovo(hoje = new Date()) {
  const pedido = new URLSearchParams(window.location.search).get("anonovo");

  if (pedido !== null) {
    return pedido !== "nao" && pedido !== "0";
  }

  return (hoje.getMonth() === 11 && hoje.getDate() >= 26) || (hoje.getMonth() === 0 && hoje.getDate() <= 15);
}


/* ---------- Fogos na última página ---------- */

export function iniciarFogos() {
  const secao = document.querySelector(".contato");
  const rodape = document.querySelector(".rodape");
  const menosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!secao || !rodape || menosMovimento || !("IntersectionObserver" in window)) {
    return;
  }

  // Uma tela fixa, atrás do conteúdo
  const ceu = document.createElement("canvas");
  const pincel = ceu.getContext("2d");

  if (!pincel) {
    return;
  }

  ceu.className = "fogos";
  ceu.setAttribute("aria-hidden", "true");
  document.body.append(ceu);


  /* Estado (as alturas são contadas a partir do topo da seção:
     assim, os fogos acompanham a rolagem da página) */

  const relogio = window.gsap?.ticker;
  const aviao = criarAviao();
  const foguetes = [];
  const faiscas = [];
  let largura = 0;
  let altura = 0;
  let escala = 1;
  let espera = 0.8;              // segundos até o próximo foguete
  let ultimoLado = -1;
  let acordado = false;
  let pedido = 0;
  let anterior = 0;

  function medir() {
    escala = Math.min(window.devicePixelRatio || 1, 2);

    largura = window.innerWidth;
    altura = window.innerHeight;
    ceu.width = Math.round(largura * escala);
    ceu.height = Math.round(altura * escala);
    pincel.setTransform(escala, 0, 0, escala, 0, 0);
  }


  /* Foguete: sobe freando, até quase parar no ponto em que estoura */

  function lancar(topo, linha) {
    const cima = Math.max(topo, 0) + 70;
    const chao = Math.min(linha, altura);

    // pouco céu à vista agora: tenta daqui a pouco
    if (chao - cima < 160) {
      espera = 0.5;

      return;
    }

    // a tela é dividida em quatro faixas, e nunca se repete a última:
    // assim, os fogos se espalham pela tela toda
    const lado = (ultimoLado + 1 + Math.floor(Math.random() * 3)) % 4;
    const x = largura * (0.06 + 0.88 * ((lado + Math.random()) / 4));

    ultimoLado = lado;
    foguetes.push({
      xDeBaixo: x + sortear(-40, 40),
      x,
      yDeBaixo: chao - topo,
      y: cima + (chao - cima) * sortear(0.05, 0.6) - topo,
      idade: 0,
      duracao: sortear(0.9, 1.25),
      cor: escolher(CORES),
    });

    if (largura < TELA_ESTREITA) {
      espera = sortear(...ESPERA) + 0.7;
    } else {
      espera = Math.random() < CHANCE_DE_DUPLA ? 0.35 : sortear(...ESPERA);
    }
  }

  function posicaoDoFoguete(foguete, idade) {
    const parte = Math.min(1, Math.max(0, idade / foguete.duracao));
    const subida = 1 - (1 - parte) ** 2;

    return {
      x: foguete.xDeBaixo + (foguete.x - foguete.xDeBaixo) * parte,
      y: foguete.yDeBaixo + (foguete.y - foguete.yDeBaixo) * subida,
    };
  }


  /* Estouro: um anel de fora, com duas cores alternadas, e um miolo de outra */

  function estourar({ x, y, cor }) {
    const tamanho = sortear(0.8, 1.2) * (largura < TELA_ESTREITA ? 0.65 : 1);
    const segunda = escolher(CORES.filter((opcao) => opcao !== cor));
    const terceira = escolher([CLARO, ...CORES].filter((opcao) => opcao !== cor && opcao !== segunda));

    for (const [quantas, forca, cores] of [[32, 230, [cor, segunda]], [16, 125, [terceira]]]) {
      const comeco = sortear(0, Math.PI * 2);

      for (let i = 0; i < quantas; i += 1) {
        const angulo = comeco + (i / quantas) * Math.PI * 2;
        const velocidade = forca * tamanho * sortear(0.88, 1.08);

        faiscas.push({
          x,
          y,
          vx: Math.cos(angulo) * velocidade,
          vy: Math.sin(angulo) * velocidade,
          idade: 0,
          vida: sortear(1.2, 1.9),
          cor: cores[i % cores.length],
          rastro: [],
        });
      }
    }
  }


  /* Desenho: tudo encaixado numa grade de 3px */

  function pixel(x, y, cor, brilho, lado = PIXEL) {
    pincel.globalAlpha = brilho * BRILHO;
    pincel.fillStyle = cor;
    pincel.fillRect(Math.round(x / PIXEL) * PIXEL, Math.round(y / PIXEL) * PIXEL, lado, lado);
  }

  function quadro() {
    const agora = performance.now() / 1000;
    const dt = Math.min(0.05, agora - anterior);
    const topo = secao.getBoundingClientRect().top;
    const linha = rodape.getBoundingClientRect().top;

    anterior = agora;
    espera -= dt;

    if (espera <= 0) {
      lancar(topo, linha);
    }

    pincel.clearRect(0, 0, largura, altura);

    // o avião passa atrás dos fogos
    aviao.desenhar(pincel, {
      dt, agora, largura, escala, topo, cima: Math.max(topo, 80), baixo: Math.min(linha, altura),
    });

    for (let i = foguetes.length - 1; i >= 0; i -= 1) {
      const foguete = foguetes[i];

      foguete.idade += dt;

      if (foguete.idade >= foguete.duracao) {
        foguetes.splice(i, 1);
        estourar(foguete);
        continue;
      }

      // a cabeça clara e o rastro, que vai sumindo
      for (let passo = 0; passo < 5; passo += 1) {
        const { x, y } = posicaoDoFoguete(foguete, foguete.idade - passo * 0.03);

        pixel(x, topo + y, passo ? foguete.cor : CLARO, 1 - passo * 0.18, passo < 2 ? 2 * PIXEL : PIXEL);
      }
    }

    for (let i = faiscas.length - 1; i >= 0; i -= 1) {
      const faisca = faiscas[i];
      const freio = Math.exp(-FREIO * dt);

      faisca.idade += dt;

      if (faisca.idade >= faisca.vida) {
        faiscas.splice(i, 1);
        continue;
      }

      faisca.rastro.unshift([faisca.x, faisca.y]);
      faisca.rastro.length = Math.min(faisca.rastro.length, 9);
      faisca.vx *= freio;
      faisca.vy = faisca.vy * freio + GRAVIDADE * dt;
      faisca.x += faisca.vx * dt;
      faisca.y += faisca.vy * dt;

      // apaga em degraus, como num jogo antigo
      const parte = faisca.idade / faisca.vida;
      const brilho = parte < 0.45 ? 1 : Math.ceil((1 - parte) / 0.55 * 4) / 4;

      for (const [atras, quanto] of [[8, 0.25], [5, 0.4], [2, 0.6]]) {
        if (faisca.rastro[atras]) {
          pixel(faisca.rastro[atras][0], topo + faisca.rastro[atras][1], faisca.cor, brilho * quanto);
        }
      }

      // começa grossa e afina quando está apagando
      pixel(faisca.x, topo + faisca.y, faisca.cor, brilho, parte < 0.6 ? 2 * PIXEL : PIXEL);
    }

    pincel.globalAlpha = 1;
  }


  /* Relógio: só roda enquanto a última página está na tela */

  function rodarSozinho() {
    pedido = requestAnimationFrame(rodarSozinho);
    quadro();
  }

  function acordar() {
    if (acordado) {
      return;
    }

    acordado = true;
    anterior = performance.now() / 1000;

    // Com o GSAP, os fogos andam junto com a rolagem suave (no mesmo quadro)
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

    foguetes.length = 0;
    faiscas.length = 0;
    aviao.pousar();
    pincel.clearRect(0, 0, largura, altura);
  }

  medir();
  window.addEventListener("resize", medir, { passive: true });

  new IntersectionObserver((entradas) => {
    if (entradas.at(-1).isIntersecting) {
      acordar();
    } else {
      dormir();
    }
  }).observe(secao);
}
