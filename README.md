# Telefonzelle – Anruf in die Zukunft

Eine Web-App für das iPad, die einen Videoanruf mit **Melo aus dem Jahr 2036** simuliert.
Besucher nehmen den Anruf an, hören Melo zu und beantworten drei Fragen. Die Antworten
werden als Tonaufnahmen gespeichert. Die App läuft **offline** und auf **Deutsch und Englisch**.

**Adresse:** https://annadumathiig.github.io/Telefonzelle/

## Ablauf eines Anrufs

```
Startbildschirm (DE | EN wählen)  →  [Annehmen]
  → „Verbindung durch die Zeit wird aufgebaut …“ (3 s, still)
  → Video 1: Einführung + Frage 1  →  Besucher antwortet (Aufnahme 01_antwort)
  → Video 2: Frage 2               →  Besucher antwortet (Aufnahme 02_antwort)
  → Video 3: Frage 3               →  Besucher antwortet (Aufnahme 03_antwort)
  → Video 4: Verabschiedung
  → „Anruf beendet“ (5 s)  →  zurück zum Startbildschirm
```

Während einer Antwort:
- Oben steht **„Melo hört zu …“** mit Melos Foto und darunter die **Frage** (jede Teilfrage
  in einem eigenen Absatz).
- Die **„Du“-Kachel** rechts leuchtet **grün**, sobald jemand spricht; der Balken zeigt die
  Lautstärke.
- Hinweis: *„Nimm dir Zeit, du kannst jetzt ganz in Ruhe deine Antwort formulieren!“*,
  sobald gesprochen wird: *„Tippe auf ‚Fertig gesprochen‘, wenn du fertig bist“*.
- Eine Antwort endet **nur** durch **„Fertig gesprochen“** oder **Auflegen**. Es gibt
  **kein Zeitlimit** und **kein automatisches Weiter** bei Stille.

**Auflegen** (roter Knopf) geht jederzeit. Eine angefangene Antwort wird dann als
`…_abgebrochen` gespeichert.

---

## Einrichtung auf dem iPad (einmalig, mit WLAN)

1. In **Safari** https://annadumathiig.github.io/Telefonzelle/ öffnen.
2. Teilen-Symbol → **„Zum Home-Bildschirm“** (falls angeboten: „Als Web-App öffnen“
   einschalten) → **Hinzufügen**.
3. Ab jetzt **immer das Icon auf dem Home-Bildschirm** benutzen, nicht Safari – die
   beiden haben getrennte Speicher.
4. Einen Testanruf machen und das **Mikrofon erlauben**.
5. Export-Seite öffnen (siehe unten) und warten, bis dort **„offline bereit: ja“** und die
   aktuelle **Version** stehen. Die Videos sind zusammen ca. 75 MB groß.
6. Danach kann das WLAN aus sein.

### Ausstellungsbetrieb
- **Geführter Zugriff** (Einstellungen → Bedienungshilfen → Geführter Zugriff) mit eigenem
  Code: Besucher kommen nicht aus der App. Starten/Beenden: 3× Seiten- bzw. Home-Taste.
- **Gerätecode** am iPad setzen.
- **Automatische Sperre: Nie** (Einstellungen → Anzeige & Helligkeit), iPad am Strom.
- Stummschalter aus, Lautstärke hoch. **Kein Bluetooth-Kopfhörer** (siehe Fehlersuche).
- Am besten im **Querformat** aufstellen.

---

## Aufnahmen: Speicherung und Export

### Wie gespeichert wird
- Aufgenommen wird **nur Ton** (auf dem iPad als `.m4a`, AAC).
- Jede Antwort wird **sofort nach dem Ende** dauerhaft im Speicher der App auf dem iPad
  abgelegt (IndexedDB). Neustart, leerer Akku oder Offline-Betrieb schaden ihr nicht.
- Zu jedem Anruf wird ein Protokoll `anruf.json` gespeichert: Zeitpunkt, Dauer, Sprache,
  aufgelegt ja/nein, Start/Ende jeder Aufnahme.
- Beim ersten Anruf bittet die App iOS, ihren Speicher zu schützen
  (Export-Seite → „Speicher geschützt“).

### Export
1. Auf dem Startbildschirm **5× auf die Uhrzeit oben tippen** → Export-Seite,
   **Passwort** eingeben (wird jedes Mal abgefragt; siehe „Passwort der Export-Seite“).
2. **„Neue exportieren“** → **„Teilen / AirDrop / In Dateien sichern“**.
   Ergebnis ist eine ZIP-Datei mit einem Ordner pro Anruf:
   ```
   telefonzelle_2026-12-02_18-00.zip
     2026-12-02_10-15-03/
       01_antwort.m4a
       02_antwort.m4a
       03_antwort.m4a
       anruf.json
   ```
3. Danach sind die Aufnahmen als *exportiert* markiert. **„Exportierte löschen“** gibt den
   Speicher frei – ohne diesen Schritt wird nie etwas gelöscht.

Weitere Funktionen der Export-Seite: Aufnahmen anhören und einzeln teilen, einzelne Anrufe
löschen, **„Anrufe ohne Aufnahme löschen“**, Offline-Status, **„Videos & Seite neu laden“**,
**„App zurücksetzen“** (leert nur den Offline-Speicher, Aufnahmen bleiben).

⚠️ **Regelmäßig exportieren** (z. B. jeden Abend). Nicht exportierte Aufnahmen gehen
verloren, wenn das App-Icon gelöscht, das iPad zurückgesetzt oder die Website-Daten von
`annadumathiig.github.io` gelöscht werden. Wird die App **mitten im Sprechen geschlossen**
(statt aufzulegen), fehlt nur diese eine Antwort.

---

## Passwort der Export-Seite

In `public/config.json` steht unter `adminPasswort` nur ein **verschlüsselter Prüfwert**
(PBKDF2-SHA-256 mit Salt), nicht das Passwort selbst. Die Website und das öffentliche Repo
verraten es nicht. Das Passwort bekommt man vom Team, es steht bewusst nirgends im Repo.
Hinweis: Kurze PINs (z. B. vier Ziffern) lassen sich aus dem öffentlichen Eintrag durch
Ausprobieren herausfinden; mehr Schutz bietet ein längeres Passwort (Wörter + Zahlen).

**Passwort ändern:**
1. Export-Seite öffnen (mit dem bisherigen Passwort) → Abschnitt **„Passwort ändern“**.
2. Neues Passwort zweimal eingeben → **„Eintrag erzeugen“** → **„Kopieren“**.
3. Auf GitHub `public/config.json` bearbeiten (Stift-Symbol) und die ganze Zeile
   `"adminPasswort": { … },` durch die kopierte Zeile ersetzen → **Commit** auf `main`.
4. Nach ca. 1 Minute ist das neue Passwort aktiv (iPad mit WLAN öffnen).

Das Passwort selbst nirgends notieren, wo andere es lesen können (nicht im Repo, nicht in
GitHub-Kommentaren). Kann `config.json` nicht geladen werden oder fehlt der Eintrag, bleibt
die Export-Seite gesperrt.

## Änderungen veröffentlichen

1. Änderungen auf einem Branch machen, Pull Request auf `main`, mergen.
2. GitHub Actions veröffentlicht `public/` automatisch auf GitHub Pages
   (Workflow `.github/workflows/pages.yml`, dauert ca. 1 Minute).
   Falls mehrere Läufe fehlgeschlagen sind: **nur den neuesten** neu starten.
3. iPad mit WLAN öffnen – die App erkennt die neue Version und lädt sich einmal selbst neu.
   Kontrolle auf der Export-Seite: neue **Versionsnummer** und „offline bereit: ja“.

**Bei jeder Änderung an `public/` die Version erhöhen** (sonst behalten Geräte die alte):
- `public/version.js` → `TZ_VERSION`
- `public/index.html` und `public/admin.html` → alle `?v=…`
- `public/sw.js` → `CACHE = "telefonzelle-v…"`

---

## Videos austauschen

- Deutsch: `public/videos/01_melo.mp4` … `04_melo.mp4`
- Englisch: `public/videos/en/01_melo.mp4` … `04_melo.mp4`

Gleicher Dateiname = einfach ersetzen (dann Version erhöhen). Format: **MP4, 1920 × 1080,
H.264 + AAC, „Web Optimized“**. Große Dateien vorher verkleinern:

- **HandBrake:** Preset „Fast 1080p30“ → Video: **RF 24** → Zusammenfassung:
  **„Web Optimized“** → Start.
- **ffmpeg:**
  ```bash
  ffmpeg -i Telefonzelle_1_final.mp4 -c:v libx264 -crf 24 -preset slow -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart 01_melo.mp4
  ```

Über die GitHub-Website lassen sich nur Dateien **bis 25 MB** hochladen.
Ändern sich die Fragen im Video, auch den Fragetext in `config.json` anpassen (DE und EN).

---

## Einstellungen (`public/config.json`)

| Feld | Bedeutung | aktuell |
|---|---|---|
| `jahr` | Jahreszahl neben der Uhr | `2036` |
| `sprachen` / `standardSprache` | Sprachen im Umschalter / Sprache beim ersten Start | `de`, `en` / `de` |
| `anrufer.name` / `untertitel` / `bild` | Anzeige auf Start-, Verbindungs- und Endbildschirm (Untertitel je Sprache) | Melo / „Anruf aus dem Jahr 2036“ / `melo.jpg` |
| `aufnahme` | `"audio"` (nur Ton) oder `"video"` (Kamera + Ton) | `audio` |
| `speichern` | `"auto"`, `"geraet"` (iPad) oder `"server"` (Laptop) | `auto` |
| `adminPasswort` | verschlüsselter Prüfwert des Export-Passworts (nicht das Passwort selbst) | – |
| `verbindungston` | `"aus"`, `"rauschen"` oder `"klingeln"` beim Verbindungsaufbau | `aus` |
| `verbindenSekunden` | Dauer des Verbindungsbildschirms | `3` |
| `klingelnSekunden` / `klingelnAnzahl` | nur bei `verbindungston: "klingeln"` | – |
| `sprechen.stilleBeendetNachMs` | Antwort endet nach so viel Stille; `0` = aus | `0` |
| `sprechen.maxDauerMs` | Höchstdauer einer Antwort; `0` = unbegrenzt | `0` |
| `sprechen.keineSpracheAbbruchMs` | weiter, wenn gar nicht gesprochen wird; `0` = aus | `0` |
| `sprechen.lautstaerkeSchwelle` | ab welchem Pegel „spricht“ erkannt wird (grüne Kachel) | `0.035` |
| `mikrofonDauerhaftOffen` | Mikrofon bleibt offen → iPad fragt nur einmal nach Erlaubnis | `true` |
| `mikrofonNurBeimSprechen` | Mikrofon nur während der Aufnahmen öffnen | `false` |
| `standbildDatei` | rundes Bild bei „Melo hört zu …“ | `melo.jpg` |
| `ablauf` | Videos (je Sprache), `danachAufnehmen`, `aufnahmeName`, `frage` (je Sprache; nach jedem „?“ neuer Absatz) | 4 Schritte |
| `endbildschirmSekunden` | Dauer von „Anruf beendet“ | `5` |

Oberflächentexte (Annehmen, Hinweise, Knöpfe …) stehen in `public/i18n.js` (DE und EN).

> ⚠️ Nach Änderungen am Verbindungston auf dem iPad **mit Ton testen**: Mit dem Rauschen lief
> Melo auf dem iPad stumm; seit `"aus"` funktioniert es.

---

## Fehlersuche

| Problem | Ursache / Lösung |
|---|---|
| iPad zeigt alte Version | Seite zweimal öffnen; sonst Export-Seite → „Videos & Seite neu laden“ bzw. „App zurücksetzen“ (mit WLAN). Versionsnummer prüfen. |
| Melo ohne Ton | Stummschalter, Lautstärke, Bluetooth prüfen. `verbindungston` auf `"aus"` lassen. |
| Ton kommt mit AirPods aus dem Lautsprecher | Bekannt: Bei offenem Mikrofon schaltet iOS in einen Telefonat-Modus. Ohne Kopfhörer oder mit Kabel-Kopfhörer betreiben. |
| Mikrofon-Abfrage bei jedem Anruf | `mikrofonDauerhaftOffen: true` lassen. Nach einem Neustart der App fragt iOS einmal neu. |
| Video wirkt vergrößert | Seit Version 34 behoben (App passt das Video selbst ein). Falls es wieder auftritt: Screenshot, welches Video, welche Sprache. |
| Export-Seite geht nicht auf | 5 Tipps innerhalb von 3 Sekunden auf die Uhrzeit oben (ab Version 35 auch schnell). |

---

## Datenschutz (Hinweise, keine Rechtsberatung)

Technisch:
- Die App sendet **keine Daten an Dritte** (kein Tracking, keine externen Dienste).
  Aufnahmen bleiben auf dem iPad, bis sie exportiert werden.
- Es wird nur **Ton** aufgenommen; Namen o. Ä. werden nicht abgefragt.

Vor dem Einsatz mit der Datenschutzstelle klären:
- **Information und Einwilligung** der Besucher vor der Aufnahme (Verantwortliche, Zweck,
  Speicherdauer, Rechte) – z. B. Hinweisschild und/oder Hinweis in der App.
- Umgang mit **Minderjährigen** (unter 16).
- **Löschfrist** und **sicherer Ablageort** der exportierten ZIP-Dateien.
- Ggf. Weiterverarbeitung (Transkription, Veröffentlichung) gesondert erwähnen.
- Das Export-Passwort steht nur verschlüsselt im Repo; wirksamer Schutz ist zusätzlich Geführter Zugriff + Gerätecode.

---

## Alternative: Laptop als Server (optional)

Nur Python 3 nötig. Aufnahmen landen dann direkt als Dateien auf dem Laptop.

```bash
python3 server.py
```

→ `http://localhost:8000` (Laptop als Gerät). Für iPad im selben WLAN:

```bash
python3 server.py --https
```

→ angezeigte `https://…:8443`-Adresse öffnen, Zertifikatswarnung bestätigen.

Aufnahmen liegen in `recordings/<Datum_Uhrzeit>/` (Original + MP3-Kopie, falls ffmpeg
installiert ist). Fällt der Server aus, speichert die App auf dem Gerät.

---

## Dateien

```
public/                     die App (wird auf GitHub Pages veröffentlicht)
  index.html, style.css      Anruf-Oberfläche
  app.js                     Ablauf, Aufnahme, Sprechanzeige, Video-Einpassung
  i18n.js                    Oberflächentexte DE/EN
  config.json                Ablauf, Fragen, Einstellungen
  admin.html, admin.js       Export-Seite
  storage.js                 Speichern auf dem iPad + ZIP-Export
  sw.js, version.js          Offline-Betrieb und Versionsprüfung
  manifest.webmanifest       Home-Bildschirm-App
  melo.jpg                   Foto von Melo
  videos/, videos/en/        Videos Deutsch / Englisch
server.py                   optionaler Laptop-Server
.github/workflows/pages.yml Veröffentlichung auf GitHub Pages
```
