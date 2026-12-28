// Italian audio. First choice: the recorded clips in audio/ (they also play in silent mode).
// If a clip is missing, or you are offline and never played it, the phone's own voice reads instead.
import { dati } from "./archivio.js";
const sint = globalThis.speechSynthesis;
let voci = [];
function aggiorna() { voci = (sint?.getVoices() || []).filter(v => /^it([-_]|$)/i.test(v.lang)); }
if (sint) { aggiorna(); sint.addEventListener?.("voiceschanged", aggiorna); }

const BUONE = /natural|premium|enhanced|neural|migliorat|siri|google|federica|alice|emma|luca/i;
function vociItaliane() {
  return [...voci].sort((a, b) => BUONE.test(b.name) - BUONE.test(a.name) || a.name.localeCompare(b.name));
}
let ora = null, turno = 0; // "ora" keeps the utterance alive: some browsers drop it mid-sentence otherwise
const mute = new Set();    // voices the phone lists but that never start (often: not downloaded)
let fermata = 0;          // when we last really interrupted the phone voice
function ferma() { if (sint?.speaking || sint?.pending) { sint.cancel(); fermata = Date.now(); } }
// esito(true) when sound starts, esito(false) when no Italian voice would start
function sintesi(testo, { velocita = dati.imp.velocita, esito, fine } = {}) {
  if (!sint) { esito?.(false); return false; }
  const mio = ++turno, frase = testo.replace(/[{}]/g, "");
  const scelta = () => vociItaliane().find(v => !mute.has(v.voiceURI));
  const prova = (v, resto) => {
    if (mio !== turno) return;
    const u = ora = new SpeechSynthesisUtterance(frase);
    let finito = false;
    const chiudi = ok => {
      if (finito || mio !== turno) return;
      finito = true; clearTimeout(attesa);
      if (ok) return esito?.(true);
      if (v) mute.add(v.voiceURI);
      const altra = resto > 0 && scelta();
      if (altra) { sint.cancel(); setTimeout(() => prova(altra, resto - 1), 250); }
      else { mute.clear(); esito?.(false); }
    };
    u.lang = "it-IT"; u.rate = velocita; if (v) u.voice = v;
    u.onstart = () => chiudi(true);
    u.onend = () => { chiudi(true); if (mio === turno) fine?.(); };
    // "not-allowed" = the browser wants a tap first, so the voice itself is fine
    u.onerror = e => { if (/interrupted|canceled/.test(e.error)) return; if (e.error === "not-allowed") { finito = true; clearTimeout(attesa); esito?.(false); } else chiudi(false); };
    const attesa = setTimeout(() => chiudi(sint.speaking && !sint.pending), 3000);
    sint.resume(); sint.speak(u);
  };
  // Safari can lose a phrase spoken right after cancel(), so cancel only when needed and then wait.
  // With nothing playing, speak at once: iPhones only allow the first sound directly inside a tap.
  ferma();
  if (Date.now() - fermata < 250) setTimeout(() => prova(scelta(), 2), 250);
  else prova(scelta(), 2);
  return voci.length > 0;
}

/* ---------- recorded clips ---------- */
// text -> file name; strumenti/3_registra.py uses the same hash (FNV-1a, 32 bit)
export function clip(testo) {
  let h = 0x811c9dc5;
  for (let i = 0; i < testo.length; i++) h = Math.imul(h ^ testo.charCodeAt(i), 0x01000193) >>> 0;
  const n = h.toString(16).padStart(8, "0");
  return `audio/${n.slice(0, 2)}/${n}.mp3`;
}
const lettore = new Audio(); // one player for everything: iPhones only unlock the player you tapped for
export function zitto() {
  turno++; ferma();
  lettore.onended = lettore.onerror = lettore.onplaying = null; lettore.pause();
}
// testo: one text, or a list to read one after the other
// esito(ok) = did sound start; passo(i) = text i starts; fine() = everything was read
export function parla(testo, { esito, passo, fine } = {}) {
  zitto();
  const fila = [testo].flat().map(t => t.replace(/[{}]/g, "")), mio = turno;
  const suona = i => {
    if (mio !== turno) return;
    if (i >= fila.length) return fine?.();
    let caduto = false;
    const riserva = () => { if (caduto || mio !== turno) return; caduto = true; sintesi(fila.slice(i).join(" "), { esito, fine }); };
    lettore.onplaying = () => { if (!i) esito?.(true); passo?.(i); };
    lettore.onended = () => setTimeout(() => suona(i + 1), 220);
    lettore.onerror = riserva;
    lettore.src = clip(fila[i]);
    lettore.defaultPlaybackRate = lettore.playbackRate = dati.imp.velocita;
    lettore.play().catch(e => {
      if (e.name === "NotAllowedError") { if (mio === turno && !i) esito?.(false); } // no tap yet: stay quiet, the button works
      else if (e.name !== "AbortError") riserva();
    });
  };
  suona(0);
}
