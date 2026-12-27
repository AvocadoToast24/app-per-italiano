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
export function parla(testo, { velocita = dati.imp.velocita } = {}) {
  if (!sint) return false;
  sint.cancel();
  const u = new SpeechSynthesisUtterance(testo.replace(/[{}]/g, ""));
  u.lang = "it-IT"; u.rate = velocita;
  const v = voci.find(v => v.voiceURI === dati.imp.voce) || vociItaliane()[0];
  if (v) u.voice = v;
  sint.speak(u);
  return !!v;
}
export const zitto = () => sint?.cancel();
