/* ==========================================================
   Música de fundo

   Uma trilha ambiente original, no clima "gelo e vidro",
   tocada bem baixinho. Ela não vem de um arquivo: é gerada
   na hora pelo próprio navegador (Web Audio), então nunca se
   repete igual e não pesa nada no carregamento.

   As camadas:
   - pad: acordes lentos em Ré maior, com sintetizadores
     levemente desafinados entre si e um filtro que "respira"
   - baixo: a nota de cada acorde, bem grave e suave
   - sinos de vidro: notas soltas da escala pentatônica, que
     aparecem ao acaso, com eco e reverberação
   - ar e vento: chiado filtrado, quase imperceptível

   Regras de reprodução:
   - a música vem ligada; só não toca para quem desligar
   - navegadores só deixam tocar som depois que a pessoa
     interage com a página (rolar com a roda do mouse não
     conta); por isso, na maioria deles, a música começa no
     primeiro clique, toque ou tecla, com entrada bem suave.
     Onde o navegador já libera o som, ela começa na hora.
   - o botão "Som" do cabeçalho mostra a escolha (barrinhas
     em pé = ligado, dançando = tocando, deitadas = desligado),
     liga e desliga, e o site lembra a escolha
   - com a aba escondida, a música pausa
   ========================================================== */


/* ---------- Configuração ---------- */

export const VOLUME = 0.21;         // volume geral: deixa a trilha em torno de -31 LUFS (bem baixo)
const ENTRADA = 6;                   // segundos para o som chegar ao volume
const SAIDA = 1.5;                   // segundos para sumir ao desligar

const DURACAO_DO_ACORDE = 10;        // segundos de cada acorde
const ATAQUE_DO_ACORDE = 4;
const SOLTURA_DO_ACORDE = 6;         // os acordes se sobrepõem na troca
const PASSO_DO_SINO = 0.75;          // grade dos sinos (80 batidas por minuto)

// Notas em MIDI (60 = Dó central). Ré maior: Dmaj9, Bm11, Gmaj7(#11), A(add9), Em9
const ACORDES = [
  { baixo: 38, notas: [50, 57, 61, 64, 66] },
  { baixo: 35, notas: [47, 54, 57, 62, 64] },
  { baixo: 43, notas: [50, 54, 59, 61, 66] },
  { baixo: 45, notas: [52, 57, 59, 61, 64] },
  { baixo: 38, notas: [50, 57, 61, 64, 66] },
  { baixo: 35, notas: [47, 54, 57, 62, 64] },
  { baixo: 40, notas: [50, 54, 55, 59, 62] },
  { baixo: 45, notas: [52, 57, 59, 61, 64] },
];

// Pentatônica de Ré (Ré, Mi, Fá#, Lá, Si), no agudo
const NOTAS_DO_SINO = [74, 76, 78, 81, 83, 86, 88];

const MIXAGEM = {
  pad: 0.03,
  baixo: 0.045,
  sino: 0.07,
  ar: 0.005,
  vento: 0.018,
  reverb: 0.6,
  eco: 0.3,
};

const CHAVE_DA_PREFERENCIA = "musica-de-fundo";


/* ---------- Funções de apoio ---------- */

function frequencia(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function entre(minimo, maximo) {
  return minimo + Math.random() * (maximo - minimo);
}

// Os sons de ruído (reverberação e ar) são calculados uma vez só, numa
// hora em que a página está à toa, e não no clique (que travaria a tela)
const TAXA_DAS_AMOSTRAS = 48000;
let amostras = null;

// Sorteio rápido (xorshift), bem mais leve que Math.random para meio milhão de números
function criarRuidoRapido(semente) {
  let x = semente;

  return function proximo() {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;

    return (x >>> 0) / 2147483648 - 1;
  };
}

export function prepararAmostras() {
  if (amostras) {
    return amostras;
  }

  const sorteio = criarRuidoRapido(2463534242);

  // Reverberação de uma sala grande e escura: ruído que se apaga aos poucos
  const segundosDaSala = 3.2;
  const tamanhoDaSala = Math.floor(TAXA_DAS_AMOSTRAS * segundosDaSala);
  const sala = [0, 1].map(() => {
    const dados = new Float32Array(tamanhoDaSala);
    let suavizado = 0;

    for (let i = 0; i < tamanhoDaSala; i++) {
      const t = i / TAXA_DAS_AMOSTRAS;
      const queda = Math.pow(1 - t / segundosDaSala, 2) * Math.exp(-t * 1.1);

      // Filtro simples: tira o brilho do ruído, para a cauda soar macia
      suavizado += (sorteio() - suavizado) * 0.3;
      dados[i] = t < 0.02 ? 0 : suavizado * queda;
    }

    return dados;
  });

  // Chiado branco, para o ar e o vento
  const tamanhoDoRuido = TAXA_DAS_AMOSTRAS * 2;
  const ruido = [0, 1].map(() => {
    const dados = new Float32Array(tamanhoDoRuido);

    for (let i = 0; i < tamanhoDoRuido; i++) {
      dados[i] = sorteio();
    }

    return dados;
  });

  amostras = { sala, ruido };

  return amostras;
}

// Leva as amostras para a taxa do aparelho (44.1 kHz, 48 kHz...), que
// só se descobre ao criar o contexto de áudio. A reverberação exige isso.
function converterTaxa(dados, taxaNova) {
  if (taxaNova === TAXA_DAS_AMOSTRAS) {
    return dados;
  }

  const razao = TAXA_DAS_AMOSTRAS / taxaNova;
  const tamanho = Math.floor(dados.length / razao);
  const convertido = new Float32Array(tamanho);

  for (let i = 0; i < tamanho; i++) {
    const posicao = i * razao;
    const antes = Math.floor(posicao);
    const depois = Math.min(antes + 1, dados.length - 1);
    const fracao = posicao - antes;

    convertido[i] = dados[antes] + (dados[depois] - dados[antes]) * fracao;
  }

  return convertido;
}

function criarBuffer(contexto, canais) {
  const taxa = contexto.sampleRate;
  const convertidos = canais.map((dados) => converterTaxa(dados, taxa));
  const buffer = contexto.createBuffer(2, convertidos[0].length, taxa);

  convertidos.forEach((dados, canal) => buffer.copyToChannel(dados, canal));

  return buffer;
}

// Oscilador lento que mexe num parâmetro (ex.: o filtro "respirando")
function criarOndulacao(contexto, frequenciaEmHz, profundidade, destino) {
  const oscilador = contexto.createOscillator();
  const intensidade = contexto.createGain();

  oscilador.frequency.value = frequenciaEmHz;
  intensidade.gain.value = profundidade;
  oscilador.connect(intensidade).connect(destino);
  oscilador.start();

  return oscilador;
}

function filtro(contexto, tipo, frequenciaEmHz, q = 0.7) {
  const novo = contexto.createBiquadFilter();

  novo.type = tipo;
  novo.frequency.value = frequenciaEmHz;
  novo.Q.value = q;

  return novo;
}

function ganho(contexto, valor) {
  const novo = contexto.createGain();

  novo.gain.value = valor;

  return novo;
}

// Solta o nó da memória depois que ele termina de tocar
function limparAoTerminar(fonte, ...nos) {
  fonte.addEventListener("ended", () => {
    fonte.disconnect();
    nos.forEach((no) => no.disconnect());
  });
}


/* ---------- A trilha ---------- */

/**
 * Monta a trilha num contexto de áudio e devolve o "agendador".
 * Funciona tanto ao vivo (AudioContext) quanto gravando (OfflineAudioContext).
 *
 * @param {BaseAudioContext} contexto
 * @param {AudioNode} saida   para onde vai o som pronto
 */
export function criarTrilha(contexto, saida) {

  /* Saída: um compressor leve segura os picos */

  const mestre = ganho(contexto, 1);
  const compressor = contexto.createDynamicsCompressor();

  compressor.threshold.value = -22;
  compressor.knee.value = 12;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.05;
  compressor.release.value = 0.6;

  mestre.connect(compressor).connect(saida);


  /* Reverberação e eco */

  const reverb = contexto.createConvolver();
  const envioReverb = ganho(contexto, MIXAGEM.reverb);

  const { sala, ruido: chiado } = prepararAmostras();

  reverb.buffer = criarBuffer(contexto, sala);
  envioReverb.connect(reverb).connect(mestre);

  const eco = contexto.createDelay(2);
  const retornoDoEco = ganho(contexto, 0.38);
  const filtroDoEco = filtro(contexto, "lowpass", 2600);
  const envioEco = ganho(contexto, MIXAGEM.eco);

  eco.delayTime.value = PASSO_DO_SINO * 0.75;
  envioEco.connect(eco);
  eco.connect(filtroDoEco);
  filtroDoEco.connect(retornoDoEco).connect(eco);
  filtroDoEco.connect(mestre);
  filtroDoEco.connect(envioReverb);


  /* Grupos de cada camada */

  // Pad: um filtro que abre e fecha devagar, como uma respiração
  const filtroDoPad = filtro(contexto, "lowpass", 950, 0.4);
  const grupoDoPad = ganho(contexto, 1);

  grupoDoPad.connect(filtroDoPad);
  filtroDoPad.connect(mestre);
  filtroDoPad.connect(envioReverb);

  const grupoDoBaixo = ganho(contexto, 1);
  grupoDoBaixo.connect(filtro(contexto, "lowpass", 240)).connect(mestre);

  const grupoDoSino = ganho(contexto, 1);
  const filtroDoSino = filtro(contexto, "highpass", 300);

  grupoDoSino.connect(filtroDoSino);
  filtroDoSino.connect(mestre);
  filtroDoSino.connect(envioReverb);
  filtroDoSino.connect(envioEco);


  /* Ar e vento: chiado filtrado que nunca para */

  const ruido = criarBuffer(contexto, chiado);

  const fonteDoAr = contexto.createBufferSource();
  const volumeDoAr = ganho(contexto, MIXAGEM.ar);

  fonteDoAr.buffer = ruido;
  fonteDoAr.loop = true;
  fonteDoAr.connect(filtro(contexto, "bandpass", 5500, 0.7)).connect(volumeDoAr);
  volumeDoAr.connect(mestre);
  volumeDoAr.connect(envioReverb);

  const fonteDoVento = contexto.createBufferSource();
  const filtroDoVento = filtro(contexto, "lowpass", 450, 1.2);
  const volumeDoVento = ganho(contexto, MIXAGEM.vento);

  fonteDoVento.buffer = ruido;
  fonteDoVento.loop = true;
  fonteDoVento.playbackRate.value = 0.5;
  fonteDoVento.connect(filtroDoVento).connect(volumeDoVento).connect(mestre);

  const ondulacoes = [
    criarOndulacao(contexto, 0.035, 380, filtroDoPad.frequency),
    criarOndulacao(contexto, 0.045, 220, filtroDoVento.frequency),
    criarOndulacao(contexto, 0.06, MIXAGEM.vento * 0.6, volumeDoVento.gain),
    criarOndulacao(contexto, 0.08, MIXAGEM.ar * 0.5, volumeDoAr.gain),
  ];

  const inicio = contexto.currentTime + 0.05;

  fonteDoAr.start(inicio);
  fonteDoVento.start(inicio);


  /* Notas */

  function tocarAcorde(acorde, t) {
    const fim = t + DURACAO_DO_ACORDE;
    const parada = fim + SOLTURA_DO_ACORDE;

    // Cada nota do pad: dois "serrotes" levemente desafinados, abertos no estéreo
    acorde.notas.forEach((midi, indice) => {
      const envelope = contexto.createGain();
      const lado = contexto.createStereoPanner();

      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(MIXAGEM.pad, t + ATAQUE_DO_ACORDE);
      envelope.gain.setValueAtTime(MIXAGEM.pad, fim);
      envelope.gain.linearRampToValueAtTime(0, parada);

      lado.pan.value = (indice / (acorde.notas.length - 1)) * 1.2 - 0.6;
      envelope.connect(lado).connect(grupoDoPad);

      const osciladores = [-7, 6].map((desvio) => {
        const oscilador = contexto.createOscillator();

        oscilador.type = "sawtooth";
        oscilador.frequency.value = frequencia(midi);
        oscilador.detune.value = desvio + entre(-2, 2);
        oscilador.connect(envelope);
        oscilador.start(t);
        oscilador.stop(parada + 0.05);

        return oscilador;
      });

      limparAoTerminar(osciladores[0], osciladores[1], envelope, lado);
    });

    // Baixo: senoide com um pouco de triângulo uma oitava acima
    const envelopeDoBaixo = contexto.createGain();

    envelopeDoBaixo.gain.setValueAtTime(0, t);
    envelopeDoBaixo.gain.linearRampToValueAtTime(MIXAGEM.baixo, t + ATAQUE_DO_ACORDE * 0.8);
    envelopeDoBaixo.gain.setValueAtTime(MIXAGEM.baixo, fim);
    envelopeDoBaixo.gain.linearRampToValueAtTime(0, parada - 1);
    envelopeDoBaixo.connect(grupoDoBaixo);

    [["sine", 1, 1], ["triangle", 2, 0.25]].forEach(([tipo, multiplo, nivel]) => {
      const oscilador = contexto.createOscillator();
      const volume = ganho(contexto, nivel);

      oscilador.type = tipo;
      oscilador.frequency.value = frequencia(acorde.baixo) * multiplo;
      oscilador.connect(volume).connect(envelopeDoBaixo);
      oscilador.start(t);
      oscilador.stop(parada);
      limparAoTerminar(oscilador, volume);
    });
  }

  // Sino de vidro: síntese FM com uma razão "torta" (3,5), que soa como gelo
  function tocarSino(midi, t, forca) {
    const f = frequencia(midi);
    const portadora = contexto.createOscillator();
    const modulador = contexto.createOscillator();
    const indice = contexto.createGain();
    const envelope = contexto.createGain();
    const lado = contexto.createStereoPanner();

    portadora.frequency.value = f;
    modulador.frequency.value = f * 3.5;

    indice.gain.setValueAtTime(f * 1.3 * forca, t);
    indice.gain.exponentialRampToValueAtTime(f * 0.01, t + 1.6);

    envelope.gain.setValueAtTime(0.0001, t);
    envelope.gain.exponentialRampToValueAtTime(MIXAGEM.sino * forca, t + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, t + 4);

    lado.pan.value = entre(-0.7, 0.7);

    modulador.connect(indice).connect(portadora.frequency);
    portadora.connect(envelope).connect(lado).connect(grupoDoSino);

    modulador.start(t);
    portadora.start(t);
    modulador.stop(t + 4.1);
    portadora.stop(t + 4.1);

    limparAoTerminar(portadora, modulador, indice, envelope, lado);
  }


  /* Agendamento: as notas são marcadas um pouco antes da hora */

  let proximoAcorde = inicio;
  let indiceDoAcorde = 0;
  let proximoPasso = inicio + DURACAO_DO_ACORDE * 0.4;
  let ultimaNota = -1;

  function escolherNota() {
    // Prefere notas do meio da lista e evita repetir a anterior
    let indice;

    do {
      indice = Math.min(NOTAS_DO_SINO.length - 1, Math.floor((Math.random() + Math.random()) / 2 * NOTAS_DO_SINO.length));
    } while (indice === ultimaNota);

    ultimaNota = indice;

    return indice;
  }

  function agendarAte(fim) {
    while (proximoAcorde < fim) {
      tocarAcorde(ACORDES[indiceDoAcorde], proximoAcorde);
      proximoAcorde += DURACAO_DO_ACORDE;
      indiceDoAcorde = (indiceDoAcorde + 1) % ACORDES.length;
    }

    while (proximoPasso < fim) {
      if (Math.random() < 0.22) {
        const t = proximoPasso + entre(0, 0.04);
        const primeira = escolherNota();

        tocarSino(NOTAS_DO_SINO[primeira], t, entre(0.5, 1));

        // Às vezes, uma pequena frase descendo
        if (Math.random() < 0.3 && primeira > 1) {
          tocarSino(NOTAS_DO_SINO[primeira - 1], t + PASSO_DO_SINO / 2, entre(0.35, 0.7));

          if (Math.random() < 0.5) {
            tocarSino(NOTAS_DO_SINO[primeira - 2], t + PASSO_DO_SINO, entre(0.3, 0.55));
          }
        }
      }

      proximoPasso += PASSO_DO_SINO;
    }
  }

  function parar() {
    ondulacoes.forEach((oscilador) => oscilador.stop());
    fonteDoAr.stop();
    fonteDoVento.stop();
    mestre.disconnect();
  }

  return {
    agendarAte,
    parar,
  };
}


/* ---------- Botão de som e regras de reprodução ---------- */

function lerPreferencia() {
  try {
    return localStorage.getItem(CHAVE_DA_PREFERENCIA);
  } catch {
    return null;
  }
}

function salvarPreferencia(valor) {
  try {
    localStorage.setItem(CHAVE_DA_PREFERENCIA, valor);
  } catch {
    // Sem armazenamento (modo privado, por exemplo): só não lembra a escolha
  }
}

/**
 * Liga a música de fundo ao botão "Som" do cabeçalho.
 *
 * @param {HTMLButtonElement | null} botao
 */
export function iniciarMusica(botao) {
  const Contexto = window.AudioContext || window.webkitAudioContext;

  if (!botao || !Contexto) {
    return null;
  }

  botao.hidden = false;

  let contexto = null;
  let trilha = null;
  let volume = null;
  let relogio = 0;
  let pausa = 0;
  let tocando = false;
  let pausadaPelaAba = false;

  // A música vem ligada: só fica desligada para quem desligou no botão
  let querTocar = lerPreferencia() !== "desligada";

  // Calcula os ruídos antes do primeiro clique, quando a página estiver à toa
  // (só para quem vai ouvir; quem desligou não gasta nada com isso)
  if (querTocar) {
    const quandoFolgar = window.requestIdleCallback || ((acao) => setTimeout(acao, 1500));
    quandoFolgar(() => prepararAmostras());
  }

  // O botão mostra a escolha da pessoa; as barrinhas só dançam quando o som sai de verdade
  function atualizarBotao() {
    const saiSom = tocando && contexto?.state === "running";

    botao.setAttribute("aria-pressed", String(querTocar));
    botao.classList.toggle("cabecalho__som--tocando", saiSom);
  }

  function ligar() {
    // O contexto de áudio precisa nascer dentro de um clique ou toque
    if (!contexto) {
      contexto = new Contexto();
      volume = ganho(contexto, 0);
      volume.connect(contexto.destination);
      trilha = criarTrilha(contexto, volume);

      // Quando o navegador libera o som de verdade, para de esperar a interação
      contexto.addEventListener("statechange", () => {
        if (contexto.state === "running") {
          pararDeEsperar();
        }

        atualizarBotao();
      });
    }

    clearTimeout(pausa);
    contexto.resume().catch(() => {});

    clearInterval(relogio);
    trilha.agendarAte(contexto.currentTime + 2.5);
    relogio = setInterval(() => trilha.agendarAte(contexto.currentTime + 2.5), 400);

    const agora = contexto.currentTime;

    volume.gain.cancelScheduledValues(agora);
    volume.gain.setValueAtTime(volume.gain.value, agora);
    volume.gain.linearRampToValueAtTime(VOLUME, agora + ENTRADA);

    tocando = true;
    atualizarBotao();
  }

  function desligar() {
    if (!contexto || !tocando) {
      return;
    }

    const agora = contexto.currentTime;

    volume.gain.cancelScheduledValues(agora);
    volume.gain.setValueAtTime(volume.gain.value, agora);
    volume.gain.linearRampToValueAtTime(0, agora + SAIDA);

    tocando = false;
    atualizarBotao();

    // Depois de sumir, pausa o áudio de verdade (não gasta processador)
    clearTimeout(pausa);
    pausa = setTimeout(() => {
      if (!tocando) {
        clearInterval(relogio);
        contexto.suspend().catch(() => {});
      }
    }, SAIDA * 1000 + 150);
  }

  // Primeira interação com a página (clique, toque ou tecla, em qualquer
  // lugar, até na tela de carregamento): a música começa.
  // Alguns gestos não contam para o navegador (um toque que só rolou a
  // tela, por exemplo); nesse caso, continua esperando o próximo.
  const gestos = ["pointerup", "keydown", "touchend"];
  let esperando = false;

  function aoGesto(evento) {
    if (botao.contains(evento.target)) {
      return;
    }

    if (!querTocar) {
      pararDeEsperar();
      return;
    }

    if (!tocando) {
      ligar();
    } else {
      contexto.resume().catch(() => {});
    }
  }

  function esperarInteracao() {
    if (!esperando) {
      esperando = true;
      gestos.forEach((tipo) => document.addEventListener(tipo, aoGesto, true));
    }
  }

  function pararDeEsperar() {
    if (esperando) {
      esperando = false;
      gestos.forEach((tipo) => document.removeEventListener(tipo, aoGesto, true));
    }
  }

  // Onde o navegador já libera o som (a pessoa liberou som para sites,
  // ou já interagiu com a página), a música começa na hora
  function podeTocarJa() {
    if (navigator.userActivation?.hasBeenActive) {
      return true;
    }

    try {
      return navigator.getAutoplayPolicy?.("audiocontext") === "allowed";
    } catch {
      return false;
    }
  }

  if (querTocar) {
    esperarInteracao();

    if (podeTocarJa()) {
      ligar();
    }
  }

  botao.addEventListener("click", () => {
    pararDeEsperar();
    querTocar = !querTocar;
    salvarPreferencia(querTocar ? "ligada" : "desligada");

    if (querTocar) {
      ligar();
    } else {
      pausadaPelaAba = false;
      desligar();
    }

    atualizarBotao();
  });

  // Aba escondida: pausa. De volta: continua de onde parou.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && tocando) {
      pausadaPelaAba = true;
      desligar();
    } else if (!document.hidden && pausadaPelaAba) {
      pausadaPelaAba = false;

      if (querTocar) {
        ligar();
      }
    }
  });

  atualizarBotao();

  return {
    ligar,
    desligar,
  };
}
