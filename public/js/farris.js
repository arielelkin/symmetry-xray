import { isAsymmetricType } from "./catalog.js";

// These symmetry-derived recipes follow the paper's claimed transformations.
// Direct checks resolve apparent inconsistencies in its printed examples.
export const FARRIS_RECIPES = {
  2: { s: { n: 1, m: null }, c: { n: 0, m: null } },
  3: { s: { n: 0, m: null }, c: { n: 0, m: null } },
  4: { s: { n: 1, m: 1 }, c: { n: 0, m: 0 } },
  5: { s: { n: 0, m: 1 }, c: { n: 0, m: 0 } },
  6: { s: { n: 0, m: 0 }, c: { n: 0, m: 0 } }
};

export const FIELD_STUDIES = {
  standard: {
    label: "Six-type field",
    description: "Use the selected subtype’s allowed wave rhythms. Reveal the construction by combining its folded waves one at a time."
  },
  reversal: {
    label: "Colour reversal",
    description: "A Type 3 field where the direct band mirror exchanges a fixed paired palette instead of preserving each colour. This preset does not use the uploaded image."
  },
  "nested-half": {
    label: "Half-width mirrors",
    description: "A Type 3 field with extra mirrors inside bands half the usual width. The smaller mirrors are local, not new wallpaper mirrors."
  },
  "nested-quarter": {
    label: "Quarter-width extension",
    description: "A derived Type 3 extension with mirrors inside quarter-width bands. It applies Farris’s finer-frequency idea at a new scale instead of retaining the half-width mirrors."
  }
};

export const COLOUR_REVERSAL_PALETTE = [
  [24, 82, 99],
  [205, 220, 216],
  [250, 246, 235]
];

const STUDY_TERMS = {
  reversal: [
    { kind: "ss", n: 4, m: 2, amount: 1 },
    { kind: "ss", n: 12, m: 4, amount: .36 },
    { kind: "ss", n: 8, m: 6, amount: -.22 },
    { kind: "ss", n: 20, m: 2, amount: .15 }
  ],
  "nested-half": [
    { kind: "ss", n: 4, m: 2, amount: 1 },
    { kind: "ss", n: 12, m: 4, amount: .3 },
    { kind: "ss", n: 20, m: 6, amount: -.18 },
    { kind: "cc", n: 8, m: 2, amount: .55 },
    { kind: "cc", n: 16, m: 4, amount: -.24 },
    { kind: "cc", n: 24, m: 6, amount: .15 }
  ],
  "nested-quarter": [
    { kind: "ss", n: 8, m: 2, amount: 1 },
    { kind: "ss", n: 24, m: 4, amount: .3 },
    { kind: "ss", n: 40, m: 6, amount: -.18 },
    { kind: "cc", n: 16, m: 2, amount: .55 },
    { kind: "cc", n: 32, m: 4, amount: -.24 },
    { kind: "cc", n: 48, m: 6, amount: .15 }
  ]
};

function randomGenerator(seed) {
  return function random() {
    let value = seed += 0x6D2B79F5;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

function frequencyChoices(parity) {
  if (parity === 0) return [4, 8, 12];
  if (parity === 1) return [2, 6, 10];
  return [2, 4, 6, 8, 10, 12];
}

export function makeFarrisTerms(type, swapped = false, study = "standard") {
  if (study !== "standard") {
    if (!STUDY_TERMS[study]) throw new Error(`Unknown Farris study: ${study}`);
    return STUDY_TERMS[study].map(term => {
      const copy = { ...term };
      if (swapped) [copy.n, copy.m] = [copy.m, copy.n];
      return copy;
    });
  }
  if (type === 1) {
    return [
      { kind: "sc", n: 1, m: 0, amount: 1 },
      { kind: "cc", n: 1, m: 1, amount: .5 },
      { kind: "sc", n: 3, m: 4, amount: .125 },
      { kind: "cc", n: 2, m: 0, amount: .5 },
      { kind: "sc", n: 2, m: 3, amount: -.167 }
    ];
  }
  const random = randomGenerator(type * 1009);
  const recipe = FARRIS_RECIPES[type];
  const terms = [];
  for (const kind of ["ss", "cc"]) {
    const rule = recipe[kind[0]];
    for (let index = 0; index < 5; index++) {
      const choicesN = frequencyChoices(rule.n);
      const choicesM = frequencyChoices(rule.m);
      let n = choicesN[Math.floor(random() * choicesN.length)];
      let m = choicesM[Math.floor(random() * choicesM.length)];
      if (swapped && isAsymmetricType(type)) [n, m] = [m, n];
      const amount = (random() * 2 - 1) * 1.7 / Math.sqrt(n + m);
      terms.push({ kind, n, m, amount });
    }
  }
  return terms;
}

export function studySpans(study) {
  if (study === "reversal") return [.5];
  if (study === "nested-half") return [.25, .75];
  if (study === "nested-quarter") return [.125, .375, .625, .875];
  return [];
}

export function studyTransform(study, point, swapped = false, span = studySpans(study)[0]) {
  const [u, v] = point;
  if (!span) return [u, v];
  return swapped ? [u, span - v] : [span - u, v];
}

export function termFollowsStudy(term, study, swapped = false) {
  let { n, m } = term;
  let kind = term.kind;
  if (swapped) {
    [n, m] = [m, n];
    kind = `${kind[1]}${kind[0]}`;
  }
  const normalized = { ...term, kind, n, m };
  if (!termFollowsFarrisRecipe(3, normalized)) return false;
  if (study === "reversal") return kind === "ss";
  if (study === "nested-half") {
    return kind === "ss" ? (n / 4) % 2 === 1 : kind === "cc" && (n / 4) % 2 === 0;
  }
  if (study === "nested-quarter") {
    return kind === "ss" ? (n / 8) % 2 === 1 : kind === "cc" && (n / 8) % 2 === 0;
  }
  return study === "standard";
}

export function termFollowsFarrisRecipe(type, term, swapped = false) {
  let { n, m } = term;
  if (swapped && isAsymmetricType(type)) [n, m] = [m, n];
  if (!Number.isInteger(n) || !Number.isInteger(m) || n < 0 || m < 0) return false;
  if (type === 1) {
    if (!["ss", "sc", "cs", "cc"].includes(term.kind)) return false;
    const matchingWaveFamilies = term.kind[0] === term.kind[1];
    const matchingFrequencyParity = n % 2 === m % 2;
    return matchingWaveFamilies === matchingFrequencyParity;
  }
  if (n % 2 || m % 2 || !["ss", "cc"].includes(term.kind)) return false;
  const rule = FARRIS_RECIPES[type][term.kind[0]];
  const correctFirstRhythm = rule.n === null || (n / 2) % 2 === rule.n;
  const correctSecondRhythm = rule.m === null || (m / 2) % 2 === rule.m;
  return correctFirstRhythm && correctSecondRhythm;
}

function foldedAngle(value) {
  let angle = value * Math.PI;
  angle = ((angle + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  return Math.abs(angle);
}

export function sampleFarrisField(terms, u, v) {
  const x = foldedAngle(u);
  const y = foldedAngle(v);
  let total = 0;
  for (const term of terms) {
    total += term.amount * sampleFarrisBasis(term, x, y, true);
  }
  return total;
}

export function sampleFarrisBasis(term, u, v, anglesAreFolded = false) {
  const x = anglesAreFolded ? u : foldedAngle(u);
  const y = anglesAreFolded ? v : foldedAngle(v);
  const waveX = term.kind[0] === "s" ? Math.sin(term.n * x) : Math.cos(term.n * x);
  const waveY = term.kind[1] === "s" ? Math.sin(term.m * y) : Math.cos(term.m * y);
  return waveX * waveY;
}

export function modulatedFarrisAmount(term, colour, index) {
  const primary = colour[index % 3] / 255;
  const secondary = colour[(index + 1) % 3] / 255;
  const detail = (primary - secondary) * .42 / Math.sqrt(term.n + term.m + 1);
  return term.amount * (.2 + 1.8 * primary) + detail;
}
