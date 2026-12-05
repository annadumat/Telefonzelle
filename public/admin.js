/* Export-Seite: Aufnahmen auf dem Gerät ansehen, als ZIP teilen, löschen. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const S = window.TZStore;
  let recs = [], logs = [];
  let prepared = null; // { file, ids }
  const urls = [];

  const pad = (n) => String(n).padStart(2, "0");
  const fmtBytes = (b) => b > 1e9 ? (b / 1e9).toFixed(1) + " GB" : b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.round(b / 1e3) + " KB";
  // Macht Text sicher für innerHTML (< > & " ' werden zu harmlosen Zeichen-Codes)
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtSession = (id) => { const m = /^(\d{4})-(\d\d)-(\d\d)_(\d\d)-(\d\d)/.exec(id); return m ? `${m[3]}.${m[2]}.${m[1]}, ${m[4]}:${m[5]} Uhr` : id; };

  // ---------------------------------------------------------------- Passwort
  // In config.json steht nur ein Prüfwert (PBKDF2-SHA-256 mit Salt), nie das Passwort selbst.
  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  async function derive(passwort, saltBytes, iterationen) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(passwort), "PBKDF2", false, ["deriveBits"]);
    return crypto.subtle.deriveBits({ name: "PBKDF2", salt: saltBytes, iterations: iterationen, hash: "SHA-256" }, key, 256);
  }

  async function checkPin() {
    let cfg = null;
    try { cfg = (await (await fetch("config.json")).json()).adminPasswort; } catch (_) {}
    $("pin").hidden = false;
    // Ohne gültigen Eintrag bleibt die Seite gesperrt (nie "offen", wenn config.json fehlt).
    if (!cfg || !cfg.hash || !cfg.salt || !cfg.iterationen || !(window.crypto && crypto.subtle)) {
      $("pin-input").disabled = true;
      $("pin-msg").textContent = "Export-Seite gesperrt: kein gültiges Passwort in config.json (adminPasswort) oder Seite nicht über HTTPS geöffnet.";
      return new Promise(() => {});
    }
    $("pin-input").focus();
    await new Promise((resolve) => {
      $("pin-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = $("pin-form").querySelector("button");
        btn.disabled = true; $("pin-msg").textContent = "Prüfe …";
        let ok = false;
        try { ok = b64(await derive($("pin-input").value, unb64(cfg.salt), cfg.iterationen)) === cfg.hash; } catch (_) {}
        btn.disabled = false;
        if (ok) { $("pin-input").value = ""; $("pin-msg").textContent = ""; $("pin").hidden = true; resolve(); }
        else { $("pin-msg").textContent = "Falsches Passwort"; $("pin-input").value = ""; $("pin-input").focus(); }
      });
    });
  }

  /** Generator: erzeugt aus einem neuen Passwort den Eintrag für config.json. */
  function setupPasswortGenerator() {
    $("pw-make").onclick = async () => {
      const a = $("pw-new").value, bb = $("pw-new2").value, out = $("pw-out"), msg = $("pw-msg");
      out.hidden = true; $("pw-copy").hidden = true;
      if (a.length < 4) { msg.textContent = "Bitte mindestens 4 Zeichen."; return; }
      if (a !== bb) { msg.textContent = "Die beiden Eingaben stimmen nicht überein."; return; }
      msg.textContent = "Erzeuge …";
      const salt = crypto.getRandomValues(new Uint8Array(16)), it = 310000;
      const hash = b64(await derive(a, salt, it));
      out.textContent = `"adminPasswort": { "salt": "${b64(salt)}", "iterationen": ${it}, "hash": "${hash}" },`;
      out.hidden = false; $("pw-copy").hidden = false;
      $("pw-new").value = $("pw-new2").value = "";
      msg.textContent = "Diese Zeile in public/config.json die bisherige Zeile \"adminPasswort\" ersetzen lassen (siehe README)." +
        (a.length < 8 ? " Hinweis: Kurze Passwörter lassen sich aus dem öffentlichen Eintrag durch Ausprobieren herausfinden." : "");
    };
    $("pw-copy").onclick = async () => {
      try { await navigator.clipboard.writeText($("pw-out").textContent); $("pw-msg").textContent = "Kopiert ✓"; }
      catch (_) { $("pw-msg").textContent = "Kopieren nicht möglich – bitte Text markieren und kopieren."; }
    };
  }
  setupPasswortGenerator();

  // ---------------------------------------------------------------- Aufnahmen auf dem Laptop (server.py)
  async function loadServer() {
    let calls;
    try {
      const r = await fetch("api/recordings", { cache: "no-store" });
      if (!r.ok) return;
      calls = await r.json();
    } catch (_) { return; }   // kein Server → Abschnitt bleibt ausgeblendet
    $("server-section").hidden = false;
    $("st-server").hidden = false;
    const isMedia = (n) => /\.(m4a|mp3|mp4|webm|ogg|wav)$/i.test(n);
    $("st-server").querySelector("b").textContent = calls.reduce((n, c) => n + c.files.filter((f) => isMedia(f.name) && !/_konvertiert\.mp4$|\.mp3$/i.test(f.name)).length, 0);

    const box = $("server-calls");
    if (!calls.length) { box.innerHTML = '<p class="empty">Noch keine Anrufe auf dem Laptop gespeichert.</p>'; return; }
    box.innerHTML = "";
    for (const c of calls) {
      const log = c.log || {};
      const div = document.createElement("div");
      div.className = "call";
      const dur = log.dauerSekunden != null ? `${Math.floor(log.dauerSekunden / 60)}:${pad(log.dauerSekunden % 60)} min` : "";
      div.innerHTML = `<div class="call-head"><strong>${esc(fmtSession(c.session))}</strong><small>${esc(dur)}${log.sprache ? " · " + esc(String(log.sprache).toUpperCase()) : ""}${log.aufgelegt ? " · aufgelegt" : ""}</small></div>`;

      // Original und Kopie (mp3 / _konvertiert.mp4) zu einer Aufnahme zusammenfassen
      const groups = new Map();
      for (const f of c.files.filter((f) => isMedia(f.name))) {
        const base = f.name.replace(/_konvertiert(?=\.mp4$)/, "").replace(/\.[^.]+$/, "");
        if (!groups.has(base)) groups.set(base, []);
        groups.get(base).push(f);
      }
      for (const [base, files] of groups) {
        const row = document.createElement("div");
        row.className = "rec";
        // Zum Abspielen die überall lesbare Kopie bevorzugen
        const play = files.find((f) => /\.mp3$|_konvertiert\.mp4$/i.test(f.name)) || files[0];
        // Audio bekommt vom Server eine MP3-Kopie; ohne MP3 und mit .mp4/.webm ist es ein Video
        const isVideo = !files.some((f) => /\.mp3$/i.test(f.name)) && /\.(mp4|webm)$/i.test(play.name);
        const media = document.createElement(isVideo ? "video" : "audio");
        media.controls = true; media.preload = "metadata"; media.src = play.url; media.playsInline = true;
        const name = document.createElement("span"); name.className = "name"; name.textContent = base;
        const links = document.createElement("span"); links.className = "files";
        for (const f of files) {
          const a = document.createElement("a"); a.href = f.url; a.download = f.name;
          a.textContent = `${f.name.split(".").pop().toUpperCase()}${/_konvertiert/.test(f.name) ? " (Kopie)" : ""} · ${fmtBytes(f.size)}`;
          links.appendChild(a);
        }
        row.append(name, media, links);
        div.appendChild(row);
      }
      if (!groups.size) div.insertAdjacentHTML("beforeend", '<p class="note">Keine Aufnahmen (vor der ersten Antwort aufgelegt).</p>');
      box.appendChild(div);
    }
  }

  function showLastSave() {
    try {
      const l = JSON.parse(localStorage.getItem("tz-last-save") || "null");
      if (!l) return;
      const el = $("last-save");
      el.hidden = false;
      el.textContent = `Letzter Anruf (${fmtSession(l.session)}): ${l.text}`;
      el.style.color = l.ok ? "" : "#ffb4ae";
    } catch (_) {}
  }

  // ---------------------------------------------------------------- Anzeige
  async function load() {
    recs = await S.listRecordings();
    logs = await S.listLogs();
    const fresh = recs.filter((r) => !r.exported);
    $("st-new").querySelector("b").textContent = fresh.length;
    $("st-new").className = "stat " + (fresh.length ? "warn" : "ok");
    $("st-all").textContent = recs.length;
    $("st-calls").textContent = new Set([...recs.map((r) => r.session), ...logs.map((l) => l.session)]).size;
    $("btn-prep-new").disabled = !fresh.length;
    $("btn-prep-all").disabled = !recs.length;
    $("btn-del-exported").disabled = !recs.some((r) => r.exported);

    if (navigator.storage && navigator.storage.estimate) {
      const e = await navigator.storage.estimate();
      $("st-size").textContent = fmtBytes(e.usage || 0);
      $("st-size-l").textContent = "belegt" + (e.quota ? ` von ${fmtBytes(e.quota)}` : "");
    } else {
      $("st-size").textContent = fmtBytes(recs.reduce((n, r) => n + (r.size || 0), 0));
    }
    if (navigator.storage && navigator.storage.persisted) {
      const p = await navigator.storage.persisted();
      const el = $("st-persist");
      el.className = "stat " + (p ? "ok" : "warn");
      el.querySelector("b").textContent = p ? "ja" : "nein";
    }
    offlineStatus();
    renderCalls();
  }

  function emptySessions() {
    const withRec = new Set(recs.map((r) => r.session));
    return logs.map((l) => l.session).filter((s) => !withRec.has(s));
  }

  async function deleteCall(session) {
    const own = recs.filter((r) => r.session === session);
    const fresh = own.filter((r) => !r.exported).length;
    const msg = fresh
      ? `Achtung: ${fresh} Aufnahme(n) dieses Anrufs wurden noch NICHT exportiert und gehen verloren.\n\nAnruf vom ${fmtSession(session)} trotzdem löschen?`
      : `Anruf vom ${fmtSession(session)}${own.length ? ` mit ${own.length} Aufnahme(n)` : ""} löschen?`;
    if (!confirm(msg)) return;
    await S.deleteRecordings(own.map((r) => r.id));
    await S.deleteLogs([session]);
    prepared = null; $("export-panel").hidden = true;
    await load();
  }

  function renderCalls() {
    const empty = emptySessions();
    const btn = $("btn-del-empty");
    btn.hidden = !empty.length;
    btn.textContent = `Anrufe ohne Aufnahme löschen (${empty.length})`;

    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    const box = $("calls");
    const sessions = [...new Set([...recs.map((r) => r.session), ...logs.map((l) => l.session)])].sort().reverse();
    if (!sessions.length) { box.innerHTML = '<p class="empty">Noch keine Anrufe gespeichert.</p>'; return; }
    box.innerHTML = "";
    for (const s of sessions) {
      const log = (logs.find((l) => l.session === s) || {}).log || {};
      const div = document.createElement("div");
      div.className = "call";
      const dur = log.dauerSekunden != null ? `${Math.floor(log.dauerSekunden / 60)}:${pad(log.dauerSekunden % 60)} min` : "";
      const own = recs.filter((x) => x.session === s);
      div.innerHTML = `<div class="call-head"><strong>${fmtSession(s)}</strong><span class="right"><small>${dur}${log.sprache ? " · " + String(log.sprache).toUpperCase() : ""}${log.aufgelegt ? " · aufgelegt" : ""}</small><button class="danger del">Löschen</button></span></div>`;
      div.querySelector(".del").onclick = () => deleteCall(s);
      if (!own.length) div.insertAdjacentHTML("beforeend", '<p class="note">Keine Aufnahme (vor der ersten Antwort aufgelegt).</p>');
      for (const r of own) {
        const row = document.createElement("div");
        row.className = "rec";
        const url = URL.createObjectURL(S.blobOf(r)); urls.push(url);
        const media = document.createElement(r.mime.startsWith("video") ? "video" : "audio");
        media.controls = true; media.preload = "metadata"; media.src = url; media.playsInline = true;
        const name = document.createElement("span"); name.className = "name"; name.textContent = `${r.name}.${r.ext} · ${fmtBytes(r.size)}`;
        const tag = document.createElement("span"); tag.className = "tag" + (r.exported ? "" : " new"); tag.textContent = r.exported ? "exportiert" : "neu";
        const share = document.createElement("button"); share.textContent = "Teilen";
        share.onclick = () => shareFiles([new File([S.blobOf(r)], `${s}_${r.name}.${r.ext}`, { type: r.mime })], [r.id]);
        row.append(name, tag, media, share);
        div.appendChild(row);
      }
      box.appendChild(div);
    }
  }

  // ---------------------------------------------------------------- Export
  async function prepare(onlyNew) {
    const list = recs.filter((r) => !onlyNew || !r.exported);
    if (!list.length) return;
    $("export-panel").hidden = false;
    $("export-actions").hidden = true;
    $("export-info").textContent = `ZIP wird erstellt (${list.length} Aufnahmen) …`;
    $("export-bar").style.width = "30%";

    const files = list.map((r) => ({ name: `${r.session}/${r.name}.${r.ext}`, blob: S.blobOf(r), date: r.created }));
    for (const s of new Set(list.map((r) => r.session))) {
      const l = logs.find((x) => x.session === s);
      if (l) files.push({ name: `${s}/anruf.json`, text: JSON.stringify(l.log, null, 2), date: l.created });
    }
    const zip = await S.makeZip(files);
    const d = new Date();
    const fname = `telefonzelle_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}.zip`;
    prepared = { file: new File([zip], fname, { type: "application/zip" }), ids: list.map((r) => r.id) };

    $("export-bar").style.width = "100%";
    $("export-info").textContent = `${fname} · ${fmtBytes(zip.size)} – bereit.`;
    const dl = $("btn-download");
    if (dl.href) URL.revokeObjectURL(dl.href);
    dl.href = URL.createObjectURL(prepared.file);
    dl.download = fname;
    $("btn-share").hidden = !(navigator.canShare && navigator.canShare({ files: [prepared.file] }));
    $("export-actions").hidden = false;
  }

  async function shareFiles(files, ids) {
    // Wichtig: navigator.share direkt im Tipp aufrufen (iOS verlangt eine Nutzer-Geste)
    if (navigator.canShare && navigator.canShare({ files })) {
      try {
        await navigator.share({ files, title: "Telefonzelle Aufnahmen" });
        await S.markExported(ids);
        await load();
        return;
      } catch (e) {
        if (e.name === "AbortError") return; // abgebrochen → nichts markieren
        console.warn(e);
      }
    }
    // Fallback: Download
    const a = document.createElement("a");
    a.href = URL.createObjectURL(files[0]); a.download = files[0].name;
    document.body.appendChild(a); a.click(); a.remove();
    if (confirm("Wurde die Datei gespeichert? Dann als exportiert markieren.")) { await S.markExported(ids); await load(); }
  }

  $("btn-prep-new").onclick = () => prepare(true);
  $("btn-prep-all").onclick = () => prepare(false);
  $("btn-share").onclick = () => prepared && shareFiles([prepared.file], prepared.ids);
  $("btn-download").addEventListener("click", () => {
    setTimeout(async () => {
      if (prepared && confirm("Wurde die ZIP-Datei gespeichert? Dann als exportiert markieren.")) { await S.markExported(prepared.ids); await load(); }
    }, 1200);
  });
  $("btn-del-empty").onclick = async () => {
    const empty = emptySessions();
    if (!empty.length || !confirm(`${empty.length} Anruf(e) ohne Aufnahme aus der Liste löschen?`)) return;
    await S.deleteLogs(empty);
    await load();
  };

  $("btn-del-exported").onclick = async () => {
    const ex = recs.filter((r) => r.exported);
    if (!ex.length) return;
    if (!confirm(`${ex.length} exportierte Aufnahme(n) endgültig vom Gerät löschen?`)) return;
    await S.deleteRecordings(ex.map((r) => r.id));
    // Anruf-Protokolle ohne verbleibende Aufnahmen ebenfalls entfernen
    const left = new Set((await S.listRecordings()).map((r) => r.session));
    await S.deleteLogs(logs.map((l) => l.session).filter((s) => !left.has(s) && ex.some((r) => r.session === s)));
    $("export-panel").hidden = true; prepared = null;
    await load();
  };

  // ---------------------------------------------------------------- Offline-Cache
  function swMessage(msg, onMsg) {
    return navigator.serviceWorker.ready.then((reg) => {
      const ch = new MessageChannel();
      ch.port1.onmessage = (e) => onMsg(e.data);
      (reg.active || navigator.serviceWorker.controller).postMessage(msg, [ch.port2]);
    });
  }

  function offlineStatus() {
    const el = $("st-offline");
    if (!("serviceWorker" in navigator)) { el.className = "stat warn"; el.querySelector("b").textContent = "nein"; return; }
    if (!navigator.serviceWorker.controller) {
      el.className = "stat warn"; el.querySelector("b").textContent = "…";
      el.querySelector("span").textContent = "offline: wird vorbereitet";
      navigator.serviceWorker.ready.then(() => setTimeout(offlineStatus, 1500));
      return;
    }
    swMessage("status", (m) => {
      const ok = m.missing.length === 0;
      el.className = "stat " + (ok ? "ok" : "warn");
      el.querySelector("b").textContent = ok ? "ja" : `${m.missing.length} fehlen`;
      el.querySelector("span").textContent = ok ? "offline bereit" : "offline: " + m.missing.join(", ");
    });
  }

  $("btn-refresh").onclick = () => {
    if (!("serviceWorker" in navigator)) return;
    $("refresh-panel").hidden = false;
    $("refresh-info").textContent = "Lade …";
    swMessage("refresh", (m) => {
      if (m.type === "progress") {
        $("refresh-bar").style.width = (100 * m.done / m.total) + "%";
        $("refresh-info").textContent = `${m.done}/${m.total}: ${m.file}`;
      } else if (m.type === "done") {
        $("refresh-info").textContent = m.failed.length ? `Fertig, aber nicht geladen: ${m.failed.join(", ")} (Internet?)` : "Alles aktuell und offline verfügbar ✓";
        offlineStatus();
      }
    });
  };

  $("version").textContent = "Version " + (window.TZ_VERSION || "?");
  $("btn-reset").onclick = async () => {
    if (!confirm("Offline-Speicher der App leeren und neu laden? Aufnahmen bleiben erhalten. (Danach einmal mit Internet öffnen.)")) return;
    await S.resetApp();
    location.href = "./";
  };

  // Kommt die Seite aus dem Zurück-Cache des Browsers, Seite neu laden → PIN erneut abfragen
  window.addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });

  checkPin().then(() => { showLastSave(); loadServer(); return load(); }).catch((e) => { console.error(e); $("calls").innerHTML = `<p class="empty">Fehler: ${esc(e.message)}</p>`; });
})();
