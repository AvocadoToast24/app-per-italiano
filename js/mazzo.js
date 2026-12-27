// The deck: which cards are due, which words come next, and what FSRS decides after each answer.
import { fsrs, createEmptyCard, Rating, State } from "./vendor/ts-fsrs.js";
import { dati, giorno, segna, salva } from "./archivio.js";
export { Rating, State };

// 90% = FSRS schedules each card for the day you'd have a 9-in-10 chance of remembering it
const motore = fsrs({ request_retention: 0.9, enable_fuzz: true });
export let parole = [], espressioni = [], perId = new Map();

export async function caricaParole() {
  const leggi = async f => { const r = await fetch(f); if (!r.ok) throw new Error(f); return r.json(); };
  [parole, espressioni] = await Promise.all([leggi("dati/parole.json"), leggi("dati/espressioni.json")]);
  perId = new Map([...parole, ...espressioni].map(p => [p.id, p]));
}
export const mostra = v => v.p ?? v.id;                     // chunks have a separate display text
export const vista = id => dati.carte[id] || dati.note[id];

const ANTICIPO = 20 * 60e3;                                 // cards still being learned may come up to 20 min early
export function daRipassare(ora = new Date()) {
  return Object.entries(dati.carte)
    .filter(([id, c]) => perId.has(id) && new Date(c.due) <= ora)
    .sort((a, b) => new Date(a[1].due) - new Date(b[1].due)).map(([id]) => id);
}
export function traPoco(ora = new Date()) {
  const lim = new Date(+ora + ANTICIPO);
  return Object.entries(dati.carte)
    .filter(([id, c]) => perId.has(id) && (c.state === State.Learning || c.state === State.Relearning) && new Date(c.due) <= lim)
    .sort((a, b) => new Date(a[1].due) - new Date(b[1].due)).map(([id]) => id);
}
export const nuoveRimaste = () => Math.max(0, dati.imp.nuove - (dati.giorni[giorno()]?.n || 0));

// Next new items: words missed in the test first, then by frequency from your level up. Every 4th item is a chunk.
export function prossimeNuove(quante) {
  const w = [
    ...dati.prima.map(id => perId.get(id)).filter(v => v && !vista(v.id)),
    ...parole.filter(v => v.r >= (dati.livello?.da ?? 1) && !vista(v.id) && !dati.prima.includes(v.id)),
  ];
  const e = espressioni.filter(v => !vista(v.id));
  const fatte = Object.keys(dati.carte).length, out = [];
  while (out.length < quante && (w.length || e.length)) {
    const chunk = e.length && ((fatte + out.length) % 4 === 3 || !w.length);
    out.push((chunk ? e : w).shift().id);
  }
  return out;
}
export function impara(id) { dati.carte[id] = createEmptyCard(new Date()); segna("n"); salva(); }
export function giaNota(id) { dati.note[id] = 1; delete dati.carte[id]; salva(); }
export function aggiungi(id) { delete dati.note[id]; if (!dati.carte[id]) dati.carte[id] = createEmptyCard(new Date()); salva(); }

const carta = id => ({ ...dati.carte[id], due: new Date(dati.carte[id].due), last_review: dati.carte[id].last_review ? new Date(dati.carte[id].last_review) : undefined });
export function anteprima(id) {
  const ora = new Date(), r = motore.repeat(carta(id), ora);
  return Object.fromEntries([1, 2, 3, 4].map(v => [v, fraQuanto(r[v].card.due - ora)]));
}
export function rispondi(id, voto) {
  dati.carte[id] = motore.next(carta(id), new Date(), voto).card;
  segna("r"); salva();
  return dati.carte[id];
}
export function fraQuanto(ms) {
  const m = Math.max(1, Math.round(ms / 60e3)), n = (x, uno, tanti) => `${x} ${x === 1 ? uno : tanti}`;
  if (m < 60) return n(m, "minuto", "minuti");
  if (m < 60 * 22) return n(Math.round(m / 60), "ora", "ore");
  const g = Math.max(1, Math.round(m / 1440));
  if (g < 30) return n(g, "giorno", "giorni");
  if (g < 365) return n(Math.round(g / 30.4), "mese", "mesi");
  return n(Math.round(g / 365), "anno", "anni");
}
// "solid" = FSRS expects you to remember it for at least three weeks
export const solida = c => c.state === State.Review && c.stability >= 21;
// a different sentence at each review, so you learn the word and not one sentence
export const fraseDi = (v, id) => v.s[(dati.carte[id]?.reps || 0) % v.s.length][1];
