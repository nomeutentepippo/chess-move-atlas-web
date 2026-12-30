# Atlante delle mosse

[**Esplora la galleria interattiva**](https://nomeutentepippo.github.io/chess-move-atlas-web/) · [Scarica i 49 poster in PDF, 20,9 MB](https://github.com/nomeutentepippo/chess-move-atlas-web/releases/download/v1.1.0/atlante_mosse_1886_2026.pdf)

Dal primo match del 1886 a Ginevra 2026, un atlante dei mondiali di scacchi della linea classica. Il progetto ha raccolto le traiettorie di **968 partite** in 49 poster. Ogni colore segue un giocatore anche quando cambia il colore dei pezzi.

| [Steinitz / Zukertort · 1886](https://nomeutentepippo.github.io/chess-move-atlas-web/#1886) | [Fischer / Spassky · 1972](https://nomeutentepippo.github.io/chess-move-atlas-web/#1972) | [Sindarov / Gukesh · 2026](https://nomeutentepippo.github.io/chess-move-atlas-web/#2026) |
| --- | --- | --- |
| ![Poster del 1886](miniature/01_1886_steinitz_zukertort.jpg) | ![Poster del 1972](miniature/26_1972_fischer_spassky.jpg) | ![Poster del 2026](miniature/49_2026_sindarov_gukesh.jpg) |

A [Ginevra 2026](https://nomeutentepippo.github.io/chess-move-atlas-web/#2026) Sindarov ha vinto 7½–5½. La [tredicesima partita](https://nomeutentepippo.github.io/chess-move-atlas-web/#2026/13) si è chiusa con una patta dopo 69.Kf2.

## Come esplorare una partita

1. Cerca un giocatore, una città o un anno. Apri un poster per ingrandirlo o salvare la tavola originale in formato SVG.
2. Scegli **Partite** e seleziona un incontro, per esempio [Fischer e Spassky, sesta partita del 1972](https://nomeutentepippo.github.io/chess-move-atlas-web/#1972/06).
3. Sposta il cursore per leggere la sequenza nella notazione algebrica internazionale. Ogni passo è la mossa di un singolo giocatore. I pulsanti con i nomi permettono di nascondere e ripristinare le traiettorie di ciascuno.
4. Copia l’indirizzo per condividere un poster o la singola partita. Usa le frecce della tastiera per sfogliare le schede ed Esc per chiudere.

Il Bianco è in basso. I cerchi segnano le catture e l’arrocco produce due linee. Alla fine della sequenza compaiono i contorni dei pezzi nell’ultima posizione registrata. Nella vista interattiva la scacchiera e il contrasto delle linee facilitano la lettura. I poster mantengono la grafica originale in formato 50 × 70 cm.

## Perimetro e fonti

Le 970 schede comprendono 968 partite giocate, fra cui 19 spareggi rapid, e due forfait senza mosse. Il match 1984–85 è indicato come interrotto. Nella fase di scissione la raccolta segue il titolo classico. [Guida e fonti](https://nomeutentepippo.github.io/chess-move-atlas-web/#guida) · [13 studi, profili e panoramiche](https://nomeutentepippo.github.io/chess-move-atlas-web/#studi)

Formulari di [PGN Mentor](https://www.pgnmentor.com/files.html), OlimpBase [1972](https://www.olimpbase.org/ind-wcc/wc1972-wch.html) e [1981](https://www.olimpbase.org/ind-wcc/wc1981-wch.html), [The Week in Chess 2023](https://theweekinchess.com/chessnews/events/world-chess-championship-2023) e [2026](https://theweekinchess.com/chessnews/events/world-chess-championship-2026). [Risultati ufficiali di Ginevra](https://worldchampionship.fide.com/games).

## Esecuzione locale

Il sito è statico. Per consentire al browser di leggere i poster SVG, avvia un server HTTP dalla radice della repository.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Apri [la galleria locale](http://127.0.0.1:8000/) in un browser con JavaScript attivo. Le immagini, i dati e i caratteri necessari alla navigazione sono inclusi. Il PDF completo è allegato alla Release pubblica. GitHub Pages pubblica dalla radice di `main`.

Caratteri [DM Sans](fonts/OFL-dm-sans.txt) e [Anton](fonts/OFL-anton.txt), distribuiti con licenza SIL Open Font License 1.1.
