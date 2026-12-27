// Placement test. 8 levels of 250 words by frequency; five questions per level, moving up or down.
// It asks mostly words that do NOT look like Spanish (q:1), because cognates would inflate the result.
import { parole } from "./mazzo.js";
export const LIVELLI = 8, PER_LIVELLO = 250, DOMANDE = 5;
const mescola = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const livelloDi = r => Math.min(LIVELLI, Math.ceil(r / PER_LIVELLO));

export function nuovoTest() {
  const esiti = {}, chieste = new Set(), sbagliate = [];
  let liv = 3, giri = 0, blocco = crea(liv);
  function crea(l) {
    const banda = parole.filter(p => livelloDi(p.r) === l && !chieste.has(p.id));
    const buone = mescola(banda.filter(p => p.q)), altre = mescola(banda.filter(p => !p.q && p.t !== "a"));
    return [...buone, ...altre].slice(0, DOMANDE);
  }
  let i = 0, giuste = 0;
  return {
    get livello() { return liv; },
    get numero() { return giri * DOMANDE + i + 1; },
    domanda() {
      const p = blocco[i]; chieste.add(p.id);
      const vicine = mescola(parole.filter(x => x.id !== p.id && x.t === p.t && x.e !== p.e && Math.abs(x.r - p.r) < 400));
      const usate = new Set([p.e]), scelte = [p];
      for (const x of vicine) if (scelte.length < 4 && !usate.has(x.e)) { usate.add(x.e); scelte.push(x); }
      return { parola: p, scelte: mescola(scelte) };
    },
    // returns null while the test goes on, or the result
    rispondi(ok) {
      const p = blocco[i++]; ok ? giuste++ : sbagliate.push(p.id);
      if (i < DOMANDE) return null;
      esiti[liv] = giuste >= 4; giri++;
      const su = esiti[liv] ? liv + 1 : liv - 1;
      if (su < 1 || su > LIVELLI || su in esiti) {
        const superati = Object.keys(esiti).filter(l => esiti[l]).map(Number);
        const max = superati.length ? Math.max(...superati) : 0;
        return { liv: Math.min(LIVELLI, max + 1), da: max * PER_LIVELLO + 1, sbagliate: sbagliate.filter(id => parole.find(p => p.id === id).r <= max * PER_LIVELLO) };
      }
      liv = su; i = 0; giuste = 0; blocco = crea(liv);
      return null;
    },
  };
}
