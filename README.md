# Symmetry X-ray

Symmetry X-ray turns one image into six repeating wallpapers.

Each wallpaper contains outlined horizontal and vertical bands.

The demo reveals when a band has a match that the complete wallpaper lacks.

It runs entirely in the browser and sends uploaded images nowhere.

## What visitors see

Visitors choose a sample image or upload their own.

Zoom and position controls select one square crop.

Six previews apply different band behaviours to that same crop.

Selecting a preview enlarges it and explains both outlined bands.

Solid white lines mark mirrors that preserve the complete wallpaper.

Thin outlined strips mark the horizontal and vertical bands being inspected.

The guide overlay can be hidden after the structure becomes familiar.

## What the classifications mean

A band is a strip that repeats along its length.

A match working inside every parallel copy of one band is called a local symmetry.

It can exist even when that match fails across the complete wallpaper.

Rachel Quinlan classified these wallpapers by pairing three possible behaviours in their horizontal and vertical bands.

| Type | Horizontal band | Vertical band |
|---|---|---|
| 1 | No extra match | No extra match |
| 2 | No extra match | Direct mirror |
| 3 | No extra match | Glide mirror |
| 4 | Direct mirror | Direct mirror |
| 5 | Direct mirror | Glide mirror |
| 6 | Glide mirror | Glide mirror |

A direct mirror reflects the band across its centreline.

Matching details remain at the same position along the band.

A glide mirror adds a half-repeat slide after reflection.

Matching details become mirrored and staggered along the band.

The orientation control exchanges horizontal and vertical roles for Types 2, 3, and 5.

The papers call this complete wallpaper class `cmm`.

They call the three band behaviours `p1m1`, `p2mm`, and `p2mg`.

## Two construction modes

Both modes respond to the same crop, but they use it differently.

### Image fragments

This mode sends related pattern locations to the same source pixel.

Recognisable fragments make each reflection or shifted reflection easy to inspect.

The complete wallpaper mirrors always remain present.

Each type adds only its selected local band mappings.

This teaching construction is original to the demo.

It does not appear in either paper.

### Farris fields

This mode adds simple repeating waves to create one continuous numerical field.

Farris first folds each wave by mirroring its repeating interval onto half of itself.

Here, folded describes the wave construction, not a visible band action.

Restrictions on the available wave rhythms determine which local mirrors and glides appear.

Colours sampled from the crop alter the strengths of those waves.

Seven crop colours, ordered from dark to light, colour the resulting field.

Moving the crop therefore changes the geometry and palette without changing the selected symmetry rules.

Field mode uses image colours, but it does not transform the source image’s shapes.

The presets follow the papers’ intended transformations rather than every printed frequency entry literally.

Automated checks verify the complete wallpaper and every selected local band match.

Special wave strengths can accidentally produce additional matches.

## Farris laboratory

Field mode includes a laboratory that exposes the construction in five stages.

It first identifies the folded waves and the restrictions preserving the complete wallpaper.

It then explains the finer rhythm filter used by the selected subtype.

A slider combines the permitted wave pairs one at a time.

Each chip identifies the wave shape and its horizontal and vertical rhythm counts.

Three focused studies extend the six-type comparison.

### Colour reversal

The colour-reversal study uses a verified Type 3 field and a fixed paired palette.

Reflecting its selected band exchanges the two palette sides around a neutral middle colour.

The underlying field value changes sign, so this is not an ordinary mirror match.

This preset intentionally ignores the uploaded image.

The demo does not attempt to classify every possible colour-reversing subtype.

### Finer local mirrors

Two Type 3 studies create direct mirrors inside bands half and one quarter of the usual width.

They demonstrate alternative finer scales, not cumulative levels.

The half-width construction follows Farris's printed restriction and Figure 6.

The quarter-width construction is a tested extrapolation of that restriction to the next scale.

It does not retain the half-width mirrors.

Dashed red lines mark the smaller local mirrors without presenting them as complete-wallpaper mirrors.

The two scales demonstrate Farris's open-ended finer-symmetry phenomenon without claiming a complete classification.

### Direct study links

Field studies can be opened directly with query parameters.

- `?method=farris&type=4` opens the ordinary Type 4 field.
- `?study=reversal` opens colour reversal.
- `?study=nested-half` opens half-width mirrors.
- `?study=nested-quarter` opens the quarter-width extension.

## Papers and scope

The demo combines ideas from two papers:

- [Rachel Quinlan, *Frieze Decompositions of Wallpaper Patterns: Origami Models for the cmm Class*](https://archive.bridgesmathart.org/2024/bridges2024-211.html), Bridges 2024.
- [Frank Farris, *Creating cmm Patterns with Local Frieze Symmetries*](https://archive.bridgesmathart.org/2026/bridges2026-309.html), Bridges 2026.

Quinlan supplies the six-type classification and the distinction between local and complete-wallpaper symmetry.

Farris supplies the folded-wave construction and the restrictions used by field mode.

The demo omits Quinlan’s origami process.

Its colour reversal and finer mirrors are bounded examples, not complete classifications.

It does not illustrate [Quinlan’s 2026 origami-superposition paper](https://archive.bridgesmathart.org/2026/bridges2026-301.html).

## Project structure

```text
public/
  index.html
  assets/images/       deployable sample images
  assets/icons/        favicon
  css/                  base, controls, stage, responsive styles
  js/                   content, symmetry, fields, rendering, interface
tests/
  verify.mjs            mathematical and deployment checks
LICENSE                  MIT code license
netlify.toml            publish directory and response headers
package.json            local and Netlify commands
```

Only `public` is deployed.

Documentation, tests, and project configuration remain outside the public site.

The browser runtime has no framework, package dependency, server function, or external request.

## Run locally

From this project directory, serve the public folder:

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory public
```

Open <http://localhost:8080/>.

Opening `index.html` directly is unreliable because browsers restrict local JavaScript modules.

Netlify CLI users can instead run:

```sh
netlify dev
```

The local Netlify address is <http://localhost:8888/>.

## Verify

Run:

```sh
npm test
```

The tests check every image, both orientations, complete wallpaper symmetry, and each selected local match.

They also check deterministic fields, continuity, crop colour responses, image helpers, and deployment references.

Netlify runs the same command before publishing.

## Deploy to Netlify

Push this directory as the root of a GitHub repository.

Import that repository into Netlify.

The checked-in configuration sets the build command to `npm test` and the publish directory to `public`.

No redirect rule, environment variable, framework preset, or server function is required.

After choosing the production domain, add its canonical URL and social preview URL to `public/index.html`.

## License

The application code is available under the [MIT License](LICENSE).

The MIT License covers the application code, not the sample images.

The standalone image copies contain no EXIF location or camera metadata.

Confirm publication rights for every photograph before deploying.

Confirm the portrait subject has agreed to public web publication.

Document each image’s ownership and permitted uses before inviting reuse.
