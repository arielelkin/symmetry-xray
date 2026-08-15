import { SAMPLE_IMAGES, TYPES } from "./catalog.js";
import { bandsForType, explanationsForType } from "./symmetry.js";
import { decodeImage } from "./source-image.js";
import { createPatternRenderer } from "./renderer.js";

export function initApp() {
  const $ = selector => document.querySelector(selector);
  const state = {
    type: 1,
    method: "image",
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
      : "Farris folded-wave method";
    $("#method-description").textContent = state.method === "image"
      ? "Related locations reuse pixels from the selected crop. This teaching adaptation demonstrates the six types without using Farris’s wave method."
      : "Folded describes the input waves, not a visible band action. Each wave is mirrored into half its repeat before selected rhythms are combined.";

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
      queueRender();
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
  $("#swap-orientation").addEventListener("click", () => {
    state.swapped = !state.swapped;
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
