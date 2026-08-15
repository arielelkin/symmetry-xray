import { isAsymmetricType } from "./catalog.js";

export const OPERATIONS = {
  hf: ([u, v]) => [u, .5 - v],
  vf: ([u, v]) => [.5 - u, v],
  hg: ([u, v]) => [u + 1, .5 - v],
  vg: ([u, v]) => [.5 - u, v + 1]
};

export const TYPE_GENERATORS = {
  1: [], 2: ["vf"], 3: ["vg"], 4: ["hf", "vf"],
  5: ["hf", "vg"], 6: ["hg", "vg"]
};

export const CMM_GENERATORS = [
  ([u, v]) => [-u, v],
  ([u, v]) => [u, -v],
  ([u, v]) => [1 - u, 1 - v]
];

const SWAPPED_GENERATOR = { hf: "vf", vf: "hf", hg: "vg", vg: "hg" };

const SOURCE_EXTENTS = {
  1: [.25, .5], 2: [.125, .5], 3: [.125, .5],
  4: [.125, .375], 5: [.125, .375], 6: [.125, .25]
};

const orbitU = new Float64Array(128);
const orbitV = new Float64Array(128);

export function generatorsForType(type, swapped = false) {
  const generators = TYPE_GENERATORS[type];
  return swapped && isAsymmetricType(type)
    ? generators.map(name => SWAPPED_GENERATOR[name])
    : generators;
}

export function bandsForType(type, swapped = false) {
  return swapped && isAsymmetricType(type)
    ? { horizontal: type.vertical, vertical: type.horizontal }
    : { horizontal: type.horizontal, vertical: type.vertical };
}

function bandExplanation(orientation, behaviour) {
  if (orientation === "horizontal") {
    if (behaviour === "fold") {
      return "Reflect the horizontal band across its centreline. Its top and bottom details coincide without moving sideways.";
    }
    if (behaviour === "glide") {
      return "Reflect the horizontal band, then slide by half one repeat. Its top and bottom details now coincide.";
    }
    return "Reflecting the horizontal band does not align its details. Adding a half-repeat sideways slide still does not align them.";
  }
  if (behaviour === "fold") {
    return "Reflect the vertical band across its centreline. Its left and right details coincide without moving vertically.";
  }
  if (behaviour === "glide") {
    return "Reflect the vertical band, then slide by half one repeat. Its left and right details now coincide.";
  }
  return "Reflecting the vertical band does not align its details. Adding a half-repeat vertical slide still does not align them.";
}

export function explanationsForType(type, swapped = false) {
  const bands = bandsForType(type, swapped);
  const explanations = [
    bandExplanation("horizontal", bands.horizontal[0]),
    bandExplanation("vertical", bands.vertical[0])
  ];
  const hasLocalMatch = bands.horizontal[0] !== "none" || bands.vertical[0] !== "none";
  explanations.push(hasLocalMatch
    ? "Each added match works inside every parallel copy of its outlined band. It may fail immediately outside that band."
    : "Both band families keep only the matches already forced by the complete wallpaper.");
  if (isAsymmetricType(type)) {
    explanations.push("Swap the orientation to exchange the horizontal and vertical roles.");
  }
  return explanations;
}

function wrap(value) {
  const wrapped = ((value % 2) + 2) % 2;
  return Math.abs(wrapped - 2) < 1e-9 ? 0 : wrapped;
}

function normalizedValue(value) {
  return Math.round(wrap(value) * 1e9) / 1e9;
}

function operationApplies(name, u, v) {
  return name.startsWith("h") ? v <= .5 + 1e-9 : u <= .5 + 1e-9;
}

// Image mode identifies related pixels. Added operations apply only inside
// their bands, preserving the distinction between local and global symmetry.
export function sourcePoint(type, u, v, swapped = false) {
  let count = 1;
  orbitU[0] = normalizedValue(u);
  orbitV[0] = normalizedValue(v);

  function add(candidateU, candidateV) {
    candidateU = normalizedValue(candidateU);
    candidateV = normalizedValue(candidateV);
    for (let index = 0; index < count; index++) {
      if (orbitU[index] === candidateU && orbitV[index] === candidateV) return;
    }
    if (count >= orbitU.length) {
      throw new Error("Symmetry orbit exceeded its fixed workspace");
    }
    orbitU[count] = candidateU;
    orbitV[count] = candidateV;
    count++;
  }

  const localGenerators = generatorsForType(type, swapped);
  for (let index = 0; index < count; index++) {
    const pointU = orbitU[index];
    const pointV = orbitV[index];
    add(-pointU, pointV);
    add(pointU, -pointV);
    add(1 - pointU, 1 - pointV);
    for (const name of localGenerators) {
      if (!operationApplies(name, pointU, pointV)) continue;
      if (name === "hf") add(pointU, .5 - pointV);
      if (name === "vf") add(.5 - pointU, pointV);
      if (name === "hg") add(pointU + 1, .5 - pointV);
      if (name === "vg") add(.5 - pointU, pointV + 1);
    }
  }

  let minimum = 0;
  for (let index = 1; index < count; index++) {
    const comesFirst = orbitU[index] < orbitU[minimum]
      || (orbitU[index] === orbitU[minimum] && orbitV[index] < orbitV[minimum]);
    if (comesFirst) minimum = index;
  }
  const originalExtent = SOURCE_EXTENTS[type];
  const extent = swapped && isAsymmetricType(type)
    ? [originalExtent[1], originalExtent[0]]
    : originalExtent;
  return [
    Math.min(1, orbitU[minimum] / 2 / extent[0]),
    Math.min(1, orbitV[minimum] / 2 / extent[1])
  ];
}
