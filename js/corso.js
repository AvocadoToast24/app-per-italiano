// The lesson player. A lesson is a queue of step numbers; a missed step goes back in the queue two places later.
// The queue is saved after every step, so closing the app in the middle loses nothing.
import * as A from "./archivio.js";
import { dati } from "./archivio.js";
import * as V from "./voce.js";
import { figura, palco } from "./figure.js";
import { conta, nuoveDi } from "./lezioni.js";

const mischia = a => a.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const nudo = t => t.replace(/[{}]/g, "");

export function lezione(lez, { schermo, esc, evidenzia, ALTO, CHIUDI, esci }) {
  const nuovo = () => ({ id: lez.id, coda: lez.passi.map((_, i) => i), errori: [] });
  let s = dati.aperta?.id === lez.id && dati.aperta.coda.every(i => lez.passi[i]) ? dati.aperta : nuovo();
  let vivo = 0; // goes up at every screen: late sounds and timers of an old screen do nothing
  const dopo = (ms, f) => { const m = vivo; setTimeout(() => m === vivo && f(), ms); };
  const chiudi = () => { vivo++; V.zitto(); esci(); };
  const testa = () => { const p = Math.max(0, 1 - s.coda.length / lez.passi.length);
    return `<div class="testa due"><button data-a="esci" aria-label="Chiudi">${CHIUDI}</button><div class="avanza" role="progressbar" aria-label="Avanzamento" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p * 100)}"><i style="--p:${p * 100}%"></i></div></div>`; };
  const altoparlante = `<button class="ascolta" data-a="ascolta" aria-label="Ascolta">${ALTO}</button>`;
  const mostra = (corpo, giu, az) => { vivo++; schermo(`${testa()}<div class="passo">${corpo}</div><div class="giu">${giu}</div>`, { esci: chiudi, ...az }, { piena: true }); scrollTo(0, 0); };

  function prossimo() {
    dati.aperta = s; A.salva();
    if (!s.coda.length) return fine();
    const i = s.coda[0], p = lez.passi[i];
    (p.g ? guarda : p.s ? scegli : p.c ? componi : p.p ? parla : p.storia ? storia : domanda)(p, i);
  }
  const fatto = () => { s.coda.shift(); prossimo(); };
  // wrong: remember it for the score, and ask again after two other steps
  function sbagliato(i) { if (!s.errori.includes(i)) s.errori.push(i); s.coda.splice(Math.min(3, s.coda.length), 0, i); }

  function guarda(p) {
    const due = p.g.length > 1, frasi = p.g.map(x => x[0]);
    mostra(p.g.map(([f, fig], k) => `<button class="quadro ${k ? "poi" : ""}" data-a="uno" data-k="${k}" aria-label="Ascolta: ${esc(nudo(f))}">${figura(fig)}<span class="frase">${evidenzia(f)}</span></button>`).join(""),
      `<div class="fila"><button class="btn" data-a="ascolta">🔊 Ascolta</button><button class="btn forte" data-a="ok">Avanti</button></div>`,
      { ok: fatto, uno: b => { scopri(); V.parla(frasi[b.dataset.k]); }, ascolta: () => V.parla(frasi) });
    const scopri = () => document.querySelector(".poi")?.classList.remove("poi"), m = vivo;
    V.parla(frasi, { passo: k => k && m === vivo && scopri() });
    if (due) dopo(3500, scopri);
  }

  function scegli(p, i) {
    const giusta = p.f[0], opz = mischia(p.f); let chiuso = false;
    mostra(`<p class="compito">👂 Ascolta e tocca 👆</p>${altoparlante}<p class="frase svela" id="testo"><button data-a="leggi" aria-label="Leggi la frase">Aa</button></p>
      <div class="figure">${opz.map((f, k) => `<button data-a="tocca" data-f="${esc(f)}" aria-label="Figura ${k + 1}">${figura(f)}</button>`).join("")}</div>`,
      `<button class="btn forte larga" data-a="ok" id="ok" hidden>Avanti</button>`,
      { ascolta: () => V.parla(p.s), leggi, ok: fatto, tocca(b) {
        if (chiuso) return; chiuso = true; leggi();
        const ok = b.dataset.f === giusta;
        for (const x of document.querySelectorAll("[data-f]")) { x.disabled = true; x.classList.add(x.dataset.f === giusta ? "si" : x === b ? "no" : "via"); }
        if (ok) return dopo(900, fatto);
        sbagliato(i); V.parla(p.s); document.getElementById("ok").hidden = false;
      } });
    function leggi() { const t = document.getElementById("testo"); if (t) t.textContent = p.s; }
    V.parla(p.s, { esito: ok => ok || leggi() }); // no sound? then show the words
  }

  function componi(p, i) {
    const pezzi = mischia([...p.c, ...(p.piu || [])]), scelti = []; let chiuso = false;
    const grande = t => t[0].toUpperCase() + t.slice(1), piccolo = t => t[0].toLowerCase() + t.slice(1), frase = p.c.join(" ") + ".";
    mostra(`<p class="compito">👆 Metti in ordine</p><div class="quadro">${figura(p.f)}</div><div class="riga-frase" id="riga" aria-live="polite"></div>
      <div class="pezzi">${pezzi.map((t, k) => `<button data-a="pezzo" data-k="${k}">${esc(piccolo(t))}</button>`).join("")}</div>`,
      `<button class="btn forte larga" data-a="ok" id="ok" hidden>Avanti</button>`,
      { ok: fatto,
        pezzo(b) { if (chiuso) return; b.disabled = true; scelti.push(+b.dataset.k); disegna(); if (scelti.length === p.c.length) giudica(); },
        togli(b) { if (chiuso) return; const [k] = scelti.splice(+b.dataset.n, 1); document.querySelector(`.pezzi [data-k="${k}"]`).disabled = false; disegna(); } });
    const riga = document.getElementById("riga");
    function disegna() { riga.innerHTML = scelti.map((k, n) => `<button data-a="togli" data-n="${n}">${esc(n ? piccolo(pezzi[k]) : grande(pezzi[k]))}</button>`).join(""); }
    function giudica() {
      chiuso = true; const ok = scelti.every((k, n) => pezzi[k] === p.c[n]);
      riga.classList.add(ok ? "si" : "no"); document.querySelector(".pezzi").hidden = true; V.parla(frase, { fine: () => ok && dopo(500, fatto) });
      if (!ok) { sbagliato(i); riga.insertAdjacentHTML("afterend", `<p class="frase">${esc(frase)}</p>`); }
      document.getElementById("ok").hidden = false;
    }
  }

  function parla(p) {
    mostra(`<p class="compito">🗣️ Parla!</p><div class="quadro">${figura(p.f)}</div><p class="frase" id="testo">…</p>`,
      `<button class="btn forte larga" data-a="svela">👂 Ascolta</button>`,
      { svela() {
        document.getElementById("testo").textContent = p.p; V.parla(p.p);
        document.querySelector(".giu").innerHTML = `<button class="btn larga" data-a="svela">🔊 Ascolta</button><div class="fila"><button class="btn" data-a="ancora">🔁 Ancora</button><button class="btn forte" data-a="ok">👍 Bene</button></div>`;
      }, ok: fatto, ancora() { s.coda.splice(Math.min(3, s.coda.length), 0, s.coda[0]); fatto(); } });
  }

  function storia(p) {
    let k = -1, fermo = false;
    mostra(`<div id="palco"></div><p class="frase" id="testo" aria-live="polite"></p><div class="punti" aria-hidden="true">${p.storia.map(() => "<i></i>").join("")}</div>`,
      `<div class="fila"><button class="btn" data-a="pausa" id="pausa">⏸ Pausa</button><button class="btn forte" data-a="ok">Avanti</button></div>`,
      { ok: () => vaiA(k + 1), pausa() { fermo = !fermo; document.getElementById("pausa").textContent = fermo ? "▶ Continua" : "⏸ Pausa"; fermo ? (n++, V.zitto()) : vaiA(k); } });
    let n = 0; const m = vivo;
    function vaiA(j) {
      if (m !== vivo) return;
      if (j >= p.storia.length) return fatto();
      if (j !== k) { document.getElementById("palco").innerHTML = palco(p.storia[j][1]); document.getElementById("testo").textContent = p.storia[j][0]; }
      k = j; const q = ++n;
      document.querySelectorAll(".punti i").forEach((x, y) => x.classList.toggle("ora", y <= j));
      if (fermo) return void V.parla(p.storia[j][0]);
      V.parla(p.storia[j][0], { fine: () => dopo(1000, () => q === n && !fermo && j < p.storia.length - 1 && vaiA(j + 1)) }); // the last picture waits for you
    }
    vaiA(0);
  }

  function domanda(p, i) {
    const riga = lez.passi.find(x => x.storia).storia[p.r]; let chiuso = false;
    const rispondi = si => b => {
      if (chiuso) return; chiuso = true;
      const ok = si === p.si; b.classList.add(ok ? "si" : "no");
      if (ok) return dopo(800, fatto);
      sbagliato(i); document.getElementById("scena").innerHTML = palco(riga[1]) + `<p class="frase">${esc(riga[0])}</p>`; V.parla(riga[0]);
      document.querySelector(".giu").innerHTML = `<button class="btn forte larga" data-a="ok">Avanti</button>`;
    };
    mostra(`<p class="compito">Sì o no?</p>${altoparlante}<p class="frase">${esc(p.q)}</p><div id="scena"><div class="emoji">🐱💭</div></div>`,
      `<div class="fila sino"><button class="btn" data-a="si">✓ Sì</button><button class="btn" data-a="no">✗ No</button></div>`,
      { ok: fatto, si: rispondi(true), no: rispondi(false), ascolta: () => V.parla(p.q) });
    V.parla(p.q);
  }

  function fine() {
    const tot = lez.passi.filter(conta).length, giuste = tot - s.errori.filter(i => conta(lez.passi[i])).length, parole = nuoveDi(lez);
    dati.lezioni[lez.id] = { giuste, tot, data: A.giorno() }; dati.aperta = null; A.segna("r"); A.salva();
    mostra(`<div class="emoji">🎉</div><h1 class="voto">${giuste} / ${tot}</h1>
      <div class="figure tre">${parole.map(([f, fig], k) => `<button data-a="senti" data-k="${k}" aria-label="Ascolta: ${esc(nudo(f))}">${figura(fig)}<span>${evidenzia(f)}</span></button>`).join("")}</div>`,
      `<div class="fila"><button class="btn" data-a="ancora">🔁 Ancora</button><button class="btn forte" data-a="ok">Avanti</button></div>`,
      { ok: chiudi, ancora() { s = nuovo(); prossimo(); }, senti: b => V.parla(parole[b.dataset.k][0]) });
  }
  prossimo();
}
