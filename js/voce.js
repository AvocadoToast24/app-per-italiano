// Italian audio with the voice installed on the device.
import { dati } from "./archivio.js";
const sint = globalThis.speechSynthesis;
let voci = [];
function aggiorna() { voci = (sint?.getVoices() || []).filter(v => /^it([-_]|$)/i.test(v.lang)); }
if (sint) { aggiorna(); sint.addEventListener?.("voiceschanged", aggiorna); }

const BUONE = /natural|premium|enhanced|neural|migliorat|siri|google|federica|alice|emma|luca/i;
export function vociItaliane() {
  return [...voci].sort((a, b) => BUONE.test(b.name) - BUONE.test(a.name) || a.name.localeCompare(b.name));
}
// browsers load the voice list late: wait a moment before deciding there is none
export async function pronta(ms = 1500) {
  const fine = Date.now() + ms;
  while (sint && !voci.length && Date.now() < fine) { await new Promise(r => setTimeout(r, 100)); aggiorna(); }
  return voci.length > 0;
}
let ora = null, turno = 0; // "ora" keeps the utterance alive: some browsers drop it mid-sentence otherwise
const mute = new Set();    // voices the phone lists but that never start (often: not downloaded)
// esito(true) when sound starts, esito(false) when no Italian voice would start
export function parla(testo, { velocita = dati.imp.velocita, esito } = {}) {
  if (!sint) { esito?.(false); return false; }
  const mio = ++turno, frase = testo.replace(/[{}]/g, "");
  const scelta = () => voci.find(v => v.voiceURI === dati.imp.voce && !mute.has(v.voiceURI)) || vociItaliane().find(v => !mute.has(v.voiceURI));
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
    u.onstart = u.onend = () => chiudi(true);
    // "not-allowed" = the browser wants a tap first, so the voice itself is fine
    u.onerror = e => { if (/interrupted|canceled/.test(e.error)) return; if (e.error === "not-allowed") { finito = true; clearTimeout(attesa); esito?.(false); } else chiudi(false); };
    const attesa = setTimeout(() => chiudi(sint.speaking && !sint.pending), 3000);
    sint.resume(); sint.speak(u);
  };
  // Safari can lose a phrase spoken right after cancel(), so cancel only when needed and then wait.
  // With nothing playing, speak at once: iPhones only allow the first sound directly inside a tap.
  if (sint.speaking || sint.pending) { sint.cancel(); setTimeout(() => prova(scelta(), 2), 250); }
  else prova(scelta(), 2);
  return voci.length > 0;
}
export const zitto = () => { turno++; sint?.cancel(); };
