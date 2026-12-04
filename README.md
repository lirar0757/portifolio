# Portfólio 🚀

Olá, bem-vindo ao meu portfólio.

![Prévia do site: os cartões começam espalhados e, com a rolagem, formam cinco pilhas organizadas](assets/imagens/previa.png)

## 📌 Sobre o projeto

Este é o meu site pessoal, onde apresento quem sou, o projeto que já publiquei, o que estou construindo agora e o meu currículo.

A abertura conta a ideia do meu trabalho: centenas de cartões começam espalhados e, conforme a página rola, se organizam em cinco pilhas, uma para cada coisa que os meus projetos colocam em ordem: pedidos, arquivos, agenda, e-mails e mensagens.

## ✨ Funcionalidades

- Cena 3D na abertura, em que os cartões se arrumam conforme a rolagem
- Rolagem suave e animações ligadas à rolagem da página
- Fundo que muda de escuro para claro entre as seções
- Vitrine do Organizador de Documentos em forma de globo: as telas giram na diagonal conforme a rolagem
- Projetos em construção passando na horizontal (no computador)
- Funciona bem no celular: menu próprio, nome em duas linhas e projetos um embaixo do outro
- Respeita quem pediu "menos movimento" no sistema: a página aparece parada
- Continua completa e legível mesmo sem JavaScript

## 🛠️ Ferramentas utilizadas

- HTML
- CSS (variáveis, Grid, Flexbox, `@property` e `position: sticky`)
- JavaScript puro, em módulos (sem framework e sem etapa de build)
- [Three.js](https://threejs.org): a cena 3D da abertura
- [GSAP](https://gsap.com) com ScrollTrigger: animações ligadas à rolagem
- [Lenis](https://lenis.darkroom.engineering): rolagem suave
- Fonte [Archivo](https://fonts.google.com/specimen/Archivo), variável em peso e largura
- Vercel

## 💡 Destaques técnicos

- **Sem build:** o que está na pasta é o que roda. As bibliotecas ficam em `vendor/`, servidas pelo próprio site, sem depender de outro endereço.
- **Cena leve:** todos os cartões são desenhados de uma vez (`InstancedMesh`), e a cena para de desenhar quando sai da tela.
- **Fonte que muda de largura:** o nome na abertura e o "Vamos conversar?" usam o eixo de largura da fonte Archivo, animado pelo GSAP.
- **Cores com transição:** as cores do tema são registradas com `@property`, por isso a troca de escuro para claro acontece aos poucos.
- **Links antigos funcionando:** `about.html` e `curriculum.html` levam para as seções novas.

## 📂 Estrutura do projeto

```
/
├── index.html              → a página inteira
├── about.html              → leva para a seção "Sobre" (link antigo)
├── curriculum.html         → leva para a seção "Currículo" (link antigo)
├── css/
│   └── estilo.css          → cores, fonte e o visual de cada seção
├── js/
│   ├── principal.js        → rolagem suave, animações e troca de tema
│   ├── cena.js             → a cena 3D da abertura
│   └── menu.js             → menu do celular
├── assets/
│   ├── fontes/             → fonte Archivo
│   ├── icones/             → símbolos das tecnologias (um arquivo só, com todos)
│   └── imagens/            → foto, telas do Organizador e prévias
├── vendor/                 → bibliotecas (Three.js, GSAP, ScrollTrigger, Lenis)
└── README.md
```

## ▶️ Como rodar no computador

Como o site usa módulos de JavaScript, ele precisa ser aberto por um servidor (abrir o `index.html` direto no navegador não funciona). Qualquer um destes serve:

```bash
npx serve .
```

ou, no VS Code, a extensão **Live Server**.

## 🔗 Acesso ao projeto

Você pode acessar o site aqui:
👉 [portifolio-gold-one.vercel.app](https://portifolio-gold-one.vercel.app/)

## 👨‍💻 Feito por

### Rafael Lira

- GitHub: https://www.github.com/lirar0757
- LinkedIn: [www.linkedin.com/in/rafael-lira-337b52381](https://www.linkedin.com/in/rafael-lira-337b52381)

---

Three.js e Lenis estão sob licença MIT; GSAP, sob a [licença padrão da GreenSock](https://gsap.com/standard-license) (gratuita); Archivo, sob a SIL Open Font License. Os símbolos das tecnologias vêm do [Simple Icons](https://simpleicons.org) (CC0); o do Git é de Jason Long (CC BY 3.0). As marcas pertencem aos seus donos.
