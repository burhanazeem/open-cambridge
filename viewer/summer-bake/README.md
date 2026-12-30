# Daylight and twilight in Walk

From a local HTTP server, open `walk.html` for High graphics or `summer.html` to tour the review cameras. Display → Graphics switches between High, Auto, Light and Standard. A setting in the URL wins over storage. For a paired comparison, use the same location hash with `?summer=0` or `?summer=1&quality=full` before it. In daylight, the review control switches the indirect sunlight term while keeping sky occlusion and exposure fixed.

## Rebuilding the field

Run from the project root with the viewer dependencies, Node 24, Python 3 and a C++17 compiler installed. Allow about 2 GB of scratch space. The scene and trace files can be discarded after packaging.

```sh
set -e
scratch=$(mktemp -d)
c++ -std=c++17 -pthread -O3 viewer/summer-bake/irradiance.cpp -o "$scratch/trace"
node viewer/summer-fit-roofs.mjs --write
node viewer/summer-bake/geometry.mjs "$scratch"
(cd "$scratch" && ./trace twilight && ./trace)
python3 viewer/summer-bake/pack.py "$scratch"
node --test viewer/summer-light.test.mjs
```

The geometry export uses the Walk terrain and shell selection. See [coverage](../../walk/summer/coverage.json) for the inputs. The solver and the architectural studies share [the BVH and ray intersection code](../../tour/light/rays.hpp). All lengths here use survey feet. Each daytime probe samples 192 directions out to 360 feet, testing visibility toward the afternoon sun on illuminated surfaces. The ground approximation is locally flat and reflectances use four material classes. The field excludes trees, dynamic traffic and fine facade ornaments.

The grid has 2,304 by 1,792 columns on 12-foot centers. Each column has samples 4, 22 and 64 feet above grade. Each level stores six cosine-weighted light values, one per axis direction, in linear light encoded with a square root. Alpha stores sky access, except on the downward plane, where it holds grade. The contact pass reconstructs positions from depth, samples the field and fades it outside the local neighborhood. The fixed afternoon sun applies in day mode. The clock, live weather and warm presets use a denser field for changing indirect light.

Each of 63 independently compressed daytime tiles contains a 256 by 256 core plus 32 samples on every edge. The runtime keeps one 320 × 320 × 18 RGBA8 texture on the GPU and caches the preceding tile in CPU memory. Previous requests are cancelled on travel. Incomplete loads fall back to the normal daylight calculation. If the field changes, increment its URL version in summer-light.mjs. The test checks every neighboring tile pair for exact overlap.

## Twilight and nighttime

The second volume covers the same rectangle at 6-foot spacing with levels 4, 18, 42 and 86 feet above grade. At each of 66,060,288 locations, 24 low-angle rays estimate east and west wall bounce, open sky and warm spill from nearby walls. Window spill is an illustration based on surface orientation and distance. There is no occupancy measurement. An additional plane stores ground elevation and visibility toward the two low-sun directions. The clock blends the two indirect light directions, attenuates the term under clouds and introduces warm spill as daylight fades. The regular sky and shadow systems retain control of direct light.

Only one volume is active at a time. The twilight texture occupies 640 × 640 × 5 RGBA8 texels per tile. Changing between sunrise, sunset and night reuses that texture. The cache key includes the volume family to prevent mixing formats. Run the packer with an additional argument of `day` or `twilight` to rebuild just one family.

## Roof coverage

The published light tiles and their coverage file are a snapshot from commit `818fd729`. They use 12,989 modeled primary shells and 1,217 inferred shells, including 63 authored studies. The light field approximates neighborhood illumination. Changes to individual buildings since that snapshot will affect indirect light only after the next full trace.

Walk uses the current buildings for visible roofs. The December 29 refresh removed 24 estimates already covered by saved models. The two Pemberton Street models replace two more estimated gables. Of the 1,181 remaining outlines, 69 use individual studies, including the civic buildings at rows 15609 and 5866 and the industrial tower at row 6415. The two [public restrooms](../../walk/CIVIC.md#public-restrooms-on-massachusetts-avenue) and the [River Street door hood](../../walk/CIVIC.md#door-hood-at-48-river-street) retain their original roofs in an optional final field for views without those drawings. The restrooms use inset roofs and the hood uses a flat roof at 10.3 feet. The existing light tiles predate this change. The table in `viewer/summer-roofs.json` keys each fit by row, building ID and original height. A newly available survey takes priority. The selection preserves recorded roof forms and heights where available, then compares nine similar City buildings. Run `node viewer/summer-fit-roofs.mjs --write` to regenerate the table after a survey update. Use `node --test viewer/summer-fallback.test.mjs` to test plan conservation, GPU triangle orientation and peak height.

## Contributor work and runtime limits

The surveyed models and contributor photographs retain their IDs, proportions and credits. [Wall and trim sources](../../walk/summer-photos/README.md) describe the photo treatments. Seven river models use a small additional tile copied from existing survey geometry so their large forms remain visible at drone height. The distant canopy uses measured tree attributes when available. High uses one planar reflection at the nearest water elevation. Other elevations, wet pavement mode and lower power settings can use cheaper water shading. A reflection is a second scene render. Auto can lower its refresh rate and resolution when frame times increase.

The camera rigs and footage used for review are separate from the viewer and its build.

## Shared surface credits

The Harvard Square and Riverside studies in [#309](https://github.com/burhanazeem/open-cambridge/pull/309) use the same ray intersection header and files from Poly Haven. These [CC0](https://creativecommons.org/publicdomain/zero/1.0/) assets were retrieved December 28, 2026. The textures were converted to WebP and the roughness map reduced to 512 pixels.

- Rob Tuytel contributed [Asphalt 02](https://polyhaven.com/a/asphalt_02) and [Grey Roof 01](https://polyhaven.com/a/grey_roof_01).
- Dimitrios Savva and Rob Tuytel contributed [Wood Peeling Paint Weathered](https://polyhaven.com/a/wood_peeling_paint_weathered).
- Greg Zaal and Jarod Guest contributed [Kloofendal 48d Partly Cloudy Puresky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky).
