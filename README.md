# docs-as-code-check

Small **standalone** sandbox (not inside the Function & Longevity product repo).  
Sample Login design-pack Markdown is used only as realistic content to compare **MkDocs Material**, **Zensical**, and **Docusaurus**.

## Preview locally

### MkDocs Material

```bash
cd mkdocs
python3 -m venv .venv && source .venv/bin/activate
pip install mkdocs-material
mkdocs serve   # http://127.0.0.1:8000
```

### Zensical (Material successor)

```bash
cd zensical
python3 -m venv .venv && source .venv/bin/activate
pip install zensical
zensical serve   # http://127.0.0.1:8000
```

### Docusaurus

```bash
cd docusaurus
npm install
npm start      # http://localhost:3000/docs-as-code-check/docusaurus/
```

## GitHub Pages

- Hub: https://konradkapanowski.github.io/docs-as-code-check/
- MkDocs: https://konradkapanowski.github.io/docs-as-code-check/mkdocs/
- Zensical: https://konradkapanowski.github.io/docs-as-code-check/zensical/
- Docusaurus: https://konradkapanowski.github.io/docs-as-code-check/docusaurus/

Source: https://github.com/KonradKapanowski/docs-as-code-check

## What this check is for

Separate from the wiki evaluation (Outline / Docmost / Wiki.js).  
Focus: docs next to code, AI-friendly Markdown, Mermaid diagrams, static hosting on GitHub, review via PRs, optional comments via Giscus/Utterances.  
Zensical sits **alongside** MkDocs so you can compare before Material EOL (~May 2027).

## GitHub Wiki (design packs)

Same Login / Signup design packs as the GitLab `fl-backend-app` wiki live under [`wiki/`](./wiki/) in this repo (source files).

After the GitHub Wiki is initialized once (Repo → Wiki → Create first page), the same tree can be pushed to `docs-as-code-check.wiki.git`.

- Local files: `wiki/Home.md`, `wiki/design/...`

