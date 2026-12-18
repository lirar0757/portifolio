/* ==========================================================
   Cena 3D da abertura

   Centenas de cartões (como folhas, mensagens e pedidos)
   começam espalhados e girando. Conforme a página rola, cada
   um voa para o seu lugar e eles formam cinco pilhas
   organizadas, uma para cada coisa que os meus projetos
   colocam em ordem: pedidos, arquivos, agenda, e-mails e
   mensagens.

   Feito com Three.js. Todos os cartões são desenhados de uma
   vez só (InstancedMesh), o que deixa a cena leve até no celular.
   ========================================================== */

import {
  AmbientLight,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Fog,
  InstancedMesh,
  MathUtils,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  Quaternion,
  Scene,
  Shape,
  Vector3,
  WebGLRenderer,
} from "../vendor/three.min.js";


/* ---------- Configuração ---------- */

// Na mesma ordem dos rótulos do HTML: Pedidos, Arquivos, Agenda, E-mails, Mensagens
const CORES_DAS_PILHAS = [
  "#8B6CF0",
  "#B69CFF",
  "#EEEAF7",
  "#6E56C9",
  "#D9D3EA",
];

const COR_DO_FUNDO = "#100E17";

const CARTAO = {
  largura: 1,
  altura: 1.3,
  espessura: 0.03,
  raio: 0.08,
};

// Medidas das pilhas. No celular a tela é estreita, então as
// pilhas ficam mais juntas e cada uma tem menos cartões.
const ARRUMACAO = {
  computador: {
    cartoesPorPilha: 32,
    distanciaEntrePilhas: 2.3,
    subidaPorCartao: 0.1,
    recuoPorCartao: 0.1,
    centroDaPilha: 1.2,
    cameraMinima: 14,
  },

  celular: {
    cartoesPorPilha: 22,
    distanciaEntrePilhas: 1.45,
    subidaPorCartao: 0.1,
    recuoPorCartao: 0.1,
    centroDaPilha: 3.6,
    cameraMinima: 18,
  },
};

const INCLINACAO_DA_PILHA = -0.2;   // cartões arrumados levemente deitados para trás
const ABERTURA_DA_CAMERA = 35;      // graus


/* ---------- Funções de apoio ---------- */

// Sorteio com semente: os cartões caem sempre nos mesmos lugares,
// então a cena é igual toda vez que a página abre.
function criarSorteio(semente) {
  return function sortear() {
    semente |= 0;
    semente = (semente + 0x6d2b79f5) | 0;

    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Suaviza o começo e o fim de um movimento (0 → 1)
function suavizar(t) {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// Cartão retangular com cantos arredondados
function criarFormaDoCartao() {
  const { largura, altura, espessura, raio } = CARTAO;
  const x = -largura / 2;
  const y = -altura / 2;

  const forma = new Shape();

  forma.moveTo(x + raio, y);
  forma.lineTo(x + largura - raio, y);
  forma.quadraticCurveTo(x + largura, y, x + largura, y + raio);
  forma.lineTo(x + largura, y + altura - raio);
  forma.quadraticCurveTo(x + largura, y + altura, x + largura - raio, y + altura);
  forma.lineTo(x + raio, y + altura);
  forma.quadraticCurveTo(x, y + altura, x, y + altura - raio);
  forma.lineTo(x, y + raio);
  forma.quadraticCurveTo(x, y, x + raio, y);

  const geometria = new ExtrudeGeometry(forma, {
    depth: espessura,
    bevelEnabled: false,
    curveSegments: 4,
  });

  geometria.center();

  return geometria;
}


/* ---------- Cena ---------- */

/**
 * Monta a cena no <canvas> e devolve os controles dela.
 * Devolve null se o navegador não tiver WebGL.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {object} opcoes
 * @param {HTMLElement[]} opcoes.rotulos   nomes que aparecem embaixo de cada pilha
 * @param {boolean} opcoes.parada          true para quem pediu menos movimento
 */
export function criarCena(canvas, { rotulos = [], parada = false } = {}) {

  let renderizador;

  try {
    renderizador = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: window.devicePixelRatio < 2,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  const celular = window.matchMedia("(max-width: 760px)").matches;
  const arrumacao = celular ? ARRUMACAO.celular : ARRUMACAO.computador;
  const quantidadeDePilhas = CORES_DAS_PILHAS.length;
  const totalDeCartoes = arrumacao.cartoesPorPilha * quantidadeDePilhas;

  renderizador.setClearColor(0x000000, 0);
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio, celular ? 1.75 : 2));


  /* Cena, câmera e luzes */

  const cena = new Scene();
  cena.fog = new Fog(COR_DO_FUNDO, 12, 32);

  const camera = new PerspectiveCamera(ABERTURA_DA_CAMERA, 1, 0.1, 100);

  const luzAmbiente = new AmbientLight("#FFFFFF", 0.9);
  const luzPrincipal = new DirectionalLight("#FFFFFF", 1.6);
  const luzLilas = new DirectionalLight("#8B6CF0", 1.4);

  luzPrincipal.position.set(4, 6, 8);
  luzLilas.position.set(-6, -3, -4);

  cena.add(luzAmbiente, luzPrincipal, luzLilas);


  /* Cartões */

  const material = new MeshStandardMaterial({
    roughness: 0.42,
    metalness: 0.08,
  });

  const cartoes = new InstancedMesh(criarFormaDoCartao(), material, totalDeCartoes);
  cena.add(cartoes);


  /* Onde cada cartão fica bagunçado e onde fica arrumado */

  const sortear = criarSorteio(757);
  const dados = [];
  const cor = new Color();

  for (let i = 0; i < totalDeCartoes; i++) {
    const pilha = i % quantidadeDePilhas;
    const posicaoNaPilha = Math.floor(i / quantidadeDePilhas);

    // Espalhados num volume maior que a tela, mais para o fundo
    const bagunca = new Vector3(
      (sortear() - 0.5) * (celular ? 10 : 22),
      (sortear() - 0.5) * (celular ? 15 : 11) + (celular ? 2 : 0.6),
      -14 + sortear() * 15,
    );

    const giroBagunca = new Quaternion().setFromAxisAngle(
      new Vector3(sortear() - 0.5, sortear() - 0.5, sortear() - 0.5).normalize(),
      sortear() * Math.PI * 2,
    );

    dados.push({
      pilha,
      posicaoNaPilha,
      bagunca,
      giroBagunca,
      arrumado: new Vector3(),
      giroArrumado: new Quaternion(),
      eixoDoGiro: new Vector3(sortear() - 0.5, sortear() - 0.5, sortear() - 0.5).normalize(),
      velocidadeDoGiro: 0.15 + sortear() * 0.35,
      fase: sortear() * Math.PI * 2,
      atraso: (posicaoNaPilha / arrumacao.cartoesPorPilha) * 0.45 + sortear() * 0.12,
      atrasoDeEntrada: sortear(),
    });

    // Cada cartão tem um tom levemente diferente, para as bordas
    // aparecerem quando eles estiverem empilhados
    cor.set(CORES_DAS_PILHAS[pilha]).offsetHSL(0, 0, (sortear() - 0.5) * 0.09);
    cartoes.setColorAt(i, cor);
  }

  cartoes.instanceColor.needsUpdate = true;

  function calcularPilhas() {
    const giro = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), INCLINACAO_DA_PILHA);
    const alturaDaPilha = (arrumacao.cartoesPorPilha - 1) * arrumacao.subidaPorCartao;
    const base = arrumacao.centroDaPilha - alturaDaPilha / 2;

    for (const cartao of dados) {
      cartao.arrumado.set(
        (cartao.pilha - (quantidadeDePilhas - 1) / 2) * arrumacao.distanciaEntrePilhas,
        base + cartao.posicaoNaPilha * arrumacao.subidaPorCartao,
        -cartao.posicaoNaPilha * arrumacao.recuoPorCartao,
      );

      cartao.giroArrumado.copy(giro);
    }

    return base;
  }

  const baseDasPilhas = calcularPilhas();


  /* Estado que muda com a rolagem, a entrada e o mouse */

  let progresso = 0;                // 0 = bagunça, 1 = tudo arrumado
  let entrada = parada ? 1 : 0;     // 0 = cartões invisíveis, 1 = todos na tela
  let ponteiroX = 0;
  let ponteiroY = 0;
  let cameraX = 0;
  let cameraY = 0;

  let visivel = true;
  let pausada = false;              // coberta pela tela de carregamento
  let jaDesenhou = false;
  let precisaDesenhar = true;
  let quadro = 0;
  let largura = 1;
  let alturaDaTela = 1;

  const auxiliar = new Object3D();
  const giroDoMomento = new Quaternion();
  const giroExtra = new Quaternion();
  const ponto = new Vector3();


  /* Tamanho da tela */

  function ajustarTamanho() {
    largura = canvas.clientWidth || window.innerWidth;
    alturaDaTela = canvas.clientHeight || window.innerHeight;

    renderizador.setSize(largura, alturaDaTela, false);

    camera.aspect = largura / alturaDaTela;

    // Afasta a câmera até as cinco pilhas caberem na largura da tela
    const larguraDasPilhas = (quantidadeDePilhas - 1) * arrumacao.distanciaEntrePilhas + CARTAO.largura;
    const tangente = Math.tan(MathUtils.degToRad(ABERTURA_DA_CAMERA / 2));
    const distanciaParaCaber = (larguraDasPilhas / 2) * 1.18 / (tangente * camera.aspect);
    const distancia = Math.max(arrumacao.cameraMinima, distanciaParaCaber);

    camera.position.z = distancia;
    camera.updateProjectionMatrix();

    cena.fog.near = distancia - 2;
    cena.fog.far = distancia + 18;

    pedirDesenho();
  }


  /* Rótulos embaixo das pilhas */

  function posicionarRotulos() {
    if (!rotulos.length) {
      return;
    }

    for (let pilha = 0; pilha < rotulos.length; pilha++) {
      ponto.set(
        (pilha - (quantidadeDePilhas - 1) / 2) * arrumacao.distanciaEntrePilhas,
        baseDasPilhas - CARTAO.altura / 2 - 0.4,
        0,
      );

      ponto.project(camera);

      const x = (ponto.x * 0.5 + 0.5) * largura;
      const y = (-ponto.y * 0.5 + 0.5) * alturaDaTela;

      rotulos[pilha].style.transform = `translate(${x}px, ${y}px) translate(-50%, 0)`;
    }
  }


  /* Desenho de cada quadro */

  function desenhar(tempo) {
    const segundos = tempo / 1000;
    const balanco = parada ? 0 : 1;

    // O mouse puxa a cena: a câmera anda para o lado do ponteiro e o
    // conjunto de cartões gira na direção dele. Com tudo arrumado, o
    // efeito fica mais fraco, para as pilhas não saírem do lugar.
    const forca = 1 - progresso * 0.7;

    cameraX += (ponteiroX * 2.6 * forca - cameraX) * 0.06;
    cameraY += (ponteiroY * 1.5 * forca - cameraY) * 0.06;

    cartoes.rotation.y += (ponteiroX * 0.35 * (1 - progresso) - cartoes.rotation.y) * 0.06;
    cartoes.rotation.x += (-ponteiroY * 0.22 * (1 - progresso) - cartoes.rotation.x) * 0.06;

    camera.position.x = cameraX;
    camera.position.y = cameraY;
    camera.lookAt(0, 0, 0);

    for (let i = 0; i < totalDeCartoes; i++) {
      const cartao = dados[i];

      // Cada cartão começa a se arrumar num momento diferente
      const avanco = MathUtils.clamp((progresso - cartao.atraso) / (1 - 0.57), 0, 1);
      const arrumado = suavizar(avanco);
      const solto = 1 - arrumado;

      // Enquanto estão soltos, os cartões flutuam e giram
      const flutuacao = Math.sin(segundos * 0.6 + cartao.fase) * 0.25 * solto * balanco;

      auxiliar.position.lerpVectors(cartao.bagunca, cartao.arrumado, arrumado);
      auxiliar.position.y += flutuacao;

      giroExtra.setFromAxisAngle(cartao.eixoDoGiro, segundos * cartao.velocidadeDoGiro * balanco);
      giroDoMomento.copy(cartao.giroBagunca).multiply(giroExtra);
      giroDoMomento.slerp(cartao.giroArrumado, arrumado);
      auxiliar.quaternion.copy(giroDoMomento);

      // Entrada: os cartões surgem um a um quando a página abre
      const surgir = suavizar(MathUtils.clamp((entrada * 1.6 - cartao.atrasoDeEntrada * 0.6), 0, 1));
      auxiliar.scale.setScalar(Math.max(surgir, 0.0001));

      auxiliar.updateMatrix();
      cartoes.setMatrixAt(i, auxiliar.matrix);
    }

    cartoes.instanceMatrix.needsUpdate = true;

    renderizador.render(cena, camera);
    posicionarRotulos();
  }

  // Algo mudou: pede um desenho (e liga o laço, se ele estiver parado)
  function pedirDesenho() {
    precisaDesenhar = true;

    if (!quadro) {
      quadro = requestAnimationFrame(repetir);
    }
  }

  // Cada quadro. O laço para sozinho quando não há o que desenhar e
  // volta pelo pedirDesenho(), sem acordar o processador à toa:
  // - fora da tela
  // - coberta pela tela de carregamento (depois do primeiro quadro,
  //   que já prepara tudo na placa de vídeo)
  // - com menos movimento, quando nada mudou
  function repetir(tempo) {
    quadro = 0;

    if (!visivel || (pausada && jaDesenhou) || (parada && !precisaDesenhar)) {
      return;
    }

    precisaDesenhar = false;
    jaDesenhou = true;
    desenhar(tempo);

    if (!parada) {
      quadro = requestAnimationFrame(repetir);
    }
  }


  /* Eventos */

  function aoMoverPonteiro(evento) {
    if (evento.pointerType !== "mouse") {
      return;
    }

    ponteiroX = (evento.clientX / window.innerWidth) * 2 - 1;
    ponteiroY = -((evento.clientY / window.innerHeight) * 2 - 1);
  }

  const observadorDeTamanho = new ResizeObserver(ajustarTamanho);
  observadorDeTamanho.observe(canvas);

  // Para de desenhar quando a abertura sai da tela (economiza bateria)
  const observadorDeVisibilidade = new IntersectionObserver(([registro]) => {
    visivel = registro.isIntersecting;
    pedirDesenho();
  });
  observadorDeVisibilidade.observe(canvas);

  if (!parada) {
    window.addEventListener("pointermove", aoMoverPonteiro, { passive: true });
  }

  ajustarTamanho();


  /* Controles usados pelo principal.js */

  return {
    definirProgresso(valor) {
      progresso = MathUtils.clamp(valor, 0, 1);
      pedirDesenho();
    },

    definirEntrada(valor) {
      entrada = MathUtils.clamp(valor, 0, 1);
      pedirDesenho();
    },

    // true enquanto a tela de carregamento cobre a cena
    pausar(sim) {
      pausada = sim;
      pedirDesenho();
    },

    destruir() {
      cancelAnimationFrame(quadro);
      observadorDeTamanho.disconnect();
      observadorDeVisibilidade.disconnect();
      window.removeEventListener("pointermove", aoMoverPonteiro);
      cartoes.geometry.dispose();
      material.dispose();
      renderizador.dispose();
    },
  };
}
