export async function decodeImage(url, maximumDimension = 1024) {
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  await image.decode();

  const scale = Math.min(1, maximumDimension / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

export function cropSettings(source, view) {
  const aspect = source.width / source.height;
  const spanX = (aspect > 1 ? 1 / aspect : 1) / view.zoom;
  const spanY = (aspect > 1 ? 1 : aspect) / view.zoom;
  return {
    spanX,
    spanY,
    centerX: .5 + view.offsetX * Math.max(0, 1 - spanX) / 2,
    centerY: .5 + view.offsetY * Math.max(0, 1 - spanY) / 2
  };
}

export function sourcePosition(source, u, v, crop) {
  const sourceX = Math.max(0, Math.min(
    source.width - 1,
    Math.round((crop.centerX + (u - .5) * crop.spanX) * (source.width - 1))
  ));
  const sourceY = Math.max(0, Math.min(
    source.height - 1,
    Math.round((crop.centerY + (v - .5) * crop.spanY) * (source.height - 1))
  ));
  return (sourceY * source.width + sourceX) * 4;
}

export function colourAt(source, u, v, crop) {
  const position = sourcePosition(source, u, v, crop);
  return [source.data[position], source.data[position + 1], source.data[position + 2]];
}

export function imagePalette(source, crop) {
  const colours = [];
  for (let y = 0; y < 9; y++) {
    for (let x = 0; x < 9; x++) {
      const colour = colourAt(source, (x + .5) / 9, (y + .5) / 9, crop);
      colour.luminance = colour[0] * .2126 + colour[1] * .7152 + colour[2] * .0722;
      colours.push(colour);
    }
  }
  colours.sort((first, second) => first.luminance - second.luminance);
  return Array.from(
    { length: 7 },
    (_, index) => colours[Math.round(index * (colours.length - 1) / 6)]
  );
}

export function paletteColour(palette, value) {
  const scaled = Math.max(0, Math.min(.9999, value)) * (palette.length - 1);
  const index = Math.floor(scaled);
  const amount = scaled - index;
  const first = palette[index];
  const second = palette[Math.min(index + 1, palette.length - 1)];
  return [0, 1, 2].map(channel => (
    Math.round(first[channel] + (second[channel] - first[channel]) * amount)
  ));
}
