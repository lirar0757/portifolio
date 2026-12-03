/* ==========================================================
   Portfólio de Rafael Lira — comportamento da página

   Bibliotecas (pasta vendor/):
   - Lenis: deixa a rolagem suave
   - GSAP + ScrollTrigger: animações ligadas à rolagem
   - Three.js: a cena 3D da abertura (ver cena.js)

   Tudo aqui é um "extra". Sem JavaScript, a página continua
   completa e legível, só que parada.
   ========================================================== */

import { criarCena } from "./cena.js";
import { iniciarMenu } from "./menu.js";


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

  const rolagem = new Lenis({
    lerp: 0.09,
    anchors: true,
    autoRaf: false,
  });

  // O GSAP comanda o relógio, e o ScrollTrigger fica sabendo de cada passo da rolagem
  rolagem.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((tempo) => rolagem.raf(tempo * 1000));
  gsap.ticker.lagSmoothing(0);

  return rolagem;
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

  const letras = $$(".abertura__linha", nome).flatMap(separarLetras);

  raiz.classList.add("liberado");

  // Quem pediu menos movimento vê a cena parada, sem animação
  if (menosMovimento) {
    return;
  }


  /* Entrada: o nome sobe letra por letra e os cartões aparecem */

  const entrada = gsap.timeline({ delay: 0.15 });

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


/* ---------- Projeto: a imagem troca conforme o passo ---------- */

function iniciarProjeto(midias) {
  const passos = $$(".passo");
  const imagens = $$(".projeto__imagem");

  function ativarPasso(indiceAtivo) {
    passos.forEach((passo, indice) => {
      passo.classList.toggle("passo--ativo", indice === indiceAtivo);
    });

    imagens.forEach((imagem, indice) => {
      imagem.classList.toggle("projeto__imagem--ativa", indice === indiceAtivo);
    });
  }

  // Só no computador: no celular cada passo já mostra a própria imagem
  midias.add("(min-width: 761px)", () => {
    passos.forEach((passo, indice) => {
      ScrollTrigger.create({
        trigger: passo,
        start: "top 60%",
        end: "bottom 60%",
        onToggle: (gatilho) => {
          if (gatilho.isActive) {
            ativarPasso(indice);
          }
        },
      });
    });
  });
}


/* ---------- Em construção: os projetos passam para o lado ---------- */

function iniciarEstudos(midias) {
  const secao = $(".estudos");
  const trilho = $(".estudos__trilho");

  midias.add("(min-width: 761px)", () => {
    const distancia = () => Math.max(0, trilho.scrollWidth - window.innerWidth);

    gsap.to(trilho, {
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

  for (const secao of secoes) {
    ScrollTrigger.create({
      trigger: secao,
      start: "top 55%",
      end: "bottom 55%",
      onToggle: (gatilho) => {
        if (!gatilho.isActive) {
          return;
        }

        document.body.dataset.tema = secao.dataset.tema;

        for (const link of linksDoMenu) {
          if (link.hash === `#${secao.id}`) {
            link.setAttribute("aria-current", "true");
          } else {
            link.removeAttribute("aria-current");
          }
        }
      },
    });
  }
}


/* ---------- Início ---------- */

function iniciar() {

  // Se as bibliotecas não carregarem, a página fica parada, mas completa
  if (!gsap || !ScrollTrigger) {
    raiz.classList.add("liberado");
    iniciarMenu();

    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  const rolagem = iniciarRolagem();
  const midias = gsap.matchMedia();

  iniciarMenu({ rolagem });
  iniciarAbertura();
  iniciarProjeto(midias);

  if (!menosMovimento) {
    iniciarSobre();
    iniciarEstudos(midias);
    iniciarNegocios();
    iniciarContato();
  }

  iniciarTemas();

  // Quando a fonte termina de carregar, as medidas mudam: recalcula tudo
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}

iniciar();
