/* ==========================================================
   Menu do celular

   No celular, os links do cabeçalho não cabem. O botão "Menu"
   abre uma tela cheia com as seções e o botão "Fechar" (ou a
   tecla Esc) volta para a página.
   ========================================================== */

/**
 * @param {object} opcoes
 * @param {{ stop(): void, start(): void } | null} opcoes.rolagem  a rolagem suave, para pausar com o menu aberto
 */
export function iniciarMenu({ rolagem = null } = {}) {

  const botaoAbrir = document.querySelector(".cabecalho__botao");
  const painel = document.querySelector(".menu-celular");
  const botaoFechar = document.querySelector(".menu-celular__fechar");
  const links = painel.querySelectorAll(".menu-celular__link");

  function abrir() {
    painel.hidden = false;
    botaoAbrir.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    rolagem?.stop();

    links[0].focus();
  }

  function fechar({ devolverFoco = true } = {}) {
    painel.hidden = true;
    botaoAbrir.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    rolagem?.start();

    if (devolverFoco) {
      botaoAbrir.focus();
    }
  }

  botaoAbrir.addEventListener("click", abrir);
  botaoFechar.addEventListener("click", () => fechar());

  // Ao escolher uma seção, o menu fecha e a página rola até ela
  for (const link of links) {
    link.addEventListener("click", () => fechar({ devolverFoco: false }));
  }

  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && !painel.hidden) {
      fechar();
    }
  });

  // Se a tela crescer com o menu aberto (celular deitado), fecha o menu
  window.matchMedia("(min-width: 761px)").addEventListener("change", (consulta) => {
    if (consulta.matches && !painel.hidden) {
      fechar({ devolverFoco: false });
    }
  });
}
