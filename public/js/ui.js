import { SAMPLE_IMAGES, TYPES } from "./catalog.js";
import { bandsForType, explanationsForType } from "./symmetry.js";
import { decodeImage } from "./source-image.js";
import { createPatternRenderer } from "./renderer.js";
import { FIELD_STUDIES, makeFarrisTerms } from "./farris.js";

export function initApp() {
  const $ = selector => document.querySelector(selector);
  const query = new URLSearchParams(window.location.search);
  const requestedStudy = Object.hasOwn(FIELD_STUDIES, query.get("study"))
    ? query.get("study")
    : "standard";
  const requestedType = Math.max(1, Math.min(6, Number(query.get("type")) || 1));
  const initialType = requestedStudy === "standard" ? requestedType : 3;
  const initialMethod = query.get("method") === "farris" || requestedStudy !== "standard"
    ? "farris"
    : "image";
  const state = {
    type: initialType,
    method: initialMethod,
    study: requestedStudy,
    termCount: makeFarrisTerms(initialType, false, requestedStudy).length,
    swapped: false,
    source: null,
    sourceName: SAMPLE_IMAGES[0].name,
    sampleIndex: 0,
    zoom: 1,
    offsetX: 0,
    offsetY: 0
  };
  const renderer = createPatternRenderer();
  const typeButtons = [];
  const sampleButtons = [];
  let objectUrl = null;
  let renderQueued = false;
  let loadGeneration = 0;

  function setStatus(message, isError = false) {
    const status = $("#status-message");
    status.textContent = message;
    status.classList.toggle("error", isError);
  }

  function offsetLabel(value, negativeDirection, positiveDirection) {
    if (Math.abs(value) < .005) return "Centre";
    const direction = value < 0 ? negativeDirection : positiveDirection;
    return `${Math.round(Math.abs(value) * 100)}% ${direction}`;
  }

  function updateControlReadouts() {
    const zoomLabel = `${state.zoom.toFixed(2)}×`;
    const horizontalLabel = offsetLabel(state.offsetX, "left", "right");
    const verticalLabel = offsetLabel(state.offsetY, "up", "down");
    $("#zoom-value").textContent = zoomLabel;
    $("#offset-x-value").textContent = horizontalLabel;
    $("#offset-y-value").textContent = verticalLabel;
    $("#zoom").setAttribute("aria-valuetext", zoomLabel);
    $("#offset-x").setAttribute("aria-valuetext", horizontalLabel);
    $("#offset-y").setAttribute("aria-valuetext", verticalLabel);
  }

  function waveName(code) {
    return code === "s" ? "sine" : "cosine";
  }

  function currentTerms() {
    return makeFarrisTerms(state.type, state.swapped, state.study);
  }

  function resetTermCount() {
    state.termCount = currentTerms().length;
  }

  function rhythmDescription() {
    const restrictedDirection = state.swapped ? "down" : "across";
    const otherDirection = state.swapped ? "across" : "down";
    if (state.study === "reversal") {
      return `Use only sine pairs. Counts ${restrictedDirection} are multiples of four; counts ${otherDirection} can be any even number.`;
    }
    if (state.study === "nested-half") {
      return `Sine counts ${restrictedDirection} fall four beyond multiples of eight. Cosine counts ${restrictedDirection} are multiples of eight.`;
    }
    if (state.study === "nested-quarter") {
      return `Sine counts ${restrictedDirection} fall eight beyond multiples of sixteen. Cosine counts ${restrictedDirection} are multiples of sixteen.`;
    }
    if (state.type === 1) {
      return "Matching wave shapes pair counts with the same odd-or-even status. Mixed shapes pair different statuses.";
    }
    if (state.type === 2) {
      return `Sine counts ${restrictedDirection} fall two beyond multiples of four. Cosine counts ${restrictedDirection} are multiples of four; ${otherDirection} can be any even count.`;
    }
    if (state.type === 3) {
      return `Every count ${restrictedDirection} is a multiple of four. Counts ${otherDirection} can be any even number.`;
    }
    if (state.type === 4) {
      return "Sine counts fall two beyond multiples of four in both directions. Cosine counts are multiples of four.";
    }
    if (state.type === 5) {
      return `Sine counts ${restrictedDirection} are multiples of four; sine counts ${otherDirection} fall two beyond them. Cosine counts are multiples of four.`;
    }
    return "Every horizontal and vertical count is a multiple of four.";
  }

  function updateStudyOverlay() {
    const lines = $("#study-lines");
    const label = $("#study-line-label");
    lines.replaceChildren();
    label.classList.remove("visible");
    if (state.method !== "farris" || state.study === "standard") return;

    const positions = state.study === "reversal"
      ? [31.25]
      : state.study === "nested-half"
        ? [28.125, 34.375]
        : [26.5625, 29.6875, 32.8125, 35.9375];
    const orientation = state.swapped ? "horizontal" : "vertical";
    for (const position of positions) {
      const line = document.createElement("span");
      line.className = `study-line ${orientation}${state.study === "reversal" ? " reversal" : ""}`;
      line.style[orientation === "vertical" ? "left" : "top"] = `${position}%`;
      lines.append(line);
    }
    label.textContent = state.study === "reversal" ? "colours exchange" : "smaller local mirrors";
    label.style.left = orientation === "vertical" ? `${positions[0] + .6}%` : "12px";
    label.style.top = orientation === "horizontal" ? `${positions[0] + .8}%` : "12px";
    label.classList.add("visible");
  }

  function updateFarrisLab() {
    const terms = currentTerms();
    state.termCount = Math.max(1, Math.min(state.termCount, terms.length));
    $("#farris-lab").hidden = state.method !== "farris";
    $("#term-count").max = String(terms.length);
    $("#term-count").value = String(state.termCount);
    $("#term-count-value").textContent = `${state.termCount} of ${terms.length}`;
    $("#study-description").textContent = FIELD_STUDIES[state.study].description;
    $("#rhythm-description").textContent = rhythmDescription();
    $("#colour-description").textContent = state.study === "reversal"
      ? "Map negative and positive values to paired colours around a neutral middle."
      : "Map the completed field through colours sampled from the selected image.";

    $("#term-list").replaceChildren(...terms.map((term, index) => {
      const chip = document.createElement("span");
      chip.className = `term-chip${index < state.termCount ? " active" : ""}`;
      chip.textContent = `${waveName(term.kind[0])} ${term.n} across · ${waveName(term.kind[1])} ${term.m} down`;
      return chip;
    }));
    document.querySelectorAll(".study").forEach(button => {
      const active = button.dataset.study === state.study;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    updateStudyOverlay();
  }

  function updateText() {
    const type = TYPES[state.type - 1];
    const bands = bandsForType(type, state.swapped);
    $("#visible-name").textContent = type.name;
    $("#description").replaceChildren(...explanationsForType(type, state.swapped).map(copy => {
      const paragraph = document.createElement("p");
      paragraph.textContent = copy;
      return paragraph;
    }));
    $("#technical-name").textContent = `Horizontal band: ${bands.horizontal[1]} · Vertical band: ${bands.vertical[1]}`;
    $("#source-name").textContent = state.sourceName;
    $("#method-label").textContent = state.method === "image"
      ? "Image-based adaptation"
      : FIELD_STUDIES[state.study].label;
    $("#method-description").textContent = state.method === "image"
      ? "Related locations reuse pixels from the selected crop. This teaching adaptation demonstrates the six types without using Farris’s wave method."
      : FIELD_STUDIES[state.study].description;

    typeButtons.forEach(button => {
      const active = Number(button.dataset.type) === state.type;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    sampleButtons.forEach(button => {
      const active = Number(button.dataset.sample) === state.sampleIndex;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    document.querySelectorAll(".method").forEach(button => {
      const active = button.dataset.method === state.method;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    $("#swap-orientation").setAttribute("aria-pressed", String(state.swapped));
    updateControlReadouts();
    updateFarrisLab();
  }

  function render() {
    if (!state.source) return;
    document.body.classList.add("rendering");
    try {
      renderer.renderAll(state, $("#pattern"), typeButtons);
    } finally {
      document.body.classList.remove("rendering");
    }
  }

  function queueRender(rebuildTiles = false) {
    if (rebuildTiles) renderer.invalidateTiles();
    updateText();
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => {
      renderQueued = false;
      render();
    });
  }

  async function loadImage(url, name, sampleIndex = -1) {
    const generation = ++loadGeneration;
    setStatus(`Loading ${name}…`);
    try {
      const source = await decodeImage(url);
      if (generation !== loadGeneration) return false;
      state.source = source;
      state.sourceName = name;
      state.sampleIndex = sampleIndex;
      state.zoom = 1;
      state.offsetX = 0;
      state.offsetY = 0;
      $("#zoom").value = "1";
      $("#offset-x").value = "0";
      $("#offset-y").value = "0";
      setStatus("");
      queueRender(true);
      return true;
    } catch (error) {
      if (generation !== loadGeneration) return false;
      setStatus(`Could not load ${name}. Choose another image.`, true);
      console.error(error);
      return false;
    }
  }

  for (const type of TYPES) {
    const button = document.createElement("button");
    const canvas = document.createElement("canvas");
    const label = document.createElement("span");
    button.type = "button";
    button.className = "type";
    button.dataset.type = type.id;
    button.setAttribute("aria-label", `Type ${type.id}: ${type.name}`);
    button.setAttribute("aria-pressed", "false");
    canvas.setAttribute("aria-hidden", "true");
    label.textContent = `${type.id}. ${type.name}`;
    button.append(canvas, label);
    button.addEventListener("click", () => {
      state.type = type.id;
      if (state.study !== "standard" && state.type !== 3) state.study = "standard";
      resetTermCount();
      queueRender(true);
    });
    typeButtons.push(button);
    $("#types").append(button);
  }

  for (const [index, sample] of SAMPLE_IMAGES.entries()) {
    const button = document.createElement("button");
    const image = document.createElement("img");
    const label = document.createElement("span");
    button.type = "button";
    button.className = "sample";
    button.dataset.sample = index;
    button.setAttribute("aria-pressed", "false");
    image.src = sample.url;
    image.alt = "";
    label.textContent = sample.name;
    button.append(image, label);
    button.addEventListener("click", () => {
      void loadImage(sample.url, sample.name, index);
    });
    sampleButtons.push(button);
    $("#sample-images").append(button);
  }

  document.querySelectorAll(".method").forEach(button => {
    button.addEventListener("click", () => {
      state.method = button.dataset.method;
      queueRender(true);
    });
  });
  document.querySelectorAll(".study").forEach(button => {
    button.addEventListener("click", () => {
      state.study = button.dataset.study;
      if (state.study !== "standard") state.type = 3;
      resetTermCount();
      queueRender(true);
    });
  });
  $("#term-count").addEventListener("input", event => {
    state.termCount = Number(event.target.value);
    queueRender(true);
  });
  $("#swap-orientation").addEventListener("click", () => {
    state.swapped = !state.swapped;
    resetTermCount();
    queueRender(true);
  });
  $("#guides").addEventListener("change", event => {
    $(".pattern-frame").classList.toggle("no-guides", !event.target.checked);
  });
  $("#upload-trigger").addEventListener("click", () => $("#image-upload").click());
  $("#image-upload").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = URL.createObjectURL(file);
    const currentUrl = objectUrl;
    await loadImage(currentUrl, file.name);
    if (objectUrl === currentUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
  });
  for (const [selector, key] of [
    ["#zoom", "zoom"],
    ["#offset-x", "offsetX"],
    ["#offset-y", "offsetY"]
  ]) {
    $(selector).addEventListener("input", event => {
      state[key] = Number(event.target.value);
      queueRender(true);
    });
  }
  $("#reset-crop").addEventListener("click", () => {
    state.zoom = 1;
    state.offsetX = 0;
    state.offsetY = 0;
    $("#zoom").value = "1";
    $("#offset-x").value = "0";
    $("#offset-y").value = "0";
    queueRender(true);
  });

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(queueRender, 150);
  });

  updateText();
  void loadImage(SAMPLE_IMAGES[0].url, SAMPLE_IMAGES[0].name, 0);
}
