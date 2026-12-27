// The street on the home screen. One garment hangs on the line for each day you practised this week.
import { dati, giorno } from "./archivio.js";
const CAPI = [ // shirt, sock pair, trousers, dress, towel, shirt, jumper: 40px wide, hung from y=0
  '<path d="M-20 4-8 0H8L20 4 16 18 10 16V46H-10V16L-16 18z"/>',
  '<path d="M-14 0H-3V24L-14 36H-22V28L-14 22zM6 0H17V24L6 36H-2V28L6 22z"/>',
  '<path d="M-14 0H14L17 50H4L0 18-4 50H-17z"/>',
  '<path d="M-8 0-5 6H5L8 0 12 4 8 18 19 50H-19L-8 18-12 4z"/>',
  '<path d="M-18 0H18V42H-18z"/><path d="M-18 30H18V35H-18z" style="fill:var(--bg);opacity:.55"/>',
  '<path d="M-20 4-8 0H8L20 4 16 18 10 16V46H-10V16L-16 18z"/>',
  '<path d="M-9 0H9L22 34 15 38 10 24V44H-10V24L-15 38-22 34z"/>'];
const TINTE = ["--rosso", "--ocra", "--blu", "--rosa", "--rosso", "--persiana", "--ocra"];
const LETTERE = "LMMGVSD";
const finestra = (x, y, luce) => `<g transform="translate(${x} ${y})"><path d="M-15-2H15V52H-15z" style="fill:var(${luce ? "--lume" : "--persiana"})"/>
  <path d="M-29 0H-15V50H-29zM15 0H29V50H15z" style="fill:var(--persiana)"/><path d="M-29 12H-15M-29 24H-15M-29 36H-15M15 12H29M15 24H29M15 36H29" style="stroke:var(--bg);stroke-width:1.5;opacity:.35"/><path d="M-32 52H32V57H-32z" style="fill:var(--bg);opacity:.75"/></g>`;
const casa = (x, w, y, tinta) => `<path d="M${x} 400V${y}L${x + w / 2} ${y - 26}L${x + w} ${y}V400z" style="fill:var(${tinta});opacity:.55"/>` +
  `<path d="M${x - 6} ${y + 3}L${x + w / 2} ${y - 30}L${x + w + 6} ${y + 3}" style="fill:none;stroke:var(--rosso);stroke-width:7;opacity:.6"/>` +
  [0, 1, 2].flatMap(r => [.28, .72].map(k => `<path d="M${x + w * k - 7} ${y + 24 + r * 46}h14v22h-14z" style="fill:var(--lume);opacity:.6"/>`)).join("");
export function scena() {
  const oggi = new Date(), dow = (oggi.getDay() + 6) % 7;
  const giorni = [...LETTERE].map((l, i) => {
    const d = new Date(oggi); d.setDate(d.getDate() - dow + i);
    const g = dati.giorni[giorno(d)];
    return { l, i, fatto: !!(g && (g.r || g.n)), x: 122 + i * 46, y: 183 + 22 * Math.sin((i + .5) / 7 * Math.PI) };
  });
  const n = giorni.filter(g => g.fatto).length;
  // everything runs far past the viewBox, so wide and tall screens never show an edge
  return `<svg class="scena" viewBox="0 0 520 340" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Una strada italiana con i panni stesi: ${n} ${n === 1 ? "giorno" : "giorni"} di studio questa settimana">
    <circle cx="352" cy="62" r="27" style="fill:var(--sole)"/>
    ${casa(108, 96, 134, "--rosa")}${casa(318, 94, 146, "--ocra")}${casa(206, 110, 104, "--bg")}
    <path d="M-1500-900H98V400H-1500z" style="fill:var(--ocra)"/><path d="M422-900H2100V400H422z" style="fill:var(--rosa)"/>
    <path d="M86-900H98V400H86z" style="fill:#000;opacity:.13"/><path d="M422-900H433V400H422z" style="fill:#fff;opacity:.2"/>
    ${[0, 1, 2, 3, 4, 5, 6].map(k => [-1, 0, 1].map(r => finestra(42 - k * 108, 44 + r * 132, (k + r) % 3 === 0) + finestra(479 + k * 108, 66 + r * 132, (k + r) % 3 === 1)).join("")).join("")}
    <path d="M98 172Q260 236 422 172" style="fill:none;stroke:var(--filo);stroke-width:2.5"/>
    <path d="M98 276H422V312H98z" style="fill:var(--bg)"/>
    ${giorni.map(g => `<path d="M${g.x - 2} ${g.y - 5}h4v12h-4z" style="fill:var(--filo)"/>` +
      (g.fatto ? `<g transform="translate(${g.x} ${g.y}) scale(1.08)"><g class="vento" style="animation-delay:-${g.i * .7}s;fill:var(${TINTE[g.i]})">${CAPI[g.i]}</g></g>` : "") +
      `<text x="${g.x}" y="301" class="${g.i === dow ? "oggi" : ""}">${g.l}</text>`).join("")}
    <path d="M-1500 326H2100V400H-1500z" style="fill:var(--bg)"/></svg>`;
}
