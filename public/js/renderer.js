import { sourcePoint } from "./symmetry.js";
import {
  COLOUR_REVERSAL_PALETTE,
  makeFarrisTerms,
  modulatedFarrisAmount,
  sampleFarrisBasis
} from "./farris.js";
import {
  colourAt,
  cropSettings,
  imagePalette,
  paletteColour,
  sourcePosition
} from "./source-image.js";

export const TILE_SIZE = 128;

export function createPatternRenderer() {
  const patternTiles = Array.from({ length: 7 }, () => document.createElement("canvas"));
  const imageCoordinateCache = new Map();
  const fieldBasisCache = new Map();
  let tilesDirty = true;

  function cacheKey(type, swapped, study = "standard") {
    return `${type}:${swapped ? "swapped" : "standard"}:${study}`;
  }

  function coordinatesForType(type, swapped) {
    const key = cacheKey(type, swapped);
    if (imageCoordinateCache.has(key)) return imageCoordinateCache.get(key);
    const coordinates = new Float32Array(TILE_SIZE * TILE_SIZE * 2);
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const source = sourcePoint(
          type,
          2 * (x + .5) / TILE_SIZE,
          2 * (y + .5) / TILE_SIZE,
          swapped
        );
        const position = (y * TILE_SIZE + x) * 2;
        coordinates[position] = source[0];
        coordinates[position + 1] = source[1];
      }
    }
    imageCoordinateCache.set(key, coordinates);
    return coordinates;
  }

  function basisForType(type, swapped, study = "standard") {
    const key = cacheKey(type, swapped, study);
    if (fieldBasisCache.has(key)) return fieldBasisCache.get(key);
    const terms = makeFarrisTerms(type, swapped, study);
    const bases = terms.map(() => new Float32Array(TILE_SIZE * TILE_SIZE));
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const position = y * TILE_SIZE + x;
        for (let index = 0; index < terms.length; index++) {
          bases[index][position] = sampleFarrisBasis(
            terms[index],
            2 * (x + .5) / TILE_SIZE,
            2 * (y + .5) / TILE_SIZE
          );
        }
      }
    }
    const basis = { terms, bases };
    fieldBasisCache.set(key, basis);
    return basis;
  }

  function farrisAmounts(state, terms, crop, type, study) {
    if (study !== "standard") return terms.map(term => term.amount);
    return terms.map((term, index) => {
      const u = (index * .61803398875 + type * .137) % 1;
      const v = (index * .41421356237 + type * .193) % 1;
      const colour = colourAt(state.source, u, v, crop);
      return modulatedFarrisAmount(term, colour, index);
    });
  }

  function valuesForType(state, type, crop, study, termCount) {
    const { terms, bases } = basisForType(type, state.swapped, study);
    const amounts = farrisAmounts(state, terms, crop, type, study);
    const visibleTerms = Math.max(1, Math.min(termCount, terms.length));
    const values = new Float32Array(TILE_SIZE * TILE_SIZE);
    let minimum = Infinity;
    let maximum = -Infinity;
    for (let position = 0; position < values.length; position++) {
      let value = 0;
      for (let index = 0; index < visibleTerms; index++) {
        value += amounts[index] * bases[index][position];
      }
      values[position] = value;
      minimum = Math.min(minimum, value);
      maximum = Math.max(maximum, value);
    }
    if (study === "reversal") {
      const magnitude = Math.max(.0001, Math.abs(minimum), Math.abs(maximum));
      for (let position = 0; position < values.length; position++) {
        values[position] = .5 + .5 * values[position] / magnitude;
      }
    } else {
      const range = Math.max(.0001, maximum - minimum);
      for (let position = 0; position < values.length; position++) {
        values[position] = (values[position] - minimum) / range;
      }
    }
    return values;
  }

  function rebuildTiles(state) {
    const crop = cropSettings(state.source, state);
    for (let type = 1; type <= 6; type++) {
      const selectedStudy = type === state.type ? state.study : "standard";
      const visibleTermCount = type === state.type ? state.termCount : Infinity;
      const palette = state.method === "farris"
        ? selectedStudy === "reversal"
          ? COLOUR_REVERSAL_PALETTE
          : imagePalette(state.source, crop)
        : null;
      const tile = patternTiles[type];
      tile.width = TILE_SIZE;
      tile.height = TILE_SIZE;
      const context = tile.getContext("2d");
      const output = context.createImageData(TILE_SIZE, TILE_SIZE);
      const coordinates = state.method === "image"
        ? coordinatesForType(type, state.swapped)
        : null;
      const values = state.method === "farris"
        ? valuesForType(state, type, crop, selectedStudy, visibleTermCount)
        : null;

      for (let position = 0; position < TILE_SIZE * TILE_SIZE; position++) {
        let colour;
        if (state.method === "image") {
          const sourceIndex = sourcePosition(
            state.source,
            coordinates[position * 2],
            coordinates[position * 2 + 1],
            crop
          );
          colour = [
            state.source.data[sourceIndex],
            state.source.data[sourceIndex + 1],
            state.source.data[sourceIndex + 2]
          ];
        } else {
          colour = paletteColour(palette, values[position]);
        }
        const outputIndex = position * 4;
        output.data[outputIndex] = colour[0];
        output.data[outputIndex + 1] = colour[1];
        output.data[outputIndex + 2] = colour[2];
        output.data[outputIndex + 3] = 255;
      }
      context.putImageData(output, 0, 0);
    }
    tilesDirty = false;
  }

  function renderPattern(canvas, type) {
    const rectangle = canvas.getBoundingClientRect();
    const width = Math.max(80, Math.round(rectangle.width));
    const height = Math.max(50, Math.round(rectangle.height));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    const context = canvas.getContext("2d");
    const pattern = context.createPattern(patternTiles[type], "repeat");
    pattern.setTransform(new DOMMatrix([
      width / 2 / TILE_SIZE, 0,
      0, height / 2 / TILE_SIZE,
      width / 4, height / 4
    ]));
    context.fillStyle = pattern;
    context.fillRect(0, 0, width, height);
  }

  return {
    invalidateTiles() {
      tilesDirty = true;
    },
    renderAll(state, selectedCanvas, typeButtons) {
      if (tilesDirty) rebuildTiles(state);
      renderPattern(selectedCanvas, state.type);
      typeButtons.forEach((button, index) => {
        renderPattern(button.querySelector("canvas"), index + 1);
      });
    }
  };
}
