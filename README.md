# docs-as-code-check

Small **standalone** sandbox (not inside the Function & Longevity product repo).  
Sample Login design-pack Markdown is used only as realistic content to compare **MkDocs Material** vs **Docusaurus**.

## Preview locally

### MkDocs Material

```bash
cd mkdocs
python3 -m venv .venv && source .venv/bin/activate
pip install mkdocs-material
mkdocs serve   # http://127.0.0.1:8000
```

### Docusaurus

```bash
cd docusaurus
npm install
npm start      # http://localhost:3000/docs-as-code-check/docusaurus/
```

## GitHub Pages

After push, Actions builds both sites:

- Hub: `https://konradkapanowski.github.io/docs-as-code-check/`
- MkDocs: `…/docs-as-code-check/mkdocs/`
- Docusaurus: `…/docs-as-code-check/docusaurus/`

## What this check is for

Separate from the wiki evaluation (Outline / Docmost / Wiki.js).  
Focus: docs next to code, AI-friendly Markdown, Mermaid diagrams, static hosting on GitHub, review via PRs, optional comments via Giscus/Utterances.
