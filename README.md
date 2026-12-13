# Ziel bedeuten

Ziele-App mit Motivationssprüchen, Kalender (Monat + Wochenplan) und Notizen.
Reine Web-App (PWA), läuft auf iPhone und Android über „Zum Home-Bildschirm hinzufügen“.
Alle Daten bleiben auf dem Handy (localStorage).

- Lokal testen: `node scripts/serve.mjs` → http://localhost:5180
- Icons neu erzeugen: `python scripts/make_icons.py`
- Update veröffentlichen: VERSION in `sw.js` UND `js/app.js` erhöhen, committen, pushen.
  Auf dem Handy: Mehr → Nach Updates suchen → Jetzt aktualisieren.
