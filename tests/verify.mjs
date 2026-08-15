import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { SAMPLE_IMAGES, TYPES } from "../public/js/catalog.js";
import {
  bandsForType,
  CMM_GENERATORS,
  explanationsForType,
  generatorsForType,
  OPERATIONS,
  sourcePoint,
  TYPE_GENERATORS
} from "../public/js/symmetry.js";
import {
  makeFarrisTerms,
  modulatedFarrisAmount,
  sampleFarrisBasis,
  sampleFarrisField,
  termFollowsFarrisRecipe
} from "../public/js/farris.js";
import {
  colourAt,
  cropSettings,
  imagePalette,
  paletteColour,
  sourcePosition
} from "../public/js/source-image.js";

const projectRoot = new URL("../", import.meta.url);
const publicRoot = new URL("../public/", import.meta.url);

assert.equal(TYPES.length, 6, "six subtypes are defined");
assert.equal(SAMPLE_IMAGES.length, 5, "five sample images are defined");
assert.equal(
  new Set(SAMPLE_IMAGES.map(image => image.url)).size,
  SAMPLE_IMAGES.length,
  "sample images are distinct"
);
assert.ok(SAMPLE_IMAGES.every(image => image.url.endsWith(".jpeg")));
await Promise.all(SAMPLE_IMAGES.map(image => access(fileURLToPath(image.url))));

assert.deepEqual(TYPES.map(type => [type.horizontal[0], type.vertical[0]]), [
  ["none", "none"], ["none", "fold"], ["none", "glide"],
  ["fold", "fold"], ["fold", "glide"], ["glide", "glide"]
]);

for (const swapped of [false, true]) {
  for (const type of TYPES) {
    const bands = bandsForType(type, swapped);
    assert.ok(["none", "fold", "glide"].includes(bands.horizontal[0]));
    assert.ok(["none", "fold", "glide"].includes(bands.vertical[0]));
    assert.ok(
      explanationsForType(type, swapped).length >= 3,
      `Type ${type.id} has a detailed explanation`
    );
  }
}

const expectedGenerators = {
  1: [], 2: ["vf"], 3: ["vg"], 4: ["hf", "vf"],
  5: ["hf", "vg"], 6: ["hg", "vg"]
};
assert.deepEqual(TYPE_GENERATORS, expectedGenerators);

function distance(first, second) {
  return Math.max(Math.abs(first[0] - second[0]), Math.abs(first[1] - second[1]));
}

const tolerance = 1e-8;
const separation = 1e-3;

function maximumImageMappingDifference(type, operation, swapped) {
  let difference = 0;
  for (let index = 0; index < 80; index++) {
    const across = -.91 + index * .031;
    const inside = .037 + (index % 15) * .029;
    const point = operation.startsWith("h") ? [across, inside] : [inside, across];
    const transformed = OPERATIONS[operation](point);
    difference = Math.max(difference, distance(
      sourcePoint(type, point[0], point[1], swapped),
      sourcePoint(type, transformed[0], transformed[1], swapped)
    ));
  }
  return difference;
}

for (const swapped of [false, true]) {
  for (let type = 1; type <= 6; type++) {
    for (const generator of CMM_GENERATORS) {
      for (let index = 0; index < 40; index++) {
        const point = [.037 + index * .043, .061 + index * .029];
        const transformed = generator(point);
        assert.ok(distance(
          sourcePoint(type, point[0], point[1], swapped),
          sourcePoint(type, transformed[0], transformed[1], swapped)
        ) < tolerance, `Type ${type} lost its complete wallpaper symmetry`);
      }
    }

    const enforced = generatorsForType(type, swapped);
    for (const operation of Object.keys(OPERATIONS)) {
      const difference = maximumImageMappingDifference(type, operation, swapped);
      if (enforced.includes(operation)) {
        assert.ok(difference < tolerance, `Type ${type} ${operation} differs by ${difference}`);
      } else {
        assert.ok(difference > separation, `Type ${type} unexpectedly matches ${operation}`);
      }
    }
  }
}

function fieldDifference(terms, first, second) {
  return Math.abs(
    sampleFarrisField(terms, first[0], first[1])
      - sampleFarrisField(terms, second[0], second[1])
  );
}

function maximumFieldDifference(terms, operation) {
  let difference = 0;
  for (let index = 0; index < 80; index++) {
    const across = -.91 + index * .031;
    const inside = .037 + (index % 15) * .029;
    const point = operation.startsWith("h") ? [across, inside] : [inside, across];
    difference = Math.max(
      difference,
      fieldDifference(terms, point, OPERATIONS[operation](point))
    );
  }
  return difference;
}

for (const swapped of [false, true]) {
  for (let type = 1; type <= 6; type++) {
    const terms = makeFarrisTerms(type, swapped);
    assert.ok(terms.length >= 5, `Type ${type} has enough field terms`);
    assert.ok(
      terms.every(term => termFollowsFarrisRecipe(type, term, swapped)),
      `Type ${type} follows its symmetry-derived frequency recipe`
    );
    assert.deepEqual(terms, makeFarrisTerms(type, swapped), `Type ${type} field is deterministic`);

    for (const generator of CMM_GENERATORS) {
      let difference = 0;
      for (let index = 0; index < 40; index++) {
        const point = [.037 + index * .043, .061 + index * .029];
        difference = Math.max(difference, fieldDifference(terms, point, generator(point)));
      }
      assert.ok(difference < tolerance, `Type ${type} field lost its complete wallpaper symmetry`);
    }

    const enforced = generatorsForType(type, swapped);
    for (const operation of Object.keys(OPERATIONS)) {
      const difference = maximumFieldDifference(terms, operation);
      if (enforced.includes(operation)) {
        assert.ok(difference < tolerance, `Type ${type} field ${operation} differs by ${difference}`);
      } else {
        assert.ok(difference > separation, `Type ${type} field unexpectedly matches ${operation}`);
      }
    }

    const value = sampleFarrisField(terms, .319, .713);
    const nearby = sampleFarrisField(terms, .3190001, .7130001);
    assert.ok(Number.isFinite(value));
    assert.ok(Math.abs(value - nearby) < .001, `Type ${type} field is not continuous`);
    assert.ok(Number.isFinite(sampleFarrisBasis(terms[0], .319, .713)));

    const firstCrop = terms.map((term, index) => (
      modulatedFarrisAmount(term, [24, 96, 180], index)
    ));
    const secondCrop = terms.map((term, index) => (
      modulatedFarrisAmount(term, [220, 48, 72], index)
    ));
    assert.notDeepEqual(firstCrop, secondCrop, `Type ${type} responds to crop colours`);
  }
}

const mockSource = {
  width: 2,
  height: 2,
  data: new Uint8ClampedArray([
    0, 10, 20, 255, 40, 50, 60, 255,
    80, 90, 100, 255, 120, 130, 140, 255
  ])
};
const crop = cropSettings(mockSource, { zoom: 1, offsetX: 0, offsetY: 0 });
assert.deepEqual(crop, { spanX: 1, spanY: 1, centerX: .5, centerY: .5 });
assert.equal(sourcePosition(mockSource, 0, 0, crop), 0);
assert.deepEqual(colourAt(mockSource, 1, 1, crop), [120, 130, 140]);
assert.equal(imagePalette(mockSource, crop).length, 7);
assert.deepEqual(paletteColour([[0, 0, 0], [100, 100, 100]], .5), [50, 50, 50]);

const html = await readFile(new URL("index.html", publicRoot), "utf8");
const localReferences = Array.from(html.matchAll(/(?:href|src)="([^"]+)"/g), match => match[1])
  .filter(reference => !reference.startsWith("http") && !reference.startsWith("#"));
await Promise.all(localReferences.map(reference => access(new URL(reference, publicRoot))));
assert.match(html, /Quinlan’s classification/);
assert.match(html, /Farris’s construction/);
assert.match(html, /js\/main\.js/);

const netlifyConfiguration = await readFile(new URL("netlify.toml", projectRoot), "utf8");
assert.match(netlifyConfiguration, /publish\s*=\s*"public"/);
assert.doesNotMatch(netlifyConfiguration, /from\s*=\s*"\/\*"/);

console.log("Symmetry X-ray verification passed: assets, explanations, mappings, fields, image helpers, and deployment files.");
