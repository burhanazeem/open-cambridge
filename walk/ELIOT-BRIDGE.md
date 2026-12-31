# Eliot Bridge

[The renderer](../viewer/eliot-bridge.mjs) draws the bridge in Walk with the riverfront. Its raised deck, arches and approach walls use [shared parts](../viewer/river-spans.mjs). People and vehicles cross on the raised deck, and the river keeps its own level below. The Memorial Drive ride and the plain Geometry view are unchanged.

## What is measured

- **Deck heights and edges:** [2021 USGS lidar](../docs/audit/bridges.md), as the median of deck returns every 25 feet. Heights are relative to NAVD88.
- **Alignment, pavement, sidewalks and lane lines:** the City's street data on the bridge and [MassGIS roads and aerial measurements](../boston/streets.md) beyond its Boston end.
- **Shore ends of the outer arches:** the City's water outline.

## What is drawn from photographs

mterwiesch took the photographs on foot on December 27, 2026.

- Three brick arches with pale stone rings and piers, and a brick parapet with a granite top.
- Weathered timber posts and rails along the parapet, the center barrier and double lamps.
- An arched opening under each approach, with the river path running through it.
- The two stone tablets for Charles William Eliot and Charles Eliot, with their words transcribed.
- The small red paw print with the word BEAR, painted on the parapet.

Records: [tablet](../evidence/records/eliot-bridge-tablet.json), [tunnel](../evidence/records/eliot-bridge-tunnel.json), [parapet](../evidence/records/eliot-bridge-parapet.json), [paw](../evidence/records/eliot-bridge-paw.json).

## What is estimated

Pier positions, arch heights, trim, stone and brick sizes, and lamp spacing are estimated by eye. None is a survey, a clearance or an engineering record. Phone positions were not used to place anything.

## Left out

Construction fences and orange barrels seen that day are temporary. The two shields on the tablet are simplified. The paw print is one day's view, and its place along the bridge is approximate.

## Check it

Run `node --test viewer/eliot-bridge.test.mjs viewer/bridge-search.test.mjs`. Then search for Eliot Bridge in Walk, or open `walk.html?light=day#point=-5460,-2168`.
