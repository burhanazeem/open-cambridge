// Checks for the light and wall materials in today's Central Square. Node only, no WebGL.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, existsSync} from 'node:fs'
import {sunDirection, OCTOBER_AFTERNOON} from './daylight.mjs'
import {BRICK, CONCRETE, wallCoordinates} from './surfaces.mjs'
import {drawSplit, drawWorld} from './split.mjs'
import * as T from '../../viewer/node_modules/three/build/three.module.js'

const json = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'))

test('the sun stands in the southwest on an October afternoon', () => {
  const [east, up, south] = sunDirection(...OCTOBER_AFTERNOON)
  assert.ok(Math.abs(Math.hypot(east, up, south) - 1) < 1e-9)
  assert.ok(east < 0 && south > 0)
  const height = Math.asin(up) * 180 / Math.PI
  assert.ok(height > 22 && height < 28, String(height))
})

test('at solar noon on an equinox the sun is due south at 90 minus the latitude', () => {
  const [east, up, south] = sunDirection(0, 12)
  assert.ok(Math.abs(east) < 1e-9 && south > 0)
  assert.ok(Math.abs(Math.asin(up) * 180 / Math.PI - (90 - 42.37)) < 1e-6)
})

test('brick and concrete walls match the assessment records for the modeled buildings', () => {
  const facades = json('../../walk/tiles/facades.json')
  const rows = json('./modern.json').buildings.map((b) => b[1])
  const recorded = (kind) => rows.filter((row) => facades[row]?.[0] === kind).sort()
  assert.deepEqual([...BRICK].sort(), recorded('brick'))
  assert.deepEqual([...CONCRETE].sort(), recorded('concrete'))
})

test('walls keep every triangle when the photo coordinates are added', () => {
  const box = new T.BoxGeometry(4, 3, 2).toNonIndexed()
  const walls = wallCoordinates(box)
  assert.equal(walls.attributes.position.count, box.attributes.position.count)
  assert.deepEqual(walls.groups.map((g) => [g.count, g.materialIndex]), [[24, 0], [12, 1]])
})

test('every surface photo is in the folder', () => {
  for (const name of ['brick', 'brick-normal', 'asphalt', 'asphalt-normal', 'concrete'])
    assert.ok(existsSync(new URL(`./surfaces/${name}.jpg`, import.meta.url)), name)
})

test('each half of the split uses its own scene and tone, and draws its shadows once', () => {
  const calls = []
  const renderer = {
    toneMapping: 0, shadowMap: {needsUpdate: false},
    getScissorTest: () => false, setScissorTest() {}, setViewport() {}, setScissor() {},
    getViewport: (v) => Object.assign(v, {x: 0, y: 0, z: 100, w: 50}), getScissor: (v) => v,
    getPixelRatio: () => 1, getDrawingBufferSize: (v) => v.set(100, 50),
    render(scene) { calls.push([scene, this.toneMapping, this.shadowMap.needsUpdate]) },
  }
  const worlds = {
    now: {visible: false, userData: {scene: 'now', toneMapping: 4, shadowStale: true}},
    then: {visible: true, userData: {scene: 'then', shadowStale: true}},
  }
  assert.equal(drawSplit(renderer, {}, worlds, .5), true)
  drawSplit(renderer, {}, worlds, .5)
  assert.deepEqual(calls, [['then', 0, true], ['now', 4, true], ['then', 0, false], ['now', 4, false]])
  assert.equal(renderer.toneMapping, 0)
  assert.equal(worlds.now.visible, false)
  renderer.render = () => { throw new Error('lost') }
  assert.throws(() => drawWorld(renderer, {}, worlds.now), /lost/)
  assert.equal(renderer.toneMapping, 0)
})
