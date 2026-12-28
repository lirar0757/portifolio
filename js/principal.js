/* ==========================================================
   Portfólio de Rafael Lira — comportamento da página

   Bibliotecas (pasta vendor/):
   - Lenis: deixa a rolagem suave
   - GSAP + ScrollTrigger: animações ligadas à rolagem
   - Three.js: a cena 3D da abertura (ver cena.js)

   A música de fundo é gerada na hora com Web Audio (ver musica.js).
   O Debug, o mascote que mora na última página, fica em mascote.js,
   e os fogos de Ano-Novo dessa página, em anonovo.js e aviao.js.

   Antes da página, aparece a tela de carregamento (ver
   carregamento.js). A entrada da abertura só começa quando
   ela sai da frente.

   Tudo aqui é um "extra". Sem JavaScript, a página continua
   completa e legível, só que parada.
   ========================================================== */

import { criarCena } from "./cena.js";
import { iniciarMenu } from "./menu.js";
import { iniciarMusica } from "./musica.js";
import { carregamento } from "./carregamento.js";
import { iniciarMascote } from "./mascote.js";
import { ehAnoNovo, iniciarFogos } from "./anonovo.js";


/* ---------- Estado geral ---------- */

const { gsap, ScrollTrigger, Lenis } = window;

const menosMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const raiz = document.documentElement;


/* ---------- Funções de apoio ---------- */

function $(seletor, dentroDe = document) {
  return dentroDe.querySelector(seletor);
}

function $$(seletor, dentroDe = document) {
  return [...dentroDe.querySelectorAll(seletor)];
}

// Troca o texto de um elemento por um <span> para cada letra.
// "Lira" → <span class="letra">L</span><span class="letra">i</span>...
function separarLetras(elemento) {
  const letras = [...elemento.textContent.trim()];

  elemento.textContent = "";

  return letras.map((letra) => {
    const span = document.createElement("span");

    span.className = "letra";
    span.textContent = letra;
    elemento.append(span);

    return span;
  });
}

// Sorteio com semente: as peças se espalham sempre do mesmo jeito.
// sortear(-50, 50) → um número entre -50 e 50
function criarSorteio(semente) {
  return function sortear(minimo = 0, maximo = 1) {
    semente = (semente * 16807) % 2147483647;

    return minimo + ((semente - 1) / 2147483646) * (maximo - minimo);
  };
}

const sortear = criarSorteio(757);

// Começo e fim suaves: suavizar(0) = 0, suavizar(1) = 1
function suavizar(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Mesma ideia, mas por palavra, mantendo os espaços entre elas
function separarPalavras(elemento) {
  const palavras = elemento.textContent.trim().split(/\s+/);

  elemento.textContent = "";

  return palavras.map((palavra, indice) => {
    const span = document.createElement("span");

    span.className = "palavra";
    span.textContent = palavra;
    elemento.append(span);

    if (indice < palavras.length - 1) {
      elemento.append(" ");
    }

    return span;
  });
}


/* ---------- Rolagem suave ---------- */

function iniciarRolagem() {
  if (menosMovimento || !Lenis) {
    return null;
  }

  // Um pouco "pesada": a página demora mais a alcançar o ponto e frear
  // (lerp menor) e cada giro da roda anda um pouco menos
  const rolagem = new Lenis({
    lerp: 0.07,
    wheelMultiplier: 0.9,
    autoRaf: false,
  });

  // O GSAP comanda o relógio, e o ScrollTrigger fica sabendo de cada passo da rolagem
  rolagem.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((tempo) => rolagem.raf(tempo * 1000));
  gsap.ticker.lagSmoothing(0);

  return rolagem;
}


/* ---------- Cabeçalho ---------- */

// Assim que a página sai do topo, o cabeçalho ganha um fundo da cor da página
// (ver estilo.css), para o nome, o som e o menu nunca ficarem misturados com
// o que passa por baixo. Enquanto a abertura ainda está embaixo dele, o fundo
// é o da abertura, que é sempre escura.
function iniciarCabecalho() {
  const cabecalho = $(".cabecalho");
  const abertura = $(".abertura");

  if (!cabecalho) {
    return;
  }

  let pedido = 0;

  const conferir = () => {
    pedido = 0;
    cabecalho.classList.toggle("cabecalho--fundo", window.scrollY > 4);
    cabecalho.classList.toggle(
      "cabecalho--abertura",
      // (a folga de 2px é para arredondamentos: o link "Sobre" para a abertura bem na borda dele)
      Boolean(abertura) && abertura.getBoundingClientRect().bottom > cabecalho.offsetHeight + 2,
    );
  };

  const pedir = () => {
    if (!pedido) {
      pedido = requestAnimationFrame(conferir);
    }
  };

  window.addEventListener("scroll", pedir, { passive: true });
  window.addEventListener("resize", pedir);
  conferir();
}

// Altura do cabeçalho: os links do menu param logo abaixo dele, não por baixo
function alturaDoCabecalho() {
  return $(".cabecalho")?.offsetHeight || 0;
}


/* ---------- Links para as seções ---------- */

// As seções que travam na tela (abertura e "Em construção") ficam dentro
// de uma caixa extra criada pelo ScrollTrigger (".pin-spacer"). Depois de
// passar por elas, a seção em si fica no FIM dessa caixa. Por isso os
// links miram a caixa, e "#inicio" vai sempre para o topo da página,
// com os cartões ainda bagunçados.
function iniciarLinks(rolagem) {
  document.addEventListener("click", (evento) => {
    const link = evento.target.closest('a[href^="#"]');

    if (!link || link.hash.length < 2) {
      return;
    }

    const alvo = document.querySelector(link.hash);

    if (!alvo) {
      return;
    }

    evento.preventDefault();

    const destino = link.hash === "#inicio" ? 0 : (alvo.closest(".pin-spacer") || alvo);

    if (rolagem) {
      rolagem.scrollTo(destino, { duration: 1.4, offset: destino === 0 ? 0 : -alturaDoCabecalho() });
    } else {
      const topo = destino === 0 ? 0 : destino.getBoundingClientRect().top + window.scrollY - alturaDoCabecalho();

      window.scrollTo({ top: topo, behavior: menosMovimento ? "auto" : "smooth" });
    }

    // Leva o foco do teclado junto, sem rolar de novo
    alvo.setAttribute("tabindex", "-1");
    alvo.focus({ preventScroll: true });
    history.replaceState(null, "", link.hash);
  });
}


/* ---------- Abertura ---------- */

function iniciarAbertura() {
  const abertura = $(".abertura");
  const canvas = $(".abertura__cena");
  const intro = $(".abertura__intro");
  const dica = $(".abertura__dica");
  const caixaDosRotulos = $(".abertura__rotulos");
  const nome = $(".abertura__nome");

  const cena = criarCena(canvas, {
    rotulos: $$(".abertura__rotulo"),
    parada: menosMovimento,
  });

  if (!cena) {
    abertura.classList.add("abertura--sem-3d");
  }

  // Coberta pela tela de carregamento, a cena espera (sem gastar a placa de vídeo)
  if (cena && !carregamento.aberta) {
    cena.pausar(true);
    carregamento.aoAbrir(() => cena.pausar(false));
  }

  const letras = $$(".abertura__linha", nome).flatMap(separarLetras);

  raiz.classList.add("liberado");

  // Quem pediu menos movimento vê a cena parada, sem animação
  if (menosMovimento) {
    return;
  }


  /* Entrada: o nome sobe letra por letra e os cartões aparecem.
     Fica pronta, parada, atrás da tela de carregamento, e começa
     quando a cortina sobe. */

  const entrada = gsap.timeline({ paused: true });

  carregamento.aoAbrir(() => entrada.play());

  entrada
    .from(letras, {
      yPercent: 110,
      duration: 1.2,
      ease: "power4.out",
      stagger: 0.035,
    }, 0)
    .fromTo(nome, { "--largura": 72 }, {
      "--largura": 125,
      duration: 1.8,
      ease: "power3.out",
    }, 0)
    .from($$(".abertura__intro > *"), {
      y: 24,
      autoAlpha: 0,
      duration: 0.9,
      ease: "power3.out",
      stagger: 0.08,
    }, 0.6)
    .from(dica, {
      autoAlpha: 0,
      duration: 0.8,
    }, 1);

  if (cena) {
    const estadoDaEntrada = { valor: 0 };

    entrada.to(estadoDaEntrada, {
      valor: 1,
      duration: 2.2,
      ease: "power2.out",
      onUpdate: () => cena.definirEntrada(estadoDaEntrada.valor),
    }, 0.1);
  }

  if (!cena) {
    return;
  }


  /* Rolagem: a abertura trava na tela enquanto os cartões se arrumam */

  const estado = { progresso: 0 };

  gsap.timeline({
    scrollTrigger: {
      trigger: abertura,
      start: "top top",
      end: "+=140%",
      pin: true,
      scrub: 0.6,
      anticipatePin: 1,
    },
  })
    .to(estado, {
      progresso: 1,
      duration: 1,
      ease: "none",
      onUpdate: () => cena.definirProgresso(estado.progresso),
    }, 0)
    .to(intro, {
      autoAlpha: 0,
      y: -32,
      duration: 0.25,
      ease: "none",
    }, 0)
    .to(dica, {
      autoAlpha: 0,
      duration: 0.08,
      ease: "none",
    }, 0)
    .to(caixaDosRotulos, {
      autoAlpha: 1,
      duration: 0.12,
      ease: "none",
    }, 0.86)
    .to({}, { duration: 0.15 });   // pausa curta com tudo arrumado
}


/* ---------- Sobre: o texto "acende" palavra por palavra ---------- */

function iniciarSobre() {
  const declaracao = $("[data-revelar]");
  const palavras = separarPalavras(declaracao);

  gsap.fromTo(palavras, { opacity: 0.14 }, {
    opacity: 1,
    ease: "none",
    stagger: 0.1,
    scrollTrigger: {
      trigger: declaracao,
      start: "top 82%",
      end: "bottom 45%",
      scrub: true,
    },
  });
}


/* ---------- Projeto: as telas giram num globo ---------- */

// As quatro imagens ficam em volta de um globo imaginário. A rolagem gira
// o globo: a imagem da frente sobe para o canto superior esquerdo e vai
// para trás, enquanto a próxima nasce no canto inferior direito.
// A legenda fica parada embaixo e troca junto.
function iniciarProjeto() {

  // Com "menos movimento", as telas ficam uma embaixo da outra, paradas
  if (menosMovimento) {
    return;
  }

  const vitrine = $(".projeto__vitrine");
  const globo = $(".globo");
  const conjunto = $(".globo__faces");
  const faces = $$(".face");
  const pontos = $$(".globo__ponto");
  const caixaDasLegendas = $(".globo__legendas");
  const tela = $(".globo__esfera");
  const pincel = tela.getContext("2d");

  vitrine.classList.add("projeto__vitrine--globo");

  // As legendas saem de dentro das faces (que giram) e ficam paradas embaixo
  const legendas = faces.map((face) => {
    const legenda = $(".face__legenda", face);
    caixaDasLegendas.append(legenda);
    return legenda;
  });

  const PASSO = 60;           // graus entre uma tela e a próxima no globo
  const INCLINACAO = -38;     // eixo inclinado: o giro vai na diagonal
  const PERSPECTIVA = 1800;   // a mesma do CSS (.projeto__vitrine--globo)
  const ultimo = faces.length - 1;
  const estado = { giro: 0, entrada: -0.45 };
  const medida = { raio: 0, largura: 0, altura: 0, centroX: 0, centroY: 0, densidade: 1 };

  // Pontinhos espalhados pela superfície da esfera (sempre nos mesmos lugares)
  const sortear = criarSorteio(2026);
  const pontinhos = Array.from({ length: 170 }, () => {
    const z = sortear(-1, 1);
    const volta = sortear(0, Math.PI * 2);
    const r = Math.sqrt(1 - z * z);
    return [r * Math.cos(volta), r * Math.sin(volta), z, sortear(0.8, 2)];
  });

  // Raio do globo (grande o bastante para as imagens não se encostarem)
  // e posição do centro da esfera dentro do painel
  function medir() {
    const altura = globo.offsetHeight;
    medida.raio = (altura / 2) / Math.tan((PASSO / 2) * Math.PI / 180) * 1.35;
    medida.largura = vitrine.clientWidth;
    medida.altura = vitrine.clientHeight;
    medida.centroX = globo.offsetLeft + globo.offsetWidth / 2;
    medida.centroY = globo.offsetTop + altura / 2;
    medida.densidade = Math.min(window.devicePixelRatio || 1, 2);

    tela.width = Math.round(medida.largura * medida.densidade);
    tela.height = Math.round(medida.altura * medida.densidade);

    faces.forEach((face, i) => {
      face.style.transform = `rotateX(${-i * PASSO}deg) translateZ(${medida.raio}px) rotateZ(${-INCLINACAO}deg)`;
    });
  }

  // Leva um ponto da esfera (x, y, z entre -1 e 1) para a tela, com o
  // mesmo giro e a mesma perspectiva que o CSS aplica nas imagens
  function projetar(x, y, z, angulo) {
    const a = angulo * Math.PI / 180;
    const b = INCLINACAO * Math.PI / 180;
    const R = medida.raio;

    const y1 = (y * Math.cos(a) - z * Math.sin(a)) * R;
    const z1 = (y * Math.sin(a) + z * Math.cos(a)) * R;
    const x1 = x * R;

    const x2 = x1 * Math.cos(b) - y1 * Math.sin(b);
    const y2 = x1 * Math.sin(b) + y1 * Math.cos(b);

    const meioX = medida.largura / 2;
    const meioY = medida.altura / 2;
    const escala = PERSPECTIVA / (PERSPECTIVA - (z1 - R));

    return {
      x: meioX + (medida.centroX - meioX + x2) * escala,
      y: meioY + (medida.centroY - meioY + y2) * escala,
      frente: z1 / R,
    };
  }

  // Desenha uma linha da esfera; a parte de trás fica bem apagada
  function linha(gerar, angulo, forca, cor) {
    let anterior = null;

    for (let i = 0; i <= 96; i++) {
      const [x, y, z] = gerar((i / 96) * Math.PI * 2);
      const atual = projetar(x, y, z, angulo);

      if (anterior) {
        const frente = (anterior.frente + atual.frente) / 2;
        const alfa = frente > 0 ? forca * (0.35 + 0.65 * frente) : forca * 0.12;

        pincel.strokeStyle = `rgba(${cor}, ${alfa})`;
        pincel.beginPath();
        pincel.moveTo(anterior.x, anterior.y);
        pincel.lineTo(atual.x, atual.y);
        pincel.stroke();
      }

      anterior = atual;
    }
  }

  function desenharEsfera(angulo) {
    const { largura, altura, densidade, raio } = medida;

    pincel.setTransform(densidade, 0, 0, densidade, 0, 0);
    pincel.clearRect(0, 0, largura, altura);

    // O corpo da esfera: um brilho lilás, mais forte em cima à esquerda
    const centro = projetar(0, 0, 0, angulo);
    const distancia = PERSPECTIVA + raio;
    const raioNaTela = PERSPECTIVA * raio / Math.sqrt(distancia * distancia - raio * raio);
    const brilho = pincel.createRadialGradient(
      centro.x - raioNaTela * 0.35, centro.y - raioNaTela * 0.4, raioNaTela * 0.05,
      centro.x, centro.y, raioNaTela,
    );

    brilho.addColorStop(0, "rgba(139, 108, 240, 0.32)");
    brilho.addColorStop(0.7, "rgba(110, 86, 201, 0.12)");
    brilho.addColorStop(1, "rgba(110, 86, 201, 0.02)");

    pincel.fillStyle = brilho;
    pincel.beginPath();
    pincel.arc(centro.x, centro.y, raioNaTela, 0, Math.PI * 2);
    pincel.fill();

    pincel.lineWidth = 1;
    pincel.strokeStyle = "rgba(182, 156, 255, 0.22)";
    pincel.stroke();

    // Meridianos: passam pelos dois polos e giram junto com as imagens
    for (let k = 0; k < 12; k++) {
      const fi = (k / 12) * Math.PI;
      linha((t) => [Math.cos(t), Math.sin(t) * Math.cos(fi), Math.sin(t) * Math.sin(fi)], angulo, 0.22, "182, 156, 255");
    }

    // Paralelos: círculos em volta do eixo
    for (const graus of [30, 55, 125, 150]) {
      const beta = graus * Math.PI / 180;
      linha((t) => [Math.cos(beta), Math.sin(beta) * Math.cos(t), Math.sin(beta) * Math.sin(t)], angulo, 0.18, "182, 156, 255");
    }

    // O "equador": o caminho por onde as imagens passam, em destaque
    pincel.lineWidth = 2;
    linha((t) => [0, Math.cos(t), Math.sin(t)], angulo, 0.55, "182, 156, 255");
    pincel.lineWidth = 1;

    // Pontinhos na superfície
    for (const [x, y, z, tamanho] of pontinhos) {
      const p = projetar(x, y, z, angulo);
      const alfa = p.frente > 0 ? 0.25 + 0.6 * p.frente : 0.07;

      pincel.fillStyle = `rgba(217, 211, 234, ${alfa})`;
      pincel.beginPath();
      pincel.arc(p.x, p.y, tamanho * (p.frente > 0 ? 1 : 0.6), 0, Math.PI * 2);
      pincel.fill();
    }
  }

  // Cada tela para reta por um tempo antes de girar para a próxima
  function comPausa(posicao) {
    const inteiro = Math.floor(posicao);
    const resto = posicao - inteiro;
    const movimento = suavizar(Math.min(1, Math.max(0, (resto - 0.18) / 0.64)));

    return Math.min(ultimo, inteiro + movimento);
  }

  function desenhar() {
    const posicao = comPausa(estado.giro) + estado.entrada;
    const angulo = posicao * PASSO;

    conjunto.style.transform = `translateZ(${-medida.raio}px) rotateZ(${INCLINACAO}deg) rotateX(${angulo}deg)`;
    desenharEsfera(angulo);

    // As faces que estão saindo ou chegando ficam mais apagadas
    faces.forEach((face, i) => {
      const distancia = Math.abs(i - posicao);
      face.style.opacity = String(Math.max(0, 1 - distancia * 0.85));
    });

    const atual = Math.round(Math.min(ultimo, Math.max(0, posicao)));

    pontos.forEach((ponto, i) => {
      ponto.classList.toggle("globo__ponto--ativo", i === atual);
    });

    legendas.forEach((legenda, i) => {
      legenda.classList.toggle("face__legenda--ativa", i === atual);
    });
  }

  medir();
  desenhar();
  window.addEventListener("resize", () => {
    medir();
    desenhar();
  });

  // Chegando: o globo ainda está meio virado e termina de girar até a primeira tela
  gsap.to(estado, {
    entrada: 0,
    ease: "none",
    onUpdate: desenhar,
    scrollTrigger: {
      trigger: vitrine,
      start: "top bottom",
      end: "top top",
      scrub: 0.6,
    },
  });

  // Travado na tela: cada "andar" de rolagem gira uma tela
  gsap.to(estado, {
    giro: ultimo + 0.35,
    ease: "none",
    onUpdate: desenhar,
    scrollTrigger: {
      trigger: vitrine,
      start: "top top",
      end: () => `+=${window.innerHeight * 0.9 * (ultimo + 0.35)}`,
      pin: true,
      scrub: 0.6,
      invalidateOnRefresh: true,
    },
  });

  // Saindo: enquanto a ficha chega, a esfera e as imagens sobem devagar e se
  // apagam, em vez de o painel simplesmente subir e sumir
  gsap.to([tela, globo, caixaDasLegendas, $(".globo__pontos")], {
    y: () => -window.innerHeight * 0.12,
    opacity: 0,
    ease: "none",
    scrollTrigger: {
      trigger: ".projeto__ficha",
      start: "top bottom",
      end: "top 25%",
      scrub: true,
      invalidateOnRefresh: true,
    },
  });

  // Ficha técnica: os itens começam desalinhados e se alinham
  const desalinhamento = [70, -10, 110, 30];

  gsap.fromTo(".projeto__item", {
    y: (indice) => desalinhamento[indice % desalinhamento.length],
    opacity: 0,
  }, {
    y: 0,
    opacity: 1,
    ease: "none",
    scrollTrigger: {
      trigger: ".projeto__ficha",
      start: "top 98%",
      end: "top 62%",
      scrub: true,
    },
  });
}

/* ---------- Em construção: os projetos passam para o lado ---------- */

function iniciarEstudos(midias) {
  const secao = $(".estudos");
  const trilho = $(".estudos__trilho");
  const cartoes = $$(".estudo");

  // Cada cartão chega torto e se endireita ao entrar na tela,
  // enquanto a barra colorida de cima se desenha.
  const torto = (indice) => ({
    y: 140,
    rotation: indice % 2 ? 7 : -6,
    opacity: 0.25,
    "--barra": 0,
  });

  const alinhado = {
    y: 0,
    rotation: 0,
    opacity: 1,
    "--barra": 1,
    ease: "none",
  };

  midias.add("(min-width: 761px)", () => {
    const distancia = () => Math.max(0, trilho.scrollWidth - window.innerWidth);

    const movimento = gsap.to(trilho, {
      x: () => -distancia(),
      ease: "none",
      scrollTrigger: {
        trigger: secao,
        start: "top top",
        end: () => `+=${distancia()}`,
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    });

    // "containerAnimation": as posições são medidas no trilho que anda
    // para o lado, e não na rolagem para baixo.
    cartoes.forEach((cartao, indice) => {
      gsap.fromTo(cartao, torto(indice), {
        ...alinhado,
        scrollTrigger: {
          trigger: cartao,
          containerAnimation: movimento,
          start: "left 105%",
          end: "left 62%",
          scrub: true,
        },
      });
    });
  });

  midias.add("(max-width: 760px)", () => {
    cartoes.forEach((cartao, indice) => {
      gsap.fromTo(cartao, torto(indice), {
        ...alinhado,
        scrollTrigger: {
          trigger: cartao,
          start: "top 100%",
          end: "top 60%",
          scrub: true,
        },
      });
    });
  });
}


/* ---------- Pequenos negócios: risca o problema, mostra a solução ---------- */

function iniciarNegocios() {
  const lista = $(".negocios__lista");

  lista.classList.add("negocios__lista--animar");

  ScrollTrigger.create({
    trigger: lista,
    start: "top 78%",
    once: true,
    onEnter: () => lista.classList.add("negocios__lista--feita"),
  });
}


/* ---------- Títulos: as palavras sobem de trás de uma máscara ---------- */

function iniciarTitulos() {
  for (const titulo of $$(".titulo-secao")) {
    const palavras = separarPalavras(titulo);

    // Cada palavra ganha uma "janela" que esconde o que está fora dela
    for (const palavra of palavras) {
      const mascara = document.createElement("span");

      mascara.className = "mascara";
      palavra.replaceWith(mascara);
      mascara.append(palavra);
    }

    gsap.from(palavras, {
      yPercent: 110,
      duration: 1.1,
      ease: "power4.out",
      stagger: 0.07,
      scrollTrigger: {
        trigger: titulo,
        start: "top 88%",
        once: true,
      },
    });
  }
}


/* ---------- Sobre: a foto se monta a partir de peças espalhadas ---------- */

function iniciarFoto() {
  const figura = $(".sobre__foto");
  const imagem = $("img", figura);
  const colunas = 5;
  const linhas = 6;

  const mosaico = document.createElement("div");
  mosaico.className = "mosaico";
  mosaico.setAttribute("aria-hidden", "true");

  // Cada peça mostra um pedaço da mesma foto, como um quebra-cabeça
  for (let linha = 0; linha < linhas; linha++) {
    for (let coluna = 0; coluna < colunas; coluna++) {
      const peca = document.createElement("span");

      peca.className = "mosaico__peca";
      peca.style.backgroundImage = `url("${imagem.getAttribute("src")}")`;
      peca.style.backgroundSize = `${colunas * 100}% ${linhas * 100}%`;
      peca.style.backgroundPosition = `${(coluna / (colunas - 1)) * 100}% ${(linha / (linhas - 1)) * 100}%`;

      mosaico.append(peca);
    }
  }

  figura.append(mosaico);
  figura.classList.add("sobre__foto--mosaico");

  gsap.fromTo(mosaico.children, {
    x: () => sortear(-260, 260),
    y: () => sortear(-120, 320),
    rotation: () => sortear(-50, 50),
    scale: () => sortear(0.4, 0.85),
    opacity: 0,
  }, {
    x: 0,
    y: 0,
    rotation: 0,
    scale: 1,
    opacity: 1,
    ease: "power2.out",
    stagger: {
      each: 0.025,
      from: "random",
    },
    scrollTrigger: {
      trigger: figura,
      start: "top 100%",
      end: "center 50%",
      scrub: 1,
    },

    // Com todas as peças no lugar, mostra a foto inteira (sem emendas)
    onUpdate() {
      figura.classList.toggle("sobre__foto--pronta", this.progress() > 0.999);
    },
  });
}


/* ---------- Currículo: as etiquetas caem no lugar ---------- */

function iniciarCurriculo() {
  for (const lista of $$(".curriculo .etiquetas")) {
    gsap.fromTo(lista.children, {
      x: () => sortear(-180, 180),
      y: () => sortear(60, 220),
      rotation: () => sortear(-40, 40),
      opacity: 0,
    }, {
      x: 0,
      y: 0,
      rotation: 0,
      opacity: 1,
      ease: "power2.out",
      stagger: {
        each: 0.04,
        from: "random",
      },
      scrollTrigger: {
        trigger: lista,
        start: "top 100%",
        end: "top 65%",
        scrub: 1,
      },
    });
  }

  // Certificados: cada um chega de um lado, meio torto, e se encaixa.
  // No celular o deslocamento é menor, para o texto não sumir pela borda.
  const deslocamento = Math.min(120, window.innerWidth * 0.12);

  for (const [indice, certificado] of $$(".certificado").entries()) {
    gsap.fromTo(certificado, {
      x: indice % 2 ? deslocamento : -deslocamento,
      rotation: indice % 2 ? 4 : -4,
      opacity: 0,
    }, {
      x: 0,
      rotation: 0,
      opacity: 1,
      ease: "none",
      scrollTrigger: {
        trigger: certificado,
        start: "top 100%",
        end: "top 72%",
        scrub: true,
      },
    });
  }

  // A linha de cima de cada bloco se desenha da esquerda para a direita
  for (const bloco of $$(".curriculo__bloco")) {
    gsap.fromTo(bloco, { "--linha-desenhada": 0 }, {
      "--linha-desenhada": 1,
      ease: "none",
      scrollTrigger: {
        trigger: bloco,
        start: "top 95%",
        end: "top 70%",
        scrub: true,
      },
    });
  }
}


/* ---------- Contato: o título se alarga com a rolagem ---------- */

function iniciarContato() {
  const titulo = $(".contato__titulo");

  gsap.fromTo(titulo, { "--largura": 62 }, {
    "--largura": 125,
    ease: "none",
    scrollTrigger: {
      trigger: titulo,
      start: "top 95%",
      end: "top 45%",
      scrub: true,
    },
  });
}


/* ---------- Cor de fundo de cada seção ---------- */

// Criado por último, depois das partes que travam na tela,
// para que as posições já contem com esse espaço extra.
function iniciarTemas() {
  const secoes = $$("[data-tema]", $("main"));
  const linksDoMenu = $$(".cabecalho__link");
  const gatilhos = [];

  // Manda no tema a seção ativa mais abaixo na página
  // (perto do fim, duas seções podem estar ativas ao mesmo tempo).
  // Bem no topo nenhuma está ativa ainda: aí vale a última que já começou (a abertura)
  function aplicarTema() {
    const posicao = window.scrollY;
    const ativo = [...gatilhos].reverse().find((gatilho) => gatilho.isActive)
      || [...gatilhos].reverse().find((gatilho) => gatilho.start <= posicao)
      || gatilhos[0];

    if (!ativo) {
      return;
    }

    const secao = ativo.trigger;

    document.body.dataset.tema = secao.dataset.tema;

    for (const link of linksDoMenu) {
      if (link.hash === `#${secao.id}`) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  }

  for (const secao of secoes) {
    gatilhos.push(ScrollTrigger.create({
      trigger: secao,
      // "clamp": se a seção for curta demais para chegar a 55% da tela
      // (a última, em tablets e janelas estreitas), ela ativa no fim da página
      start: "clamp(top 55%)",
      end: "bottom 55%",
      // espera o quadro seguinte, quando todas as seções já foram atualizadas
      onToggle: () => requestAnimationFrame(aplicarTema),
    }));
  }
}


/* ---------- Início ---------- */

// O Debug e, no Ano-Novo, os fogos da última página
function iniciarDebug(rolagem = null) {
  if (ehAnoNovo()) {
    try {
      iniciarFogos();
    } catch (erro) {
      console.error(erro);
    }
  }

  iniciarMascote({ rolagem });
}

// O ano dos créditos vira sozinho. Sem JavaScript, vale o que está no HTML
function atualizarAno() {
  $(".rodape__ano").textContent = new Date().getFullYear();
}

function iniciar() {

  // A música e o fundo do cabeçalho não dependem das bibliotecas, então começam antes de tudo
  iniciarMusica($(".cabecalho__som"));
  iniciarCabecalho();
  atualizarAno();

  // Se as bibliotecas não carregarem, a página fica parada, mas completa
  if (!gsap || !ScrollTrigger) {
    raiz.classList.add("liberado");
    iniciarMenu();
    iniciarDebug();

    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const rolagem = iniciarRolagem();
  const midias = gsap.matchMedia();

  // Enquanto a tela de carregamento está na frente, a página não rola
  if (rolagem && !carregamento.aberta) {
    rolagem.stop();
    carregamento.aoAbrir(() => rolagem.start());
  }

  iniciarMenu({ rolagem });
  iniciarLinks(rolagem);
  iniciarDebug(rolagem);
  iniciarAbertura();
  iniciarProjeto();

  if (!menosMovimento) {
    iniciarTitulos();
    iniciarSobre();
    iniciarFoto();
    iniciarEstudos(midias);
    iniciarNegocios();
    iniciarCurriculo();
    iniciarContato();
  }

  iniciarTemas();

  // Quando a fonte termina de carregar, as medidas mudam: recalcula tudo
  document.fonts.ready.then(() => ScrollTrigger.refresh());
  recalcularQuandoMudarAltura();
}

// Se a altura da página muda depois de montada (a tela de carregamento sai,
// uma imagem termina de carregar), as animações presas à rolagem ficam com as
// medidas velhas: a última seção, por exemplo, deixava de trocar o tema.
// Então, quando a altura muda, recalcula tudo (uma vez, depois que parar de mudar).
function recalcularQuandoMudarAltura() {
  if (!("ResizeObserver" in window)) {
    return;
  }

  let alturaConhecida = document.documentElement.scrollHeight;
  let espera = 0;

  ScrollTrigger.addEventListener("refresh", () => {
    alturaConhecida = document.documentElement.scrollHeight;
  });

  new ResizeObserver(() => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      if (Math.abs(document.documentElement.scrollHeight - alturaConhecida) > 2) {
        ScrollTrigger.refresh();
      }
    }, 300);
  }).observe(document.body);
}

try {
  iniciar();
} finally {
  // Avisa a tela de carregamento que a página está montada (mesmo se algo falhar)
  carregamento.pronta();
}
