/* ==========================================================
   O avião do Ano-Novo

   Vez ou outra, a silhueta de um aviãozinho de pixel atravessa o
   céu da última página, atrás de tudo, puxando uma faixa que
   balança ao vento: "FELIZ 2027". O ano muda sozinho: em dezembro
   é o que vem; em janeiro, o que começou.

   O caminho é sempre a mesma diagonal suave, de baixo à esquerda
   até o alto à direita (ou o contrário), porque ali há mais céu
   livre e o texto da página não cobre a faixa.

   Quem desenha a cada quadro é o anonovo.js.
   ========================================================== */

const COR_DA_SILHUETA = "rgba(238, 234, 247, 0.16)";
const COR_DAS_LETRAS = "rgba(238, 234, 247, 0.5)";
const PRIMEIRA_VEZ = 6;          // segundos na última página até o avião passar
const INTERVALO = [40, 70];      // segundos entre uma passagem e outra
const CORDA = 7;                 // em pixels do desenho, como as medidas abaixo
const ALTURA_DA_FAIXA = 11;

// Olhando para a direita; para a esquerda, só o avião é espelhado (a faixa, não)
const AVIAO = [
  "xx.....................",
  "xxx.....xxxxxxxxx......",
  "xxxx......x...x........",
  ".xxxx....xxxxxxx.......",
  ".xxxxxxxxxx..x..xxxxx..",
  "..xxxxxxxxxxxxxxxxxxxx.",
  "....xxxxxxxxxxxxxxxxxx.",
  ".........xxxxxxxxxxx...",
  "...........x...x.......",
  "..........xxx.xxx......",
];
const MEIO_DO_AVIAO = 5;         // a linha do desenho em que a corda está presa
const HELICE = [[2, 7], [4, 3]]; // [linha, altura]: os dois quadros da hélice girando

const LETRAS = {
  F: ["xxxxx", "x....", "x....", "xxxx.", "x....", "x....", "x...."],
  E: ["xxxxx", "x....", "x....", "xxxx.", "x....", "x....", "xxxxx"],
  L: ["x....", "x....", "x....", "x....", "x....", "x....", "xxxxx"],
  I: ["xxx", ".x.", ".x.", ".x.", ".x.", ".x.", "xxx"],
  Z: ["xxxxx", "....x", "...x.", "..x..", ".x...", "x....", "xxxxx"],
  0: [".xxx.", "x...x", "x...x", "x...x", "x...x", "x...x", ".xxx."],
  1: ["..x..", ".xx..", "..x..", "..x..", "..x..", "..x..", ".xxx."],
  2: [".xxx.", "x...x", "....x", "...x.", "..x..", ".x...", "xxxxx"],
  3: ["xxxx.", "....x", "....x", ".xxx.", "....x", "....x", "xxxx."],
  4: ["x...x", "x...x", "x...x", "xxxxx", "....x", "....x", "....x"],
  5: ["xxxxx", "x....", "xxxx.", "....x", "....x", "x...x", ".xxx."],
  6: [".xxx.", "x....", "x....", "xxxx.", "x...x", "x...x", ".xxx."],
  7: ["xxxxx", "....x", "...x.", "..x..", "..x..", "..x..", "..x.."],
  8: [".xxx.", "x...x", "x...x", ".xxx.", "x...x", "x...x", ".xxx."],
  9: [".xxx.", "x...x", "x...x", ".xxxx", "....x", "....x", ".xxx."],
  " ": ["...", "...", "...", "...", "...", "...", "..."],
};

const sortear = (minimo, maximo) => minimo + Math.random() * (maximo - minimo);

export function anoDaFaixa(hoje = new Date()) {
  return hoje.getFullYear() + (hoje.getMonth() === 11 ? 1 : 0);
}

// O texto vira uma lista de colunas; cada coluna diz quais linhas estão acesas
function colunasDoTexto(texto) {
  const colunas = [];

  for (const letra of texto) {
    const desenho = LETRAS[letra];

    for (let x = 0; x < desenho[0].length; x += 1) {
      colunas.push(desenho.flatMap((linha, y) => (linha[x] === "x" ? [y] : [])));
    }

    colunas.push([]); // o espaço entre as letras
  }

  return colunas.slice(0, -1);
}

export function criarAviao() {
  const texto = colunasDoTexto(`FELIZ ${anoDaFaixa()}`);
  const larguraDaFaixa = texto.length + 12;
  const larguraDoAviao = AVIAO[0].length;
  const comprimento = larguraDaFaixa + CORDA + larguraDoAviao;

  let falta = PRIMEIRA_VEZ;
  let voo = null;

  function decolar(largura, cima, baixo) {
    // pouco céu à vista agora: tenta daqui a pouco
    if (baixo - cima < 200) {
      falta = 3;

      return;
    }

    const pixel = largura < 700 ? 2 : 3;
    const inclinacao = largura < 700 ? 0.1 : 0.2;
    const yEsquerda = baixo - sortear(45, 65);

    voo = {
      pixel,
      sentido: Math.random() < 0.5 ? 1 : -1,
      parte: 0,
      duracao: Math.min(20, Math.max(9, (largura + comprimento * pixel) / 95)),
      yEsquerda,
      yDireita: Math.max(cima + 40, yEsquerda - largura * inclinacao),
    };
  }

  /* Um quadro: "cima" e "baixo" são o céu à vista, em px da tela, e "topo", o alto
     da seção (o voo é contado a partir dele, para acompanhar a rolagem) */
  function desenhar(pincel, { dt, agora, largura, escala, topo, cima, baixo }) {
    if (!voo) {
      falta -= dt;

      if (falta > 0) {
        return;
      }

      decolar(largura, cima - topo, baixo - topo);

      if (!voo) {
        return;
      }
    }

    voo.parte += dt / voo.duracao;

    if (voo.parte >= 1) {
      voo = null;
      falta = sortear(...INTERVALO);

      return;
    }

    const { pixel, sentido, yEsquerda, yDireita } = voo;
    const caminho = largura + comprimento * pixel;

    // o nariz do avião vai na frente; o resto vem atrás dele
    const nariz = sentido > 0 ? voo.parte * caminho : largura - voo.parte * caminho;
    const alturaEm = (x) => topo + yEsquerda + (yDireita - yEsquerda) * (x / largura);
    const encaixar = (valor) => Math.round(valor * escala) / escala;

    // um retângulo encaixado nos pixels da tela, para não aparecer emenda
    const retangulo = (x, y, l, a) => {
      const esq = encaixar(x);
      const alto = encaixar(y);

      pincel.fillRect(esq, alto, encaixar(x + l) - esq, encaixar(y + a) - alto);
    };

    // a coluna que fica a "distancia" pixels atrás do nariz: onde começa, na tela
    const colunaEm = (distancia) => (sentido > 0 ? nariz - (distancia + 1) * pixel : nariz + distancia * pixel);


    /* O avião */

    const yDoAviao = alturaEm(colunaEm(larguraDoAviao / 2)) + Math.sin(agora * 1.6) * pixel - MEIO_DO_AVIAO * pixel;

    pincel.fillStyle = COR_DA_SILHUETA;

    for (let x = 0; x < larguraDoAviao; x += 1) {
      const esq = colunaEm(larguraDoAviao - 1 - x);

      AVIAO.forEach((linha, y) => {
        if (linha[x] === "x") {
          retangulo(esq, yDoAviao + y * pixel, pixel, pixel);
        }
      });
    }

    const [linhaDaHelice, alturaDaHelice] = HELICE[Math.floor(agora / 0.08) % 2];

    retangulo(colunaEm(0), yDoAviao + linhaDaHelice * pixel, pixel, alturaDaHelice * pixel);


    /* A corda e a faixa: cada coluna sobe e desce com o vento, mais longe do avião, mais */

    const meioEm = (distancia) => {
      const solta = Math.min(1, (distancia - larguraDoAviao) / 30);
      const onda = Math.sin(distancia * 0.13 - agora * 4) * 1.6 * solta;
      const base = alturaEm(colunaEm(distancia)) + Math.sin(agora * 1.6 - distancia * 0.02) * pixel;

      return Math.round(base / pixel + onda) * pixel;
    };

    for (let i = 0; i < CORDA; i += 1) {
      const distancia = larguraDoAviao + i;

      retangulo(colunaEm(distancia), meioEm(distancia), pixel, pixel);
    }

    for (let i = 0; i < larguraDaFaixa; i += 1) {
      const distancia = larguraDoAviao + CORDA + i;
      const esq = colunaEm(distancia);
      const alto = meioEm(distancia) - Math.floor(ALTURA_DA_FAIXA / 2) * pixel;
      const fimDaFaixa = i - (larguraDaFaixa - 5); // a ponta de trás é cortada em V

      pincel.fillStyle = COR_DA_SILHUETA;

      if (fimDaFaixa >= 0) {
        const pedaco = ALTURA_DA_FAIXA / 2 - fimDaFaixa - 0.5;

        retangulo(esq, alto, pixel, pedaco * pixel);
        retangulo(esq, alto + (ALTURA_DA_FAIXA - pedaco) * pixel, pixel, pedaco * pixel);
      } else {
        retangulo(esq, alto, pixel, ALTURA_DA_FAIXA * pixel);
      }

      // a mensagem se lê sempre da esquerda para a direita, para qualquer lado que ele voe
      const coluna = texto[sentido > 0 ? texto.length + 2 - i : i - 3];

      if (coluna) {
        pincel.fillStyle = COR_DAS_LETRAS;
        coluna.forEach((y) => retangulo(esq, alto + (y + 2) * pixel, pixel, pixel));
      }
    }
  }

  return {
    desenhar,

    // a última página saiu da tela: da próxima vez, ele passa de novo logo
    pousar() {
      voo = null;
      falta = PRIMEIRA_VEZ;
    },
  };
}
