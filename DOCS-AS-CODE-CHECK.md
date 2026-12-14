# Separate check: MkDocs Material vs Docusaurus

Not scored against the wiki criteria (Outline / Docmost / Wiki.js).  
This is a **docs-as-code** path: Markdown in git, static site, GitHub hosting, AI/Cursor edits files like code.

Sample content = Login design pack inspired by FL (standalone copy only).

---

## What each tool is

| | **MkDocs + Material** | **Zensical** | **Docusaurus** |
|---|---|---|---|
| Stack | Python, Jinja | Python + Rust (same-team Material successor) | Node, React, MDX |
| Source | `.md` + `mkdocs.yml` | Same `mkdocs.yml` (optional later `zensical.toml`) | `.md` / `.mdx` + sidebar |
| Local preview | `mkdocs serve` | `zensical serve` | `npm start` |
| Output | Static HTML | Static HTML | Static HTML |
| Hosting | Any static / GH Pages | Same (no `gh-deploy`; use CI) | Same + `docusaurus deploy` |
| Diagrams | Mermaid via pymdownx | Same Mermaid fences | `@docusaurus/theme-mermaid` |
| Notes | **EOL ~May 2027** | Long-term path; `variant: classic` ≈ Material look | Heavier; MDX/React widgets |

---

## How preview works

1. **Local** — edit Markdown → live reload (both).
2. **PR** — GitHub shows diff of `.md`; optional Netlify/Vercel/Pages preview deploy.
3. **Published** — this repo’s Actions builds both demos to GitHub Pages:
   - Hub: `/docs-as-code-check/`
   - MkDocs: `/docs-as-code-check/mkdocs/`
   - Zensical: `/docs-as-code-check/zensical/`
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

- Faster to stand up for pure docs; good baseline in this sandbox.
- Config is one YAML file; nav is explicit.
- Maintenance only → plan move to Zensical before May 2027.

**Zensical**

- Same content/config shape; `zensical build` instead of `mkdocs build`.
- `theme.variant: classic` keeps Material-like UI.
- Preferred long-term for Python docs-as-code in this check (demo lives **alongside** MkDocs, not as a replace-in-place yet).

**Docusaurus**

- Better if docs need custom React widgets, multi-version product docs, or a polished “docs product” site.
- Heavier (Node toolchain); overkill for a thin design-pack folder alone.
- MDX = powerful but agents must be careful with JSX.

**Practical recommendation for FL-style design packs**

- Keep packs as Markdown **in the product repo** (or a `docs` repo linked by submodule/subtree).
- Prefer **Zensical** for new Python docs sites; keep MkDocs only while comparing.
- Use **wiki** (Docmost/Wiki.js) only where non-dev collaboration / inline comments / personal spaces matter more than git history.

---

## Local commands (this sandbox)

```bash
# MkDocs
cd mkdocs && source .venv/bin/activate && mkdocs serve

# Zensical
cd zensical && source .venv/bin/activate && zensical serve

# Docusaurus
cd docusaurus && npm start
```
