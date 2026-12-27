import * as A from "./archivio.js";
import { dati } from "./archivio.js";
import * as M from "./mazzo.js";
import * as V from "./voce.js";
import { nuovoTest, livelloDi, LIVELLI, PER_LIVELLO } from "./test.js";
import { scena } from "./scena.js";

const app = document.getElementById("app"), barra = document.getElementById("barra"), avviso = document.getElementById("avviso");
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const plur = (n, uno, tanti) => `${n} ${n === 1 ? uno : tanti}`;
const ALTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/></svg>';
const CHIUDI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';
const FRECCIA = '<svg viewBox="0 0 24 24" width="22" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

let azioni = {}, tasti = null, timer;
// one place draws every screen; buttons carry data-a="name" and azioni.name() answers
function schermo(html, az = {}, { piena = false, tasto = null } = {}) {
  azioni = az; tasti = tasto; barra.hidden = piena;
  app.className = piena ? "piena" : ""; app.innerHTML = html;
}
function di(testo) {
  avviso.textContent = testo; avviso.className = "su";
  clearTimeout(timer); timer = setTimeout(() => (avviso.className = ""), 4500);
}
app.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b && !b.disabled) azioni[b.dataset.a]?.(b, e); });
addEventListener("keydown", e => { if (tasti && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) tasti(e); });

const evidenzia = f => esc(f).replace(/\{(.+?)\}/, "<mark>$1</mark>");
const conBuco = f => esc(f).replace(/\{(.+?)\}/, '<span class="buco" role="img" aria-label="parola che manca"></span>');
// hide the word (and its forms) inside its own definition while you are guessing
function velata(v) {
  const forme = [M.mostra(v).replace(/^(il|lo|la|i|gli|le) |^l'/i, ""), ...v.f].filter(f => f.length > 3);
  if (!forme.length) return esc(v.d);
  const re = new RegExp(`(?<![\\p{L}])(${forme.map(f => f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\p{L}])`, "giu");
  return esc(v.d.replace(re, "…"));
}

/* ---------- first visit ---------- */
async function benvenuto() {
  schermo(`${scena()}<h1>Ciao! Impariamo l'italiano in italiano.</h1>
    <p>Qui non c'è nessuna traduzione. Guardi, ascolti, parli.</p>
    <p id="audio" class="nota">Cerco una voce italiana…</p>
    <div class="gruppo"><button class="btn forte larga" data-a="test">Scopri il tuo livello</button>
    <button class="btn larga" data-a="zero">Parto da zero</button></div>`,
    { test: faiTest, zero() { dati.livello = { da: 1, liv: 1, data: A.giorno() }; A.salva(); vai("oggi"); },
      prova: () => provaVoce("Ciao! Come stai? Andiamo a prendere un caffè?") }, { piena: true });
  const ok = await V.pronta(), p = document.getElementById("audio");
  if (p) p.innerHTML = ok ? '<button class="btn larga" data-a="prova">🔊 Prova la voce</button><span id="aiuto" role="status"></span>' : esc(SENZA_VOCE);
}
const SENZA_VOCE = "Su questo telefono non trovo una voce italiana. Apri le impostazioni del telefono, cerca “sintesi vocale” e scarica l'italiano. Puoi studiare anche senza audio.";

// a muted phone still reports "playing", so after the sound we always say what to check
function provaVoce(frase) {
  const p = document.getElementById("aiuto"); if (p) p.textContent = "";
  V.parla(frase, { esito: ok => { if (p) p.innerHTML = ok
    ? "<b>Non senti niente?</b> 🔔 Togli la modalità silenziosa. 🔊 Alza il volume. 🎧 Guarda se le cuffie sono collegate."
    : "<b>La voce non parte.</b> Apri le impostazioni del telefono, cerca “sintesi vocale” e scarica una voce italiana. Poi chiudi e riapri l'app."; } });
}

/* ---------- placement test ---------- */
function faiTest() {
  const t = nuovoTest();
  const passo = () => {
    const { parola: p, scelte } = t.domanda(), frase = p.s[0][1];
    let fatto = false;
    const scegli = id => {
      if (fatto) return; fatto = true;
      const ok = id === p.id, fine = t.rispondi(ok);
      for (const b of app.querySelectorAll("[data-id]")) {
        b.disabled = true;
        if (b.dataset.id === p.id) b.classList.add("si"); else if (b.dataset.id === id) b.classList.add("no");
      }
      setTimeout(() => (fine ? risultato(fine) : passo()), ok ? 550 : 1700);
    };
    schermo(`<div class="testa"><button data-a="esci" aria-label="Chiudi il test">${CHIUDI}</button><span>Domanda ${t.numero}</span><span>Livello ${t.livello}</span></div>
      <div class="carta prova"><p class="compito">Che cosa vuol dire?</p>
      <div class="testo"><h1 class="parola">${esc(p.id)}</h1><button class="ascolta" data-a="ascolta" aria-label="Ascolta">${ALTO}</button></div><p class="def">${evidenzia(frase)}</p></div>
      <div class="scelte">${scelte.map(s => `<button data-a="scegli" data-id="${esc(s.id)}"><span aria-hidden="true">${s.e}</span><span>${velata(s)}</span></button>`).join("")}
      <button data-a="scegli" data-id=""><span aria-hidden="true">🤷</span><span>Non lo so</span></button></div>`,
      { esci: () => (V.zitto(), avvia()), ascolta: () => V.parla(frase), scegli: b => scegli(b.dataset.id) }, { piena: true });
    scrollTo(0, 0); V.parla(p.id);
  };
  passo();
}
function risultato(r) {
  V.zitto();
  dati.livello = { da: r.da, liv: r.liv, data: A.giorno() };
  dati.prima = r.sbagliate; A.salva();
  const testo = r.da === 1 ? "Cominciamo dalle parole più usate." : `Conosci già molte delle prime ${r.da - 1} parole. Cominciamo da lì.`;
  schermo(`<div class="carta" style="padding-top:12vh"><div class="emoji">🎯</div><h1>Il tuo livello è ${r.liv} di ${LIVELLI}</h1><p class="def">${testo}</p>
    ${r.sbagliate.length ? `<p>Le parole difficili del test arrivano per prime:</p><p><b>${r.sbagliate.map(esc).join(", ")}</b></p>` : ""}</div>
    <div class="giu"><button class="btn forte larga" data-a="ok">Avanti</button></div>`, { ok: () => vai("oggi") }, { piena: true });
}

/* ---------- today ---------- */
function oggi() {
  const rip = M.daRipassare().length, nuove = M.prossimeNuove(M.nuoveRimaste()).length, niente = !rip && !nuove;
  const saluto = (h => (h < 5 ? "Buonanotte!" : h < 13 ? "Buongiorno!" : h < 18 ? "Buon pomeriggio!" : "Buonasera!"))(new Date().getHours());
  const liv = Array.from({ length: LIVELLI }, () => 0);
  for (const id of new Set([...Object.keys(dati.carte), ...Object.keys(dati.note)])) { const v = M.perId.get(id); if (v?.r) liv[livelloDi(v.r) - 1]++; }
  const imparate = Object.keys(dati.carte).filter(id => M.perId.has(id)), solide = imparate.filter(id => M.solida(dati.carte[id])).length;
  const qui = dati.livello.liv - 1;
  schermo(`${scena()}<h1>${saluto}</h1>
    ${niente ? `<p>Per oggi hai finito. Bravo! ${prossima()}</p><button class="btn larga" data-a="ancora">Altre 5 parole nuove</button>`
      : `<div class="conti"><div><b>${rip}</b>da ripassare</div><div><b>${nuove}</b>${nuove === 1 ? "nuova" : "nuove"}</div></div>
         <button class="btn forte larga" data-a="via">Comincia ${FRECCIA}</button>`}
    <h2>Le tue parole</h2>
    <div class="livelli" role="img" aria-label="Livello ${qui + 1} di ${LIVELLI}">${liv.map((n, i) => `<i class="${i === qui ? "qui" : ""}" style="--p:${i < qui ? 100 : Math.min(100, n / PER_LIVELLO * 100)}%"></i>`).join("")}</div>
    <p class="piano">Livello ${qui + 1} di ${LIVELLI}. ${imparate.length ? `Hai ${plur(imparate.length, "parola", "parole")} nel mazzo${solide ? `, ${solide} ben ${solide === 1 ? "salda" : "salde"} in testa` : ""}.` : "Il mazzo è ancora vuoto."}</p>
    <h2>I panni stesi</h2><p class="piano">Ogni giorno di studio c'è un vestito in più sul filo. Riempilo fino a domenica!</p>`,
    { via: () => sessione(M.nuoveRimaste()), ancora: () => sessione(5) });
}
function prossima() {
  const d = Object.values(dati.carte).map(c => new Date(c.due)).sort((a, b) => a - b)[0];
  return d ? `Il prossimo ripasso è tra ${M.fraQuanto(Math.max(0, d - Date.now()))}.` : "";
}

/* ---------- study session ---------- */
function sessione(quanteNuove) {
  // reviews first, while you're fresh; then new words. A new word comes back after three other cards.
  const coda = [...M.daRipassare().map(id => ({ id })), ...M.prossimeNuove(quanteNuove).map(id => ({ id, nuova: true }))];
  const viste = new Set(), imparate = new Set(); let fatte = 0;
  if (!coda.length) return vai("oggi");

  const testa = () => { const totale = fatte + coda.length + 1; return `<div class="testa"><button data-a="esci" aria-label="Chiudi">${CHIUDI}</button>
    <div class="avanza" role="progressbar" aria-label="Avanzamento" aria-valuemin="0" aria-valuemax="${totale}" aria-valuenow="${fatte}"><i style="--p:${fatte / totale * 100}%"></i></div><span>${fatte + 1}/${totale}</span></div>`; };
  const esci = () => { V.zitto(); viste.size || imparate.size ? fine() : vai("oggi"); };

  function avanti() {
    if (!coda.length) coda.push(...M.traPoco().map(id => ({ id, breve: true })));   // still learning: once more before we stop
    const x = coda.shift();
    if (!x) return fine();
    x.nuova ? presenta(x.id) : chiedi(x.id);
    scrollTo(0, 0);
  }
  function presenta(id) {
    const v = M.perId.get(id), frase = v.s[0][1], audio = v.t === "e" ? frase : `${M.mostra(v)}. ${frase}`;
    const ok = () => { M.impara(id); imparate.add(id); fatte++; coda.splice(Math.min(3, coda.length), 0, { id }); controlla(); avanti(); };
    const nota = () => { M.giaNota(id); fatte++;
      const altra = M.prossimeNuove(coda.filter(c => c.nuova).length + 1).find(i => !coda.some(c => c.id === i)); // swap in another word
      if (altra) coda.push({ id: altra, nuova: true }); avanti(); };
    schermo(`${testa()}<div class="carta"><p class="compito">${v.t === "e" ? "Espressione nuova" : "Parola nuova"}</p><div class="emoji">${v.e}</div>
      <h1 class="parola">${esc(M.mostra(v))}</h1><p class="def">${esc(v.d)}</p><p class="frase">${evidenzia(frase)}</p>
      <button class="ascolta" data-a="ascolta" aria-label="Ascolta">${ALTO}</button></div>
      <div class="giu fila"><button class="btn" data-a="nota">La so già</button><button class="btn forte" data-a="ok">Avanti</button></div>`,
      { esci, ok, nota, ascolta: () => V.parla(audio) },
      { piena: true, tasto: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ok(); } } });
    V.parla(audio);
  }
  function chiedi(id) {
    const v = M.perId.get(id), frase = M.fraseDi(v, id);
    schermo(`${testa()}<div class="carta"><p class="compito">Di' la frase ad alta voce</p><div class="emoji">${v.e}</div>
      <p class="def">${velata(v)}</p><p class="frase">${conBuco(frase)}</p></div>
      <div class="giu"><button class="btn forte larga" data-a="mostra">Mostra</button></div>`,
      { esci, mostra: () => svela(id, v, frase) },
      { piena: true, tasto: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); svela(id, v, frase); } } });
  }
  function svela(id, v, frase) {
    const tra = M.anteprima(id), nomi = { 1: "Di nuovo", 2: "Difficile", 3: "Bene", 4: "Facile" };
    const forme = v.f.filter(f => f.length > 1 && f !== M.mostra(v)).slice(0, 5);
    const vota = n => {
      viste.add(id); M.rispondi(id, n); fatte++; controlla();
      if (n === 1) coda.splice(Math.min(4, coda.length), 0, { id });   // missed: see it again after four other cards
      avanti();
    };
    schermo(`${testa()}<div class="carta"><p class="compito">L'hai detta così?</p><div class="emoji">${v.e}</div>
      <h1 class="parola">${esc(M.mostra(v))}</h1><p class="frase">${evidenzia(frase)}</p>
      ${forme.length ? `<p class="forme">Anche: <b>${forme.map(esc).join(", ")}</b></p>` : ""}
      <button class="ascolta" data-a="ascolta" aria-label="Ascolta">${ALTO}</button></div>
      <div class="giu"><div class="voti">${[1, 2, 3, 4].map(n => `<button data-a="vota" data-v="${n}">${nomi[n]}<small>${tra[n]}</small></button>`).join("")}</div></div>`,
      { esci, ascolta: () => V.parla(frase), vota: b => vota(+b.dataset.v) },
      { piena: true, tasto: e => { if ("1234".includes(e.key)) vota(+e.key); else if (e.key === " ") { e.preventDefault(); V.parla(frase); } } });
    V.parla(frase);
  }
  function fine() {
    const el = [...imparate].map(id => M.perId.get(id));
    schermo(`<div class="carta" style="padding-top:8vh"><div class="emoji">👏</div><h1>Finito!</h1>
      <p class="def">${plur(viste.size, "carta ripassata", "carte ripassate")}, ${plur(el.length, "parola nuova", "parole nuove")}.</p></div>
      ${el.length ? `<h2>Usale oggi con qualcuno</h2><ul class="elenco">${el.map(v => `<li><div class="riga" data-a="senti" data-id="${esc(v.id)}"><span class="e">${v.e}</span><b>${esc(M.mostra(v))}</b><small>🔊</small></div></li>`).join("")}</ul>` : ""}
      <div class="giu"><button class="btn forte larga" data-a="ok">Avanti</button></div>`,
      { ok: () => vai("oggi"), senti: b => V.parla(M.perId.get(b.dataset.id).s[0][1]) }, { piena: true });
  }
  avanti();
}
function controlla() { if (A.salvataggioRotto) di("Attenzione: non riesco a salvare. Forse la memoria è piena o la navigazione è privata."); }

/* ---------- word list ---------- */
let filtro = "mazzo", cerca = "";
function parole() {
  const FILTRI = { mazzo: "Nel mazzo", dopo: "In arrivo", note: "Le so già", tutte: "Tutte" };
  const senza = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const lista = () => {
    const q = senza(cerca.trim()), tutte = [...M.parole, ...M.espressioni];
    let r = q ? tutte.filter(v => senza(M.mostra(v)).includes(q) || v.f.some(f => senza(f).startsWith(q)))
      : filtro === "mazzo" ? tutte.filter(v => dati.carte[v.id]) : filtro === "note" ? tutte.filter(v => dati.note[v.id])
      : filtro === "dopo" ? M.prossimeNuove(60).map(i => M.perId.get(i)) : tutte;
    const max = 150;
    return (r.length ? "" : `<p class="nota">${q ? "Non trovo questa parola." : filtro === "mazzo" ? "Il mazzo è vuoto. Comincia da “Oggi”!" : "Qui non c'è ancora niente."}</p>`) +
      `<ul class="elenco">${r.slice(0, max).map(v => { const c = dati.carte[v.id];
        const stato = dati.note[v.id] ? "la so" : c ? (M.solida(c) ? "salda" : c.state === M.State.Review ? "in ripasso" : "nuova") : "";
        return `<li><details><summary><span class="e">${v.e}</span><b>${esc(M.mostra(v))}</b><small>${stato}</small></summary><div class="dentro"><p>${esc(v.d)}</p>
          ${v.s.map(s => `<p>${evidenzia(s[1])}</p>`).join("")}<button class="btn" data-a="senti" data-id="${esc(v.id)}">🔊 Ascolta</button>
          ${c ? `<button class="btn" data-a="so" data-id="${esc(v.id)}">La so già</button>` : `<button class="btn" data-a="metti" data-id="${esc(v.id)}">Metti nel mazzo</button>`}</div></details></li>`; }).join("")}</ul>` +
      (r.length > max ? `<p class="piano">Ne vedi ${max} di ${r.length}. Cerca una parola per trovarla.</p>` : "");
  };
  const ridisegna = () => (document.getElementById("lista").innerHTML = lista());
  schermo(`<h1>Parole</h1><input type="search" id="cerca" placeholder="Cerca una parola" aria-label="Cerca una parola" autocapitalize="off" value="${esc(cerca)}">
    <div class="filtri">${Object.entries(FILTRI).map(([k, n]) => `<button data-a="filtra" data-f="${k}" aria-pressed="${k === filtro}">${n}</button>`).join("")}</div><div id="lista">${lista()}</div>`,
    { filtra(b) { filtro = b.dataset.f; cerca = ""; parole(); },
      senti: b => V.parla(M.perId.get(b.dataset.id).s.map(s => s[1]).join(" ")),
      metti(b) { M.aggiungi(b.dataset.id); di("Fatto: è nel mazzo."); controlla(); ridisegna(); },
      so(b) { M.giaNota(b.dataset.id); di("Bene! Non te la chiedo più."); controlla(); ridisegna(); } });
  document.getElementById("cerca").addEventListener("input", e => { cerca = e.target.value; ridisegna(); });
}

/* ---------- options ---------- */
async function opzioni() {
  let sicuro = false;
  schermo(`<h1>Opzioni</h1>
    <label for="nuove">Parole nuove al giorno</label><select id="nuove">${[0, 5, 10, 15, 20].map(n => `<option ${n === dati.imp.nuove ? "selected" : ""}>${n}</option>`).join("")}</select>
    <label for="voce">Voce</label><select id="voce"><option value="">Cerco le voci…</option></select>
    <label for="vel">Velocità della voce</label><input type="range" id="vel" min="0.6" max="1.1" step="0.05" value="${dati.imp.velocita}">
    <button class="btn larga" data-a="prova">🔊 Prova la voce</button><span id="aiuto" role="status"></span>
    <h2>I tuoi progressi</h2><p class="piano">Sono solo su questo dispositivo. Salva una copia ogni tanto, o per passare a un altro telefono.</p>
    <div class="gruppo"><button class="btn larga" data-a="esporta">Salva una copia</button>
    <label class="btn larga" style="margin:0" for="file">Apri una copia</label><input type="file" id="file" accept=".json,application/json" hidden></div>
    <h2>Ricomincia</h2><div class="gruppo"><button class="btn larga" data-a="test">Rifai il test di livello</button><button class="btn male larga" data-a="via">Cancella tutto</button></div>
    <h2>Grazie a</h2><p class="piano">Frasi: molte vengono da <a href="https://tatoeba.org" rel="noopener">Tatoeba</a> (CC BY 2.0). Frequenza delle parole: <a href="https://github.com/hermitdave/FrequencyWords" rel="noopener">FrequencyWords</a> (CC BY-SA 4.0). Ripasso: FSRS.</p>`,
    { prova: () => provaVoce("Ciao! Che si mangia oggi? Ho una fame!"),
      test: faiTest,
      esporta() {
        const a = document.createElement("a"), u = URL.createObjectURL(new Blob([A.esporta()], { type: "application/json" }));
        a.href = u; a.download = `italiano-${A.giorno()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); di("Copia salvata nei tuoi file.");
      },
      via(b) { if (!sicuro) { sicuro = true; b.textContent = "Sei sicuro? Tocca ancora per cancellare"; return; } A.azzera(); avvia(); } });
  const on = (id, f) => document.getElementById(id).addEventListener("change", f);
  on("nuove", e => { dati.imp.nuove = +e.target.value; A.salva(); });
  on("vel", e => { dati.imp.velocita = +e.target.value; A.salva(); V.parla("Va bene così?"); });
  on("voce", e => { dati.imp.voce = e.target.value; A.salva(); V.parla("Ciao, questa è la mia voce."); });
  on("file", async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const ok = A.importa(await f.text()); di(ok ? "Fatto! I tuoi progressi sono tornati." : "Ho letto la copia, ma non riesco a salvarla."); vai("oggi"); }
    catch { di("Non riesco a leggere questo file. È una copia di questa app?"); }
    e.target.value = "";
  });
  await V.pronta(); const s = document.getElementById("voce");
  if (s) s.innerHTML = V.vociItaliane().map(v => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === dati.imp.voce ? "selected" : ""}>${esc(v.name)}</option>`).join("") || '<option value="">Nessuna voce italiana</option>';
}

/* ---------- navigation ---------- */
const PAGINE = { oggi, parole, opzioni };
function vai(p) { if (location.hash === "#" + p) mostraPagina(); else location.hash = p; }
function mostraPagina() {
  if (!dati.livello) return benvenuto();
  const p = PAGINE[location.hash.slice(1)] ? location.hash.slice(1) : "oggi";
  V.zitto(); PAGINE[p](); scrollTo(0, 0);
  for (const a of barra.children) a.hash === "#" + p ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
}
const avvia = () => vai("oggi");
addEventListener("hashchange", mostraPagina);

A.carica();
M.caricaParole().then(mostraPagina).catch(() => schermo(`<div class="carta" style="padding-top:25vh"><div class="emoji">📡</div><h1>Non riesco a caricare le parole</h1><p class="def">Controlla Internet e prova di nuovo.</p></div><button class="btn forte larga" data-a="r">Riprova</button>`, { r: () => location.reload() }, { piena: true }));
// offline copy; only on https or localhost
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
