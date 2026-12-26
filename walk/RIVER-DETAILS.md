# The Charles at eye level

The Memorial Drive ride, the circuit and the illustrated Walk share the Charles River, the planted edge and the parkway trees. The source shapes, building inventory, cycle line, driving line and ordinary Geometry view stay as they were. The drawings describe how the river looks in the simulation. They cannot establish current river conditions, vegetation, grades or clearances.

## Source geometry

The [waterfront notes](memorial-waterfront.md) describe the two banks and the upriver crossings. The [ground builder](memorial-ground.py) splits the largest polygon in the city Water layer for the ride. In Walk and the circuit, [the renderer](../viewer/memorial-water.mjs) identifies the same polygon by extent so other ponds keep their ordinary finish. The test against [sites.dat](sites.dat) checks that exactly one polygon matches after reordering. A new Water snapshot should be checked again.

All distances use local US survey feet. A point at east `x`, north `n` and height `h` is drawn at `(x, h, −n)` in Three.js. The water surface stays at −4.5 ft. On the wide basin, distant trees sometimes stand beyond the camera’s ordinary drawing range. A second, unselectable copy of the river outline just below the surface fills the gap at sky depth. The far bank retains its direction on screen as its depth approaches that limit. The model omits the Boston skyline.

## Light and motion

Each ripple pattern comes from the summed slopes of periodic waves. Three moving scales break up the reflected colors. The sun, sky, shadow map and angle to the eye determine the bright points and dark patches. The Memorial renderer can reflect its own scene across the water plane. Walk, the circuit and rides with the mirror disabled use a cheaper estimate. Reflected rays sample a soft mask of the banks and tree canopy at 16 ft per cell. This approximation omits boat, building and bridge reflections. Neither mode simulates currents or water depth.

## Planting and paving

The [park inventory](memorial-park.md) separates city trees from estimated planting. Each trunk and crown uses the same placement in its close and distant versions. Farther away the renderer drops small limbs, root detail and fallen leaves. Crown shapes, mottled bark, ground color, shrubs and seed heads are seeded illustrations. The materials are generated locally.

The [bank renderer](../viewer/memorial-shore.mjs) uses the clipped lawn and paving polygons to place tufts along the ride. It checks the full reach of each plant against the [bike route](memorial-paths.md), including the varying path width. The riparian shelf follows Riverbend and continues along Cambridgeport. The irregular soil profile, stone courses, water marks, rocks and individual plants are estimates. The MIT seawall remains distinct from the planted bank.

Only the standalone ride adds a raised Harvard Bridge span using the [Mass Ave study](AVENUE-BRIDGE.md) for the alignment, road widths, paint and rail positions. The rise, pier spacing and details are illustrative. The ride clips the flat street and sidewalk surfaces below the Harvard and Longfellow spans so the water shows through. Walk and the circuit keep their at-grade crossings.

## Reproduce the checks

From the project root with the viewer dependencies installed, run these tests with Node 24.

```sh
node --test viewer/memorial-*.test.mjs
```

For a visual check, start the bike ride at Longfellow and turn toward the water. Inspect the Harvard crossing near station 4,450 ft, the narrow planting strip near 13,050 ft and the river bend from 18,530 to 20,100 ft. Compare the same positions with the mirror disabled. In Walk, toggle Geometry at Riverbend to verify that the additional planting and water finish switch off together.
