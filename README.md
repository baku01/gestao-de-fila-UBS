# Gestão de fila UBS — Ordem de Chegada

**App publicado:** https://baku01.github.io/gestao-de-fila-UBS/

PWA mobile-first (React + Vite) para organizar a ordem de chegada em 6 filas:
**COLETA** (fila normal, sempre em primeiro), **HB**, **RECOLETA**, **ENCAIXE**, **BACILOSCOPIA** e **DENGUE / CHIKUNGUNYA / ZIKA / IGRA / ESPOROTRICOSE**.

- Instalável na tela inicial e funciona **offline** (manifest + service worker).
- Dados **100% locais** (`localStorage`): sem servidor, sem login, nada é enviado à internet.
- Salva automaticamente a cada alteração.

## Como usar

| Ação | Como fazer |
| --- | --- |
| Cadastrar | Digite o nome, escolha a **Fila de destino** e toque em **Adicionar**. |
| Reordenar | **Segure** um nome e arraste (no celular: pressione ~0,3 s e arraste; no computador: clique e arraste). Teclado: foque a alça ⋮⋮ e use ↑/↓. |
| Ordem alfabética | Botão **A–Z**. Só muda a exibição: a ordem manual fica guardada e volta intacta em **Chegada**. O arrastar fica desativado no A–Z. |
| Editar, mover ou remover | Botão **⋮** do nome. Mover e remover podem ser desfeitos pelo aviso **Desfazer**. |
| Data | Por padrão mostra a data de hoje (atualiza sozinha). Toque na data para escolher outra ou voltar para hoje. |
| Limpar tudo | No fim da página. Pede confirmação, apaga os nomes de todas as abas e mantém as abas. |

## Desenvolvimento

```bash
npm install
npm run dev       # servidor de desenvolvimento
npm run build     # gera a pasta dist/ (arquivos estáticos, caminhos relativos)
npm run preview   # testa o build localmente (inclui o service worker)
```

`vite.config.js` usa `base: './'`, então o build funciona em qualquer subpasta
(ex.: `https://usuario.github.io/nome-do-repositorio/`). O `dist/sw.js` é gerado no build
com a lista de arquivos para uso offline; a versão do cache muda sozinha a cada build.

## Publicar no GitHub Pages

1. Envie o repositório para o GitHub (branch `main`).
2. Em **Settings → Pages → Build and deployment**, escolha **Source: GitHub Actions**.
3. A cada push na `main`, o workflow `.github/workflows/deploy.yml` gera o build e publica.

## Estrutura

```
index.html              página base + sprite de ícones SVG
public/                 manifest, ícones e .nojekyll (copiados como estão)
sw-template.js          modelo do service worker (gerado em dist/sw.js)
src/
  main.jsx              inicialização + registro do service worker
  App.jsx               composição da tela e ações
  styles.css            design tokens (cores, espaços, fontes, raios, sombras) e componentes
  lib/constants.js      abas, utilitários de nome
  lib/date.js           data em formato brasileiro e atualização automática
  lib/store.js          estado + persistência local (ordem manual separada da visualização A–Z)
  components/           Header (data + abas), AddForm, Queue (lista arrastável), Dialogs, PdfReadyDialog, Toast
scripts/render-icons.mjs gera todos os ícones a partir de um único desenho SVG
```

## PDF das filas

Botão **Gerar PDF** (seção "Lista em PDF", acima de "Limpar todas as filas"). Gera no próprio aparelho, inclusive
offline, um PDF A4 com o brasão e a identificação do posto centralizados (ESF Everaldo Alves Nazareth · Jardim do Lago ·
Monte Aprazível-SP), a data do app e **as filas na mesma ordem das abas (COLETA → HB → RECOLETA → ENCAIXE → BACILOSCOPIA → DENGUE...),
com os nomes em ordem alfabética**. Depois da última fila aparece o **total de pessoas da lista** (soma de todas as filas). Em seguida vem a linha **COLETAS REALIZADAS ___ FALTAS ___ SIS ☐ PEC ☐**, para preencher à mão. Há também uma caixa vazia na frente de cada nome para escrever o número à mão (filas vazias aparecem como "nenhuma pessoa"). Listas longas
quebram em várias páginas, com cabeçalho e "Página X de Y". Código em `src/lib/pdf.js` (jsPDF, carregado só ao clicar);
o brasão fica em `src/assets/`.

Depois de gerar, abre a janela **PDF pronto** com **Compartilhar (WhatsApp…)**, que abre a lista de apps do aparelho
(WhatsApp, e-mail, Drive…) com o PDF anexado, e **Baixar PDF**. Quando o navegador não compartilha arquivos, aparece só
**Baixar PDF** (`src/components/PdfReadyDialog.jsx`).

## Atualizações automáticas

- O app procura versão nova ao abrir, ao voltar para ele, quando a internet volta e a cada 15 minutos.
- A versão nova baixa em segundo plano (ignorando o cache HTTP) e assume sozinha. Se não houver nada em andamento
  (texto digitado, janela aberta, arrasto), a página recarrega; senão aparece o aviso **Nova versão disponível → Atualizar**.
- No fim da página, **Verificar atualizações** força a busca na hora e mostra a versão instalada.
- **Os nomes nunca são apagados por atualizações:** ficam em `localStorage`; só os arquivos do app (`ordem-chegada-*`) são trocados.
- Código: `sw-template.js` (service worker) e `src/lib/update.js`.

## PWA: instalação, ícones e offline

- **Instalar:** Android/Chrome/Edge mostram o botão **Instalar** no topo do app (ou no menu do navegador).
  No iPhone/iPad (Safari): **Compartilhar → Adicionar à Tela de Início**.
- **Ícones** (`public/icons/`): `icon-192/512.png` (padrão), `icon-maskable-192/512.png` (Android recorta em
  círculo/quadrado arredondado; o desenho fica na zona segura de 80%), `icon-monochrome-512.png` (ícones
  temáticos do Android), `apple-touch-icon.png` (iOS, opaco), `favicon.svg`/`favicon-32.png` e `icon.svg`.
  Para regerar: `BROWSER="/caminho/do/Chrome" node scripts/render-icons.mjs` (requer `playwright-core`).
- **Capturas** (`public/screenshots/`) aparecem na janela de instalação do Android e do desktop.
- **Offline:** no primeiro acesso, o service worker guarda o app inteiro no aparelho. Depois disso ele abre,
  cadastra e reordena sem internet. Quando há internet, a página busca a versão nova automaticamente.

## Padrão visual

Todas as cores, espaçamentos, tamanhos de fonte, raios e sombras vêm das variáveis CSS
no topo de `src/styles.css` (tema claro e escuro automáticos). Cores semânticas:
**principal** (verde-azulado) para ações primárias, **perigo** (vermelho) para *Limpar tudo* e
*Remover*, **neutro** para contadores e estados desativados, **destaque** (âmbar) para o 1º da fila.
Alvos de toque têm no mínimo 44×44 px e campos de texto usam 16 px (sem zoom no iOS).
