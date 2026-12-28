// Every lesson picture is drawn here from a short code: "ragazza beve latte", "gatto dorme no", "mela".
// Same people, same room every time: when only one thing changes, that thing is the meaning.
const p = (d, f, x = "") => `<path d="${d}" fill="${f}" ${x}/>`;
const c = (x, y, r, f, z = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${z}/>`;
const e = (x, y, a, b, f, z = "") => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${z}/>`;
const l = (d, s, w = 3) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const g = (x, y, s, dentro, r = 0) => `<g transform="translate(${x} ${y}) scale(${s}) rotate(${r})">${dentro}</g>`;
const PELLE = "#f2c49d", OMBRA = "#dfa57b", SCURO = "#2b2030", CREMA = "#fdf1d3";
const GENTE = { ragazzo: { capelli: "#3b2a23", maglia: "#1c6fb8", ombra: "#155690" }, ragazza: { capelli: "#a9481f", maglia: "#efb040", ombra: "#cf8f22" } };

/* ---------- things: drawn around 0,0 ---------- */
const COSE = {
  mela: morso => p("M0-9C-6-15-18-13-18 0C-18 13-8 18 0 15C8 18 18 13 18 0C18-13 6-15 0-9z", "#d0312d") + p("M18 0C18 13 8 18 0 15C10 10 12-2 9-13C14-12 18-8 18 0z", "#a82222") + e(-9, -4, 3, 5, "#f08a80") +
    l("M0-9Q0-15 3-19", "#5b3a1e") + p("M3-15Q9-24 17-19Q13-11 3-15z", "#4d9a45") + (morso ? c(-17, 0, 9, CREMA) + c(-15, 9, 5, CREMA) : ""),
  pane: morso => p("M-32 10C-37-7-24-17 0-17S37-7 32 10Q31 15 24 15H-24Q-31 15-32 10z", "#d9954b") + p("M32 10Q31 15 24 15H-24Q-31 15-32 10Q0 14 33 3z", "#b8742f") +
    l("M-16-12Q-12-5-15 2M0-15Q4-7 1 2M16-13Q20-5 17 2", "#fbe3b0", 4) + (morso ? c(-31, -2, 10, CREMA) + c(-27, 9, 6, CREMA) : ""),
  acqua: () => bicchiere("acqua"), latte: () => bicchiere("latte"),
  brocca: () => p("M-15-26H11L15-20V22Q15 26 10 26H-12Q-17 26-17 22V-18z", "#d6effa") + p("M-17-8H15V22Q15 26 10 26H-12Q-17 26-17 22z", "#3fa4dd") + l("M15-14H22Q26-14 26-9V5Q26 11 15 11", "#9fd2ec", 4),
  bottiglia: () => p("M-6-34H6V-24Q14-18 14-8V22Q14 26 10 26H-10Q-14 26-14 22V-8Q-14-18-6-24z", "#fff", 'stroke="#c3cede" stroke-width="1.5"') + p("M-7-38H7V-31H-7z", "#1c6fb8") + p("M-14 2Q-6-4-4 6T-14 14zM14-6Q5-6 6 2T14 8z", SCURO),
};
function bicchiere(cosa) { // rim centre at 0,0
  return p("M-13 0H13L10 36H-10z", "#e6f5fc", 'stroke="#9dbdd0" stroke-width="1.5"') + p("M-12.3 8H12.3L10 36H-10z", cosa === "latte" ? "#fff" : "#3fa4dd", cosa === "latte" ? 'stroke="#b9c6d6" stroke-width="1.5"' : "");
}
const suTavola = { mela: () => COSE.mela(), pane: () => COSE.pane(), acqua: () => g(0, -8, 1, COSE.brocca()), latte: () => g(0, -8, 1, COSE.bottiglia()) };
const tavola = p("M-40 128H240V170H-40z", "#a9683c") + p("M-40 128H240V136H-40z", "#cf9663");
const zzz = (x, y, f) => `<g class="zeta" fill="${f}" font-family="Titillium,sans-serif" font-weight="700"><text x="${x}" y="${y}" font-size="17">z</text><text x="${x + 13}" y="${y - 13}" font-size="23">z</text><text x="${x + 29}" y="${y - 30}" font-size="30">Z</text></g>`;

/* ---------- people ---------- */
const OCCHI = {
  aperti: c(88, 62, 4, SCURO) + c(112, 62, 4, SCURO) + c(89.5, 60.5, 1.3, "#fff") + c(113.5, 60.5, 1.3, "#fff"),
  chiusi: l("M82 62Q88 68 94 62M106 62Q112 68 118 62", SCURO),
  grandi: c(88, 61, 9, "#fff") + c(112, 61, 9, "#fff") + c(88, 61, 4.5, SCURO) + c(112, 61, 4.5, SCURO) + l("M80 47Q87 43 94 46M106 46Q113 43 120 47", SCURO, 2.5),
  no: c(88, 63, 4, SCURO) + c(112, 63, 4, SCURO) + l("M81 53 94 57M119 53 106 57", SCURO),
};
const BOCCA = { sorriso: l("M91 77Q100 85 109 77", "#8c2f36"), aperta: e(100, 80, 8, 7, "#7a2430"), dritta: l("M94 80H106", "#8c2f36"), giu: l("M91 83Q100 75 109 83", "#8c2f36"), o: e(100, 81, 5, 6, "#7a2430") };
function testa(chi, occhi, bocca) {
  const k = GENTE[chi].capelli;
  return (chi === "ragazza" ? p("M64 62C58 14 142 14 136 62Q136 92 146 112Q130 122 118 108H82Q70 122 54 112Q64 92 64 62z", k) : "") +
    c(70, 66, 6, PELLE) + c(130, 66, 6, PELLE) + e(100, 62, 30, 32, PELLE) + e(80, 74, 6, 4, "#eb9a86") + e(120, 74, 6, 4, "#eb9a86") +
    p(chi === "ragazza" ? "M69 60C64 24 90 24 100 27C112 24 136 26 131 60C126 46 114 38 98 40C84 42 74 48 69 60z" : "M69 58C62 30 74 18 90 23C100 14 134 20 131 58C127 47 119 43 108 44C94 47 79 42 69 58z", k) +
    l("M100 66Q103 71 99 72", OMBRA, 2.5) + OCCHI[occhi] + BOCCA[bocca];
}
function persona(chi, fa, cosa, no) {
  const v = GENTE[chi], busto = p("M90 86H110V104H90z", OMBRA) + p("M48 170Q46 112 84 102Q100 112 116 102Q154 112 152 170z", v.maglia) + p("M116 102Q154 112 152 170H128Q134 126 116 102z", v.ombra);
  const mano = c(0, 0, 9, PELLE);
  if (fa === "mangia" && !no) return busto + testa(chi, "aperti", "aperta") + l("M144 134Q158 108 139 92", v.ombra, 15) + `<g class="morde">${g(127, 84, cosa === "pane" ? .85 : 1, COSE[cosa](true))}${g(140, 91, 1, mano)}</g>`;
  if (fa === "beve") return busto + testa(chi, "chiusi", "dritta") + l("M144 136Q166 116 139 94", v.ombra, 15) + `<g class="beve">${g(104, 79, 1.05, bicchiere(cosa), -72)}</g>` + g(131, 88, 1, mano);
  if (no) return busto + `<g class="scuote">${testa(chi, "no", "giu")}</g>` + l("M52 44Q45 60 52 76M148 44Q155 60 148 76", "#8fa9c4", 3);
  if (fa === "stupito") return busto + testa(chi, "grandi", "o");
  return busto + testa(chi, "aperti", "sorriso");
}
function letto(chi, sveglio) {
  return p("M28 24H162V170H28z", "#7a4a2b") + p("M38 36Q95 26 150 36V104H38z", "#fff") + p("M38 90Q95 100 150 90V106H38z", "#dbe5f0") + g(-6, 4, 1, testa(chi, sveglio ? "grandi" : "chiusi", sveglio ? "dritta" : "sorriso")) +
    p("M16 170V108Q95 88 176 108V170z", GENTE[chi].maglia) + p("M16 108Q95 88 176 108V122Q95 102 16 122z", "#fff");
}

/* ---------- the cat ---------- */
const PELO = "#ee9a3f", RIGA = "#c96f1e";
function musetto(occhi, bocca) { // head centre at 0,0
  const o = occhi === "chiusi" ? l("M-15 0Q-10 5-5 0M5 0Q10 5 15 0", SCURO) : occhi === "grandi" ? c(-11, -2, 9.5, "#e9f7a8") + c(11, -2, 9.5, "#e9f7a8") + c(-11, -2, 5.5, SCURO) + c(11, -2, 5.5, SCURO)
    : c(-10, -1, 5, "#cfe07a") + c(10, -1, 5, "#cfe07a") + e(-10, -1, 2, 4.5, SCURO) + e(10, -1, 2, 4.5, SCURO);
  return p("M-26-8-24-36-6-24zM26-8 24-36 6-24z", PELO) + p("M-21-14-20-28-11-21zM21-14 20-28 11-21z", "#f6bfa6") + e(0, 0, 29, 25, PELO) + l("M0-24V-15M-9-23-7-16M9-23 7-16", RIGA, 3.5) + e(0, 11, 13, 9, CREMA) + o +
    p("M-4 6H4L0 10z", "#c2504a") + (bocca === "lingua" ? p("M-4 14H4V24Q0 29-4 24z", "#ec7f86") : bocca === "aperta" ? e(0, 16, 6, 5, "#7a2430") : l("M-6 13Q-3 17 0 12Q3 17 6 13", SCURO, 2)) +
    l("M-17 9-34 6M-17 13-33 15M17 9 34 6M17 13 33 15", "#8a5a2c", 1.5);
}
const cuscino = e(100, 146, 74, 13, "#a8301f") + e(100, 141, 74, 13, "#c94a35");
function gatto(fa, cosa, no) {
  if (fa === "dorme" && !no) return cuscino + p("M44 138C40 104 74 88 108 90C146 92 164 114 156 138z", PELO) + l("M106 91Q112 100 108 108M124 94Q131 103 127 112M140 102Q146 110 142 119", RIGA, 4) + g(76, 118, .92, musetto("chiusi")) + l("M154 132Q140 150 104 141", RIGA, 11);
  if (fa === "mangia" || fa === "beve") return l("M134 126Q170 118 158 84", RIGA, 10) + e(100, 116, 42, 38, PELO) + l("M80 84 84 94M100 78V90M120 84 116 94", RIGA, 4) +
    (fa === "mangia" ? g(100, 142, 1.15, COSE[cosa]()) + (`<g class="morde">${g(100, 100, 1, musetto("aperti", "aperta"))}</g>`) + c(94, 124, 8, CREMA) + c(106, 125, 7, CREMA) + e(66, 140, 10, 8, PELO) + e(134, 140, 10, 8, PELO)
      : e(100, 136, 40, 9, "#8a9bb0") + `<g class="morde">${g(100, 100, 1, musetto("chiusi", "lingua"))}</g>` + e(100, 137, 34, 6, cosa === "latte" ? "#fff" : "#3fa4dd") + p("M60 137Q100 154 140 137L130 156H70z", "#6d83a0"));
  return (fa === "dorme" ? cuscino : "") + l("M128 134Q168 130 152 92", RIGA, 10) + p("M66 144C62 104 82 90 100 90S138 104 134 144z", PELO) + p("M84 144C82 118 90 106 100 106S118 118 116 144z", CREMA) + g(100, 72, 1.05, musetto(fa === "dorme" ? "grandi" : "aperti")) + e(88, 143, 11, 6, PELO) + e(112, 143, 11, 6, PELO);
}

/* ---------- one picture ---------- */
const GIORNO = "#cfe9f8", NOTTE = "#1d3768";
const luna = p("M-60-60H260V220H-60z", NOTTE) + p("M150 12H190V54H150z", "#0e2147") + p("M176 20A13 13 0 1 0 183 40A11 11 0 1 1 176 20z", "#ffe08a");
const giorno = p("M-60-60H260V220H-60z", GIORNO);
const pavimento = p("M-60 126H260V220H-60z", "#e9c79a");
function solo(cod) {
  const [chi, fa, cosa] = cod.replace(/ no$/, "").split(" "), no = / no$/.test(cod);
  if (COSE[chi]) return giorno + pavimento + e(100, 122, 44, 7, "#c9a476") + (chi === "acqua" || chi === "latte" ? g(74, 88, 1.3, chi === "latte" ? COSE.bottiglia() : COSE.brocca()) + g(128, 70, 1.4, bicchiere(chi)) : g(100, 86, chi === "pane" ? 2 : 2.3, COSE[chi]()));
  if (chi === "gatto") return (fa === "dorme" ? luna : giorno) + (fa === "dorme" ? p("M-60 126H260V220H-60z", "#6b5a78") : pavimento) + gatto(fa, cosa, no) + (fa === "dorme" && !no ? zzz(112, 68, "#fff") : "");
  if (fa === "dorme") return p("M-60-60H260V220H-60z", NOTTE) + letto(chi, no) + (no ? "" : zzz(152, 62, "#fff"));
  return giorno + persona(chi, fa, cosa, no) + tavola + (cosa ? g(no ? 100 : 40, no ? 122 : 124, no ? 1.15 : .85, suTavola[cosa]()) : "");
}
export function figura(cod, taglio = "xMidYMid") {
  const due = cod.split("+");
  return `<svg class="fig" viewBox="0 0 200 160" preserveAspectRatio="${taglio} slice" aria-hidden="true">` +
    (due.length > 1 ? giorno + due.map((x, i) => g(i ? 74 : -18, 46, .72, x === "gatto" ? gatto() : persona(x))).join("") : solo(cod)) + "</svg>";
}

/* ---------- story stage: everybody in one kitchen ---------- */
// scene: { notte, letti, ragazzo:"mangia pane", ragazza:"beve latte", gatto:"dorme", tavola:["pane"] }
export function palco(s) {
  if (s.letti) return `<svg class="fig palco" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${p("M-60-60H400V300H-60z", NOTTE)}${p("M136 14H184V64H136z", "#0e2147")}${p("M166 24A15 15 0 1 0 174 47A13 13 0 1 1 166 24z", "#ffe08a")}${p("M-60 214H400V300H-60z", "#6b5a78")}` +
    ["ragazzo", "ragazza"].map((x, i) => g(i ? 160 : 6, 76, .77, letto(x) + zzz(152, 62, "#fff"))).join("") + "</svg>";
  const chi = (n, x) => { if (s[n] === undefined) return ""; const [fa, cosa] = s[n].split(" "); return g(x, 14, .86, persona(n, fa, cosa)); };
  const cose = (s.tavola || []).map(t => { const fine = t.endsWith("0"); t = t.replace("0", ""); // "pane0" = only crumbs left, "latte0" = tipped-over bottle
    return t === "pane" ? g(130, 116, .9, fine ? c(-14, 12, 2.5, "#b8742f") + c(-4, 14, 2, "#d9954b") + c(8, 12, 3, "#b8742f") + c(18, 14, 2, "#d9954b") : COSE.pane())
      : g(196, fine ? 124 : 108, .85, COSE.bottiglia(), fine ? -90 : 0) + (fine ? e(154, 131, 19, 3.5, "#fff") : ""); }).join("");
  const [fa, cosa] = (s.gatto || "").split(" "), sopra = fa === "mangia" || fa === "beve";
  return `<svg class="fig palco" viewBox="0 0 320 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${p("M-60-60H400V300H-60z", s.notte ? NOTTE : GIORNO)}` +
    p("M136 12H184V62H136z", s.notte ? "#0e2147" : "#fff") + (s.notte ? p("M166 22A15 15 0 1 0 174 45A13 13 0 1 1 166 22z", "#ffe08a") : c(160, 37, 14, "#ffd34d")) + l("M136 12H184V62H136z", s.notte ? "#5a4a68" : "#a9683c", 4) +
    p("M-60 160H400V300H-60z", s.notte ? "#4c4468" : "#e9c79a") + chi("ragazzo", -8) + chi("ragazza", 156) +
    p("M14 128H306V141H14z", s.notte ? "#8a5a44" : "#cf9663") + p("M30 141H44V214H30zM276 141H290V214H276z", s.notte ? "#5f3b30" : "#a9683c") +
    (sopra ? "" : cose) + (sopra ? g(82, -4, .86, gatto(fa, cosa)) + g(270, 110, .8, COSE.bottiglia()) : s.gatto !== undefined ? g(82, 104, .78, gatto(fa, cosa, s.gatto.endsWith(" no"))) + (s.gatto === "dorme" ? zzz(192, 196, "#1d3768") : "") : "") + "</svg>";
}
