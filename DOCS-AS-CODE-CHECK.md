# Separate check: MkDocs Material vs Docusaurus

Not scored against the wiki criteria (Outline / Docmost / Wiki.js).  
This is a **docs-as-code** path: Markdown in git, static site, GitHub hosting, AI/Cursor edits files like code.

Sample content = Login design pack inspired by FL (standalone copy only).

---

## What each tool is

| | **MkDocs + Material** | **Docusaurus** |
|---|---|---|
| Stack | Python, Jinja templates | Node, React, MDX |
| Source | `.md` + `mkdocs.yml` nav | `.md` / `.mdx` + sidebar config |
| Local preview | `mkdocs serve` | `npm start` |
| Output | Static HTML | Static HTML (SSR build) |
| Hosting | Any static host / GH Pages | Same + first-class `docusaurus deploy` |
| Diagrams | Mermaid via `pymdownx.superfences` | Mermaid via `@docusaurus/theme-mermaid` |
| Extras | Admonitions, tabs, search, versioning plugins | Versioning, i18n, blog, React components in docs |
| License / cost | Free OSS (Material has commercial extras; **Material EOL May 2027 → Zensical**) | Free OSS (Meta) |

---

## How preview works

1. **Local** — edit Markdown → live reload (both).
2. **PR** — GitHub shows diff of `.md`; optional Netlify/Vercel/Pages preview deploy.
3. **Published** — this repo’s Actions builds both demos to GitHub Pages:
   - Hub: `/docs-as-code-check/`
   - MkDocs: `/docs-as-code-check/mkdocs/`
   - Docusaurus: `/docs-as-code-check/docusaurus/`

---

## Comments (wiki-style vs docs-as-code)

Neither tool is a wiki with inline threaded comments out of the box.

| Approach | How it works |
|---|---|
| **Pull requests** | Default for docs-as-code. Discuss changes on the diff; merge = publish. |
| **GitHub Discussions / Issues** | “Feedback” links from pages. |
| **Giscus** | Embed Discussions as page comments (React/JS snippet; works on static sites). |
| **Utterances** | Same idea on GitHub Issues. |
| **Docsearch / Algolia** | Search, not comments. |

For a **code factory**: PR review is usually enough. If PMs need “comment on this sentence without git”, a wiki (Docmost / Wiki.js / Outline) still wins.

---

## Fit for “fabryka kodu” + docs next to the project

**Strengths for both**

- AI agents write/edit Markdown naturally (same as code).
- Docs version with the branch / release.
- Mermaid in source → diagrams stay in git.
- No separate DB to backup for docs content.
- Easy: generate packs → commit → CI publishes.

**MkDocs Material**

- Faster to stand up for pure docs.
- Config is one YAML file; nav is explicit.
- Very good for engineering handbooks living in `/docs` of a monorepo.
- Watch Material → **Zensical** migration before May 2027.

**Docusaurus**

- Better if docs need custom React widgets, multi-version product docs, or a polished “docs product” site.
- Heavier (Node toolchain); overkill for a thin design-pack folder alone.
- MDX = powerful but agents must be careful with JSX.

**Practical recommendation for FL-style design packs**

- Keep packs as Markdown **in the product repo** (or a `docs` repo linked by submodule/subtree).
- Use **MkDocs Material (or Zensical)** for the published site unless you already standardize on Node and want MDX.
- Use **wiki** (Docmost/Wiki.js) only where non-dev collaboration / inline comments / personal spaces matter more than git history.

---

## Local commands (this sandbox)

```bash
# MkDocs
cd mkdocs && source .venv/bin/activate && mkdocs serve

# Docusaurus
cd docusaurus && npm start
```
