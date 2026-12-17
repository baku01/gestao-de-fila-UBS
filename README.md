<div align="center">

<img src="src/assets/brasao-monte-aprazivel.jpg" alt="Brasão de Monte Aprazível" width="112" height="112">

# Gestão de fila UBS

**Ordem de chegada das filas da unidade de saúde, no celular, sem internet e sem servidor.**<br>
Cadastro por fila, reordenação por arrastar, lista em ordem alfabética e PDF pronto para imprimir, com o brasão do município.

[![Publicação no GitHub Pages](https://github.com/baku01/gestao-de-fila-UBS/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/baku01/gestao-de-fila-UBS/actions/workflows/deploy.yml)
![PWA](https://img.shields.io/badge/PWA-instal%C3%A1vel-5a0fc8?logo=pwa)
![Offline](https://img.shields.io/badge/funciona-offline-1b7a38)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![jsPDF](https://img.shields.io/badge/PDF-jsPDF-c62828)

[Instalação](#instalação) · [Como usar](#como-usar) · [PDF](#pdf-da-lista) · [Como funciona](#como-funciona) · [Dados e privacidade](#dados-e-privacidade) · [Desenvolvimento](#desenvolvimento)

<br>

<img src="docs/screenshots/desktop.png" alt="Fila COLETA aberta no computador, com as abas das seis filas no topo" width="900">

</div>

## Visão geral

A Gestão de fila UBS organiza, por ordem de chegada, as pessoas atendidas em cada fila da unidade. É um aplicativo
web progressivo (PWA): abre pelo link, é instalado na tela inicial e, a partir daí, funciona como um app comum,
inclusive sem internet. Os nomes ficam guardados **somente no aparelho**.

- **Seis filas**, sempre nesta ordem: **COLETA → HB → RECOLETA → ENCAIXE → BACILOSCOPIA →
  DENGUE / CHIKUNGUNYA / ZIKA / IGRA / ESPOROTRICOSE**.
- **Ordem de chegada** numerada, com o 1º da fila em destaque e reordenação por arrastar (toque ou mouse) ou pelo
  teclado.
- **Visão A–Z** para achar um nome rápido, sem perder a ordem de chegada.
- **PDF** com o brasão e a identificação da unidade, as filas, o total de pessoas e os campos de fechamento do dia.
- **Instalação obrigatória:** aberto no navegador, o link mostra apenas a tela de instalação.
- **Offline e local:** sem login, sem servidor, sem envio de dados.
- **Atualização automática** sem apagar nada.

## Capturas de tela

| Celular | Tema escuro | Instalação |
|---|---|---|
| <img src="docs/screenshots/celular.png" alt="Fila COLETA no celular, com o cadastro e a lista numerada" width="260"> | <img src="docs/screenshots/celular-escuro.png" alt="A mesma tela no tema escuro" width="260"> | <img src="docs/screenshots/instalacao.png" alt="Tela de instalação com o botão Instalar app" width="260"> |

| PDF · primeira página | PDF · última página |
|---|---|
| <img src="docs/screenshots/pdf-1.png" alt="Primeira página do PDF: brasão, identificação da unidade e as filas" width="400"> | <img src="docs/screenshots/pdf-2.png" alt="Última página do PDF: total de pessoas e a linha de coletas, faltas, SIS e PEC" width="400"> |

<sub>Capturas feitas com nomes fictícios.</sub>

## Instalação

Abra **https://baku01.github.io/gestao-de-fila-UBS/** no aparelho e toque em **Instalar app**.

| Aparelho | Como instalar |
|---|---|
| Android (Chrome, Edge, Samsung Internet) | O botão **Instalar app** abre direto a janela de instalação do navegador. |
| Computador (Chrome, Edge) | O mesmo botão **Instalar app**. |
| iPhone e iPad (Safari) | A Apple não permite instalar por botão: toque em **Instalar app** para ver os dois passos (**Compartilhar → Adicionar à Tela de Início**). |

Depois de instalado, o app abre pelo ícone **Chegada** na tela inicial.

> **O app só funciona instalado.** Aberto como site no navegador, ele mostra apenas a tela de instalação e não lê nem
> grava nenhum dado, então nada digitado fica salvo no navegador.

## Como usar

| Ação | Como fazer |
|---|---|
| **Cadastrar** | Digite o nome, escolha a **Fila de destino** e toque em **Adicionar**. |
| **Reordenar** | Segure o nome e arraste (no toque, pressione por um instante antes). No teclado, foque a alça ⋮⋮ e use ↑ e ↓. |
| **Ordem alfabética** | Botão **A–Z**. Muda só a exibição: a ordem de chegada continua guardada e volta em **Chegada**. |
| **Editar, mover ou remover** | Botão **⋮** ao lado do nome. Mover e remover podem ser desfeitos pelo aviso **Desfazer**. |
| **Data** | Mostra a data de hoje e muda sozinha à meia-noite. Toque nela para escolher outro dia. |
| **Gerar PDF** | Seção **Lista em PDF**. Ao terminar, abre a janela **PDF pronto**, com **Compartilhar** e **Baixar PDF**. |
| **Limpar tudo** | No fim da página, com confirmação. Apaga os nomes de todas as filas e mantém as abas. |

## PDF da lista

Gerado no próprio aparelho, inclusive offline, em A4:

1. **Cabeçalho centralizado:** brasão de Monte Aprazível, **ESF EVERALDO ALVES NAZARETH · JARDIM DO LAGO ·
   MONTE APRAZÍVEL-SP** e a data do app.
2. **Filas na ordem das abas**, cada uma com a contagem de pessoas e os nomes em ordem alfabética. Na frente de cada
   nome há uma caixa vazia para escrever o número à mão. Filas vazias aparecem como "nenhuma pessoa".
3. **Total de pessoas na lista:** a soma de todas as filas.
4. **Fechamento do dia**, para preencher à mão: **COLETAS REALIZADAS ____ FALTAS ____ SIS ☐ PEC ☐**.

Listas longas continuam em outras páginas, com cabeçalho reduzido e "Página X de Y". A janela **PDF pronto** usa o
compartilhamento do aparelho (WhatsApp, e-mail, Drive…) quando o navegador permite e, se não permitir, oferece só
**Baixar PDF**.

## Como funciona

```mermaid
flowchart TB
    LINK["Link aberto no navegador"] --> CHECK{"Aberto pelo app instalado?"}
    CHECK -->|"não"| GATE["Tela de instalação<br>(não lê nem grava dados)"]
    GATE -->|"Instalar app"| ICON["Ícone na tela inicial"]
    ICON --> CHECK
    CHECK -->|"sim"| APP["App · React"]
    subgraph DEV["Aparelho"]
        APP <-->|"cada alteração"| LS[("localStorage")]
        APP -->|"sob demanda"| PDF["PDF · jsPDF"]
        SW["Service worker"] -->|"arquivos do app"| CACHE[("Cache offline")]
    end
    SW <-->|"só arquivos do app, nunca dados"| PAGES["GitHub Pages"]
```

1. **Instalação obrigatória** (`src/lib/install.js`, `src/components/InstallGate.jsx`): o app verifica o modo de
   exibição (`display-mode: standalone` e equivalentes). Fora do app instalado, só a tela de instalação é montada; o
   botão **Instalar app** usa o evento `beforeinstallprompt` do navegador e, no iPhone, mostra os passos do Safari.
2. **Estado** (`src/lib/store.js`): um reducer guarda as filas na **ordem de chegada**. A visão A–Z é calculada na
   hora de exibir e nunca altera essa ordem. Cada alteração é salva na hora e sincronizada entre abas abertas.
3. **PDF** (`src/lib/pdf.js`): o jsPDF é carregado só quando o botão é usado, para não pesar na abertura do app.
4. **Offline e atualização** (`sw-template.js`, `src/lib/update.js`): o build gera `dist/sw.js` com a lista de
   arquivos do app.

## Dados e privacidade

- **Tudo fica no aparelho**, dentro do app instalado, em `localStorage` (chave `ordem-chegada:v1`). Não há login,
  servidor nem envio de dados.
- **O navegador não guarda nada:** a tela de instalação não lê nem grava os nomes.
- **Atualizações não apagam dados:** o service worker troca apenas os arquivos do app (caches `ordem-chegada-*`).
- **Limpar tudo** pede confirmação e pode ser desfeito pelo aviso **Desfazer**.

## Atualização automática

O app procura versão nova ao abrir, ao voltar para ele, quando a internet volta e a cada 15 minutos. A versão nova
é baixada em segundo plano, ignorando o cache HTTP, e assume sozinha. Se não houver nada em andamento (texto digitado,
janela aberta, arrasto), a página recarrega na hora; se houver, aparece o aviso **Nova versão disponível →
Atualizar**. No fim da página, **Verificar atualizações** força a busca e mostra a versão instalada.

## Desenvolvimento

Requer Node.js 20 ou mais recente (o CI usa o 24).

```sh
npm ci
npm run dev        # http://localhost:5173/?app   (sem ?app, mostra a tela de instalação)
npm run build      # gera dist/, com o service worker
npm run preview    # testa o build localmente, com o service worker
```

O parâmetro `?app` só funciona no `npm run dev`. No build, o app exige estar instalado.

| Caminho | Conteúdo |
|---|---|
| `src/App.jsx` | Composição da tela e ações |
| `src/main.jsx` | Decide entre o app e a tela de instalação |
| `src/components/` | `Header` (data e abas), `AddForm`, `Queue` (lista arrastável), `Dialogs`, `PdfReadyDialog`, `InstallGate`, `Toast`, `UpdateStatus` |
| `src/lib/constants.js` | As seis filas e a ordem delas |
| `src/lib/store.js` | Estado e gravação local |
| `src/lib/install.js` | Detecção do app instalado e botão de instalação |
| `src/lib/pdf.js` | Geração do PDF |
| `src/lib/update.js` | Registro do service worker e atualização automática |
| `src/styles.css` | Tokens de design (cores, espaços, tipografia, temas claro e escuro) e componentes |
| `sw-template.js` | Modelo do service worker, transformado em `dist/sw.js` no build |
| `public/` | Manifest, ícones e capturas da janela de instalação |
| `scripts/render-icons.mjs` | Gera todos os ícones a partir de um único SVG |

**Ícones:** `BROWSER="/caminho/do/Chrome" npm run icons`, com `playwright-core` instalado
(`npm i --no-save playwright-core`).

## Publicação

Cada push na `main` roda `.github/workflows/deploy.yml`, que gera o build e publica no GitHub Pages
(**Settings → Pages → Source: GitHub Actions**). O `vite.config.js` usa `base: './'`, então o build funciona em
qualquer subpasta.

## Acessibilidade e padrão visual

- Alvos de toque de no mínimo 44 × 44 px e campos com fonte de 16 px (sem zoom automático no iOS).
- Abas, lista e diálogos navegáveis pelo teclado, com anúncios para leitores de tela.
- Tema claro e escuro automáticos. Todas as cores, espaçamentos, fontes, raios e sombras vêm das variáveis no topo de
  `src/styles.css`, com a identidade do brasão: verde principal, amarelo para o 1º da fila e vermelho para ações
  destrutivas.

## Créditos

- **Brasão:** Município de Monte Aprazível (SP), usado para identificar a unidade.
- **Bibliotecas:** [React](https://react.dev), [Vite](https://vite.dev), [dnd kit](https://dndkit.com) e
  [jsPDF](https://github.com/parallax/jsPDF).
