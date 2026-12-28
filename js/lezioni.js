// Lessons: dati/lezioni.json. The rule that makes them understandable lives here, not in good intentions:
// a "look" step may hold ONE new word; every other step only words you already met. Steps that break it are dropped.
const PICCOLE = new Set(["il", "lo", "la", "l", "i", "gli", "le"]); // articles arrive attached to their noun
export const parole = t => t.toLowerCase().match(/\p{L}+/gu) || [];
const testiDi = p => p.g ? p.g.map(x => x[0]) : p.storia ? p.storia.map(x => x[0]) : p.c ? [p.c.join(" "), ...(p.piu || [])] : [p.s ?? p.p ?? p.q];
export function controlla(lez, note = new Set()) {
  const guai = [];
  lez.passi = lez.passi.filter(p => {
    const nuove = new Set(testiDi(p).flatMap(parole).filter(w => !note.has(w) && !PICCOLE.has(w)));
    if (nuove.size > (p.g ? 1 : 0)) { guai.push(`${lez.id}: ${testiDi(p).join(" / ")} -> ${[...nuove].join(", ")}`); return false; }
    nuove.forEach(w => note.add(w));
    return true;
  });
  return guai;
}
export let lezioni = [];
export async function caricaLezioni() {
  const r = await fetch("dati/lezioni.json"); if (!r.ok) throw new Error("lezioni");
  const l = await r.json(), note = new Set();
  for (const x of l) for (const g of controlla(x, note)) console.warn("lesson step dropped:", g);
  return (lezioni = l);
}
// what can go wrong is what you hear first time: only these steps count for the score
export const conta = p => !!(p.s || p.q || p.c);
export const nuoveDi = lez => lez.passi.flatMap(p => p.g ? p.g.filter(x => x[0].includes("{")) : []);
