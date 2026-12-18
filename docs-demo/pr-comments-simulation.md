# Symulacja: Markdown PR Comments (Rich Diff)

Ten plik jest **celowo** dodany w PR, żeby dało się w GitHubie:

1. Otworzyć PR → zainstalować wtyczkę [Markdown PR Comments for GitHub](https://chromewebstore.google.com/detail/markdown-pr-comments-for/bdkcmcdfnhonfcpdgcmemkpcmnhnhemj)
2. Przełączyć diff na **Rich Diff** (wyrenderowany MD, nie surowy tekst)
3. Kliknąć **+** przy akapicie / tabeli i zostawić normalny komentarz do review

## Po co to nam

| Bez wtyczki | Z wtyczką |
|---|---|
| Komentarz do linii surowego `.md` | Komentarz „przy” wyrenderowanym akapicie / tabeli / screenie |
| Trudniej o feedback do treści | Bliżej review dokumentu |

## Przykładowa tabela (kliknij + w Rich Diff)

| Element | Status w tej symulacji |
|---|---|
| Osobne repo docs | `docs-as-code-check` |
| Agent otwiera PR | tak |
| Reviewer komentuje w Rich Diff | Ty / wtyczka w przeglądarce |
| Agent zbiera komentarze | `gh api` / GitHub MCP |

## Diagram (Mermaid w MD)

```mermaid
flowchart LR
  A[Agent: PR z docs] --> B[Rich Diff + komentarze]
  B --> C[Agent: gh pobiera review comments]
  C --> D[Poprawki w plikach]
  D --> E[Approve / merge]
```

## Akapit do skomentowania

**TODO dla reviewera:** zostaw przy tym akapicie komentarz w stylu  
„Doprecyzuj, że wtyczka działa tylko w przeglądarce reviewera — nie zmienia API GitHuba.”

Agent potem odczyta ten komentarz przez API i poprawi docs.

## Uwaga po review (doprecyzowanie)

Wtyczka **Markdown PR Comments / Rich Diff**:

1. działa **tylko w przeglądarce** osoby robiącej review (Chrome/Edge/Firefox),
2. **nie zmienia API GitHuba** — zostawia zwykłe *Pull Request review comments*,
3. agent i tak czyta feedback przez GitHub API / `gh`, np.  
   `gh api repos/OWNER/REPO/pulls/5/comments`.

