# Light and focus in Walk

Try [Harvard Bridge](../walk.html?quality=full&light=day#point=5746,-8468) in Illustrated mode with High graphics. Stand near the railing, look across the river, then switch between third and first person with **V**. For low sun try [Memorial Drive in the morning](../walk.html?quality=full&light=morning#point=5296,-7535) and turn toward the light under the trees.

On desktop, **Display → Film contrast** also controls these effects in the dry street view.

* Twelve samples along the first 108 feet of each viewing ray test the directional shadow map. Sunlit gaps between branches scatter warm light into the view. Distance, occlusion, sun position and intensity control the effect.
* The eye midpoint follows the animated head, body scale, foot height and bicycle lean. A depth-aware disk filter keeps the focus plane through the eyes and limits the radius to five pixels. It disengages without a visible character, including during drone flight.
* Distant surfaces gradually lose contrast and saturation toward the daylight fog color. The sky keeps its own gradient.

High also adds procedural normal and wear maps to selected river bridge masonry and metalwork, the character’s leather accessories, bike saddle and fittings. Finishes are illustrative. The existing water mirror re-renders the scene with a reflected camera and distorts the result using the wave normals. High increases the resolution cap to 1,536 pixels on the long side and blends to the sky over a longer range as you climb. The closest visible water level gets the mirror. Separate bodies at other elevations retain sky reflections.

The lens runs in the existing contact pass, with no screen readback or extra render target. The additional texture samples and longer water range can increase GPU load. Choose Auto or Light for a lower cost.
