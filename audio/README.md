# The Open Cambridge soundtrack

Select the **music note** to pick a piece, skip ahead, adjust volume or mute. Walk starts music when you interact with the scene. The two races start it when you set off. On the housing, capacity, lot, parking and shadow maps, start music with the note. Your volume and mute choice follow you between pages in the same browser.

| Track | Time | Scene and sound |
| --- | ---: | --- |
| [Brattle Street Stroll](brattle.mp3) | 2:08 | A walking bass and brushed rhythm under fingerpicked guitar |
| [First Light at Fresh Pond](pond.mp3) | 2:12 | Piano, strings and chimes for a morning walk |
| [Central After Rain](central.mp3) | 2:06 | Electric keys and soft brass for wet streets and blue hour |
| [Pedal to Porter](porter.mp3) | 2:06 | A syncopated nylon guitar and mallet groove for the bike |
| [The 1916 Streetcar](trolley.mp3) | 2:00 | Piano, pizzicato bass and clarinet for the historical views |
| [Memorial Drive West](river.mp3) | 2:00 | A brisk electric piano and synth bass groove for the start line |
| [Longfellow to Kendall](kendall.mp3) | 2:08 | Chiming electric guitar and a driving electronic pulse |

These are original instrumentals generated for this game with OpenAI Sound. Their titles and arrangements are creative interpretations of Cambridge, Massachusetts. The 1916 piece is a contemporary composition. No outside recordings or music from the film were used. The seven game files and the player are included under the project's [MIT license](../LICENSE) to the extent the contributors hold rights in them. Keep that notice with copies.

## Playback

The player in [music.js](music.js) uses the browser's audio clock. Each view has a rotating selection. You can choose any of the seven tracks and the view's rotation continues after it ends. A tab remembers where you left each mix. Music pauses when the tab is hidden, when a race is paused and while the Memorial Drive frame has control of Walk. A bike bell briefly lowers the music. The engine has its own switch on Charles Circuit.

The stereo MP3s are 112 kbps at 32 kHz, level-matched around −20 LUFS before the volume control. The default gain is 38%. No song is fetched on page load. The next track loads about 18 seconds before the current one ends, with a 2.5-second crossfade. If a file cannot load, playback tries another. A network outage can leave the last available song looping. Gameplay works without music.

For local play serve the checkout over HTTP as described in the [project README](../README.md). Standalone single-file downloads omit the music library. To add a page, include one `<oc-music mix="walk"></oc-music>` in its toolbar and defer the script using the correct relative path. The `manual` attribute waits for the note button or an explicit `begin()` from the game. The `paused` attribute suspends playback. The `early` attribute opens the sound device while the page loads, so the first step does not stall. It still plays and downloads nothing until someone interacts.

Run `node --test viewer/music.test.mjs` from the repository root. In a browser, try Walk → Bike → Walk, switch to After rain, open Views → Ride Memorial Drive, then return to the city. Check that only one piece is playing. Check mute after a page change, pause and resume a race, and let one piece end to hear the transition.
