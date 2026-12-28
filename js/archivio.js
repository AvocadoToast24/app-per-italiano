// All progress lives here, in one localStorage entry. Nothing ever leaves the browser.
const CHIAVE = "italiano.v1";
const VUOTO = () => ({
  v: 1,
  imp: { nuove: 10, voce: "", velocita: 0.9 },
  livello: null,          // { da: first rank to teach, liv: 1-8, data }
  carte: {},              // word id -> FSRS card
  note: {},               // word id -> 1, words you already know (never shown)
  prima: [],              // word ids to teach before the others
  giorni: {},             // "2026-12-27" -> { n: new words, r: reviews }
  lezioni: {},            // lesson id -> { giuste, tot, data } of the last time
  aperta: null,           // lesson left in the middle: { id, coda: step numbers, errori: step numbers }
});
export let dati = VUOTO();
export let salvataggioRotto = false;

export function carica() {
  try {
    const t = localStorage.getItem(CHIAVE);
    if (t) dati = unisci(JSON.parse(t));
  } catch { salvataggioRotto = true; }
  // ask the browser not to clear our data when space is low
  navigator.storage?.persist?.().catch(() => {});
}
export function salva() {
  try { localStorage.setItem(CHIAVE, JSON.stringify(dati)); salvataggioRotto = false; }
  catch { salvataggioRotto = true; }
  return !salvataggioRotto;
}
const oggetto = x => x && typeof x === "object" && !Array.isArray(x);
function unisci(x) {
  const b = VUOTO();
  if (!oggetto(x) || x.v !== 1 || !oggetto(x.carte)) throw new Error("formato");
  for (const c of Object.values(x.carte))
    if (!oggetto(c) || isNaN(new Date(c.due)) || typeof c.state !== "number") throw new Error("carta");
  const num = (v, min, max, d) => (typeof v === "number" && v >= min && v <= max ? v : d);
  return {
    ...b,
    imp: { nuove: num(x.imp?.nuove, 0, 50, 10), velocita: num(x.imp?.velocita, 0.5, 1.2, 0.9), voce: String(x.imp?.voce ?? "") },
    livello: oggetto(x.livello) ? { da: num(x.livello.da, 1, 2001, 1), liv: num(x.livello.liv, 1, 8, 1), data: String(x.livello.data) } : null,
    carte: x.carte,
    note: oggetto(x.note) ? x.note : {},
    prima: Array.isArray(x.prima) ? x.prima.filter(i => typeof i === "string") : [],
    giorni: oggetto(x.giorni) ? x.giorni : {},
    lezioni: oggetto(x.lezioni) ? Object.fromEntries(Object.entries(x.lezioni).filter(([, l]) => oggetto(l)).map(([k, l]) => [k, { giuste: num(l.giuste, 0, 999, 0), tot: num(l.tot, 0, 999, 0), data: String(l.data) }])) : {},
    aperta: oggetto(x.aperta) && [x.aperta.coda, x.aperta.errori].every(a => Array.isArray(a) && a.every(Number.isInteger)) ? { id: String(x.aperta.id), coda: x.aperta.coda, errori: x.aperta.errori } : null,
  };
}
export const esporta = () => JSON.stringify(dati);
export function importa(testo) { dati = unisci(JSON.parse(testo)); return salva(); }
export function azzera() { dati = VUOTO(); return salva(); }

// local date, not UTC: a review at 23:30 belongs to today
export function giorno(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function segna(campo) {
  const g = (dati.giorni[giorno()] ??= { n: 0, r: 0 });
  g[campo] = (g[campo] || 0) + 1;
}
