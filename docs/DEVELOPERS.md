# Developer guide

1. [Quick start](#quick-start)
2. [Files](#files)
3. [How it fits together](#how-it-fits-together)
4. [Where things are: s, u and y](#where-things-are-s-u-and-y)
5. [One step of a race](#one-step-of-a-race)
6. [Events](#events)
7. [Recipes](#recipes): [level](#change-or-add-a-level), [difficulty](#change-how-hard-it-is), [animal](#add-an-animal), [obstacle](#add-an-obstacle), [special move](#add-a-special-move), [challenge](#add-a-challenge), [side mission](#add-a-side-mission), [key or mouse action](#add-a-key-or-a-mouse-action), [sound](#add-a-sound), [theme](#add-a-theme), [story scene](#add-a-story-scene), [text or voice line](#add-a-text-or-a-voice-line), [language](#add-a-language)
8. [Saved data](#saved-data)
9. [Tests](#tests)
10. [Speed and memory](#speed-and-memory)
11. [Things that surprise people](#things-that-surprise-people)

## Quick start

```
npm start                          # http://localhost:8080
npm install                        # only for the tests
npx playwright install chromium    # the browser that the tests use
npm test                           # everything
npm test -- move rules             # only some groups
npm run pictures                   # takes the pictures of the README again
```

There is no build step. Change a file in `game/js`, reload the page, and you see it.

The console of the page has `SummitRun`, which the tests also use. For example:

```js
SummitRun.start('oren', 5, 'race', 6, 'hard')  // animal, seed, 'race' or 'practice', level from 0, difficulty
SummitRun.race.player.lives = 9
SummitRun.race.player.s = 600                  // go to metre 600
SummitRun.stop(); SummitRun.step(60); SummitRun.draw(0.016)  // stop the clock, step one second by hand, draw
SummitRun.go()                                 // let it run again
SummitRun.plain = true                         // no violet challenges in the next race
```

## Files

| File | What it does | Uses Three.js |
| --- | --- | --- |
| `game/index.html` | All screens, buttons and styles | |
| `game/js/main.js` | Puts everything together: keys, mouse, touch, camera, screens, messages, settings, save file, the loop | yes |
| `game/js/race.js` | **The rules.** Movement, rivals, hits, lives, points, side missions. `ANIMALS` has the numbers of every animal. `autopilot` is a test player | no |
| `game/js/powers.js` | **The rules** of special moves (`MOVES`) and of the animals' own challenges (`TRIALS`) | no |
| `game/js/course.js` | The shape of the land, the five places (`SCENES`), and `makeItems`, which puts obstacles on a course | no |
| `game/js/track.js` | The shape of the track in each level (`TRACKS`), and the sums that lay the course along it | no |
| `game/js/bend.js` | Bends everything that is drawn along that shape, on the graphics card | yes |
| `game/js/levels.js` | The fifteen levels and three difficulties, as numbers | no |
| `game/js/world.js` | Draws land, plants, water, sky, weather and obstacles | yes |
| `game/js/animals.js` | Builds and moves the animal models | yes |
| `game/js/trials.js` | Draws challenges, special moves and the shield bubble | yes |
| `game/js/rider.js`, `cartoon.js` | The boy or girl, and the cartoon face from a photo | rider only |
| `game/js/map.js`, `chart.js` | The small lane map, and the large course map (M) | no |
| `game/js/sound.js` | All sounds except the voice, made in the browser. There are no sound files for them | no |
| `game/js/i18n.js`, `lang/fr.js`, `lang/ar.js` | The language in use, and the French and Egyptian Arabic texts | no |
| `game/js/lines.js` | The spoken messages (`CALLS`) and the cheers for each moment (`CHEERS`) | no |
| `game/js/names.js` | How a typed name is written for the voice of the device | no |
| `game/js/mine.js` | The player's own recordings: microphone, clean-up, and keeping them in the browser | no |
| `game/js/voice.js`, `game/voice` | Plays the recordings of the spoken lines, one file for each language | no |
| `game/js/story.js` | Story scenes, and Tumo's tips after a lost race | yes |
| `game/vendor` | Three.js 0.188, made smaller with esbuild (`esbuild three.core.js --minify`), nothing else changed | |
| `tests`, `tools` | Tests, the small web server, the README pictures, the recording of the voices | |

## How it fits together

```
 keys, mouse, touch                       levels.js   course.js
        |                                      \        /
        v                                       v      v
     main.js  -- input, press, 1/60 s -->  race.js <--> powers.js      the rules
        ^                                       |
        |<---------- events: heard(type, data) -+
        |
        +--> world.js, trials.js, animals.js    draw what the race says
        +--> sound.js                           plays the event
        +--> map.js, chart.js                   draw the maps
```

The important idea is that **the rules know nothing about the screen**. `Race` holds the whole state of a race in plain objects. Drawing reads that state and never changes it. This is why the tests can play hundreds of races in seconds, without a browser.

`main.js` has the loop. `frame()` measures the time and calls `tick(1/60)` as often as needed, then `draw(dt)` once. The rules always run in steps of 1/60 second, so a slow computer plays the same race as a fast one.

`state` in `main.js` says which screen is open: `choose`, `count` (3, 2, 1), `run`, `pause`, `settings`, `story` or `done`.

## Where things are: s, u and y

Rules never use the x, y and z of Three.js. They use the course:

- `s`: metres from the start of this part, along the path
- `u`: metres from the middle of the path, left is negative and right is positive. The path is about 10 m wide on each side
- `y`: height in metres

For the rules the course is always straight. The shape of the track only exists in the picture, see [The shape of the track](#the-shape-of-the-track). `course.js` gives:

| Function | Gives |
| --- | --- |
| `toWorld(s, u, y, out)` | the place in Three.js, for drawing (`z` is `-s`) |
| `land(s, u)` | height of the land without the stream and the gap |
| `ground(s, u)` | height of the ground |
| `surface(s, u, y)` | what an animal at height `y` stands on: `{ y, on }`, where `on` is a platform or null |
| `swims(s, u)`, `level(s, u)` | is there deep water, and how high is it |

A race has three parts of about 1,050 m (`ENDS`). Each part has its own course from its own seed. `race.part` is where the player is, and `race.items` holds the obstacles of that part. The land has the same shape in every level. Some places are fixed: water to swim from 146 to 246 (forest and lake), the stream at 459, the root tunnel from 528 to 598, the gap with vines at 690.

## The shape of the track

The world is built on a straight course: `x` is `u` and `z` is `-s`. `bend.js` changes the shader of every material, so that each corner of each model is moved to its real place just before it is drawn. The bend turns around the player (the anchor), and there nothing moves. So the rules, the obstacles and the models need not know about it.

- A shape in `TRACKS` is a list of `[metres, turn in degrees]`, together 1,030 m. A positive turn goes right. `loop: true` means that it ends where it starts, and its parts are called laps
- To add a shape, add it to `TRACKS` and give its name to a level as `track`. Leave at least 27 m radius in the corners, and more than 330 m before a track comes back to itself. `npm test -- tracks` checks it
- `aimBend(s, u, id)` sets the anchor, once for every picture
- `bend(v)` and `unbend(v)` move a place between the straight course and the picture. Use `bend` before `project(camera)`, and for the camera
- `onMap(s, u)` gives the place on the course map
- Near a sharp corner the land on the inside is pressed together, so that it never runs into itself
- A new material is bent without any work. Give it `userData.flat = true` if it must not be, such as the sky. A shader of your own must use `modelViewMatrix*vec4(position,1.)` or `viewMatrix*m`, because those are what `bend.js` replaces

## One step of a race

`race.step(dt, input, press)`

- `input`: what is held now: `fwd`, `back`, `left`, `right`, `duck`, and `sprint` (false, 1 fast, 2 very fast)
- `press`: what went down since the last step: `jump`, `slide`, `kick`, `grab`, `down`, `power`

In order, roughly:

1. `drops`, `dangers`, `springs`, `sweeps`: falling branches, snowballs, rolling fire, wind, avalanche, fountains, thin ice, swinging logs, whirlwinds, lightning, moving hoops
2. `powers.moves`: does the input ask for a special move? It takes the used keys away and returns the rest
3. `move`: speed, jump, gravity, ground, swimming, vines, tunnels
4. `powers.play`: the challenge that is on
5. `playerTouches`: food, shields and obstacles
6. for each rival `think` (which keys would it press?), then the same `move`
7. kicks, side missions, checkpoints, the finish

The player and the rivals are the same kind of object, made by `actor()`. Often used fields: `s`, `u`, `y`, `vs`, `vu`, `vy` (speeds), `grounded`, `on`, `swim`, `slide`, `duck`, `energy`, `safe` (seconds without harm), `stun`, `lives`, `shield`.

Three ways to hurt the player:

- `this.lose(20)`: points, 5 for the things along the sides. Every 50 lost take a life
- `this.knock(item)`: the item breaks, costs 20 points, and the player runs on
- `this.loseLife('Why it happened', always, item)`: a life. The first sentence is the reason, the second says what to do. A shield takes the hit first, unless `always` is true, as for falls and holes

Points come back with `this.gain(n)`: first what was lost (`owed`), then towards a new life (`points`). `clears` gives `CLEAR` points for each obstacle that the player jumps over or slides under. It looks at the moment the player passes the middle of the obstacle, and pays when the far side is reached without a touch. If you add an obstacle that can be jumped, add its type there.

Rivals run at `rise(r)` times their usual speed, from `RISE.from` at the start to `RISE.to` at the finish. The player's speed never changes by itself. In `think`, rivals often steer for an obstacle ahead and leap over it, and go around it only when the leap would be too short or something stands where they land.

The coat turns red with speed: `stand` in `main.js` sets `warm` of the model from `warmth(speed)` in `animals.js`, and `paint` mixes the red in on the graphics card.

## Events

The rules tell the rest of the game what happened with `this.emit(type, data)`. In `main.js`, `heard(type, data)` shows messages and sparks, and passes the event on to `sound.play`.

| Event | When |
| --- | --- |
| `jump`, `land`, `slide`, `step`, `splash`, `grab`, `release` | movement |
| `kick`, `kicked`, `snort`, `stumble` | kicks. `snort` warns before a rival kicks |
| `hurt`, `shield`, `respawn`, `debt` | a life lost, a shield used, back on the path, 50 points gone |
| `knock`, `burn`, `plant`, `soak`, `dunk` | points lost: `{ it, cost }` |
| `crack`, `thud`, `rolling`, `rumble`, `gust`, `avalanche` | falling, rolling, wind |
| `gurgle`, `gush`, `cracking`, `icebreak` | fountains and thin ice |
| `food`, `leaf`, `life` | eaten, shield found, life won with points |
| `clear` | an obstacle jumped over or slid under: `{ it, pts }` |
| `power`, `rivalMove`, `weary` | special move done, by a rival, not possible now |
| `trial`, `trialEnd`, `acorn`, `chip`, `puff` | challenges |
| `mission`, `missionEnd`, `checkpoint`, `part`, `finish`, `over` | progress |

An event without a sound or message is fine. Unknown types are ignored.

## Recipes

### Change or add a level

All levels are in the list `TEN` in `levels.js`. Values you leave out are 0 or 1.

| Value | Meaning |
| --- | --- |
| `scene` | `forest`, `lake`, `cliffs`, `snow` or `summit` |
| `track` | shape of the track, a name from `TRACKS` in `track.js` |
| `sides` | how many harmful things stand along the sides in each part. It goes up in every level. Which kinds: `SIDES` in `course.js` |
| `pace` | speed of the rivals. It goes up in every level |
| `gap` | distance between obstacles, smaller is harder |
| `grip` | how fast you can turn and stop, smaller is slippery |
| `holes`, `falls`, `balls`, `jets`, `thin` | how many holes, falling branches, snowballs, rows of fountains and sheets of thin ice in each part |
| `mud`, `traps` | more mud, share of obstacles that are traps |
| `rain`, `snow`, `storm`, `wind`, `gusts`, `view`, `look` | weather, sight and light |
| `odd`, `kinds` | how often a swinging log (`pend`) or a whirlwind (`twist`) stands in place of something across the path, and which of the two. Their movement is `SWEEP` in `course.js` |
| `bolts` | groups of three lightning strikes in each part |
| `sway`, `gates` | share of the fire hoops that move, and more of all gates |
| `near` | how many metres ahead of the player rivals begin to wait, 28 if not given. Smaller is easier |
| `avalanche` | true for an avalanche from behind |
| `rivals` | how many start |

Then run `node tests/levels.mjs mid`, which plays every level and prints how often a careful but imperfect player wins. The story ends with level 10, which is `STORY` in `levels.js`. The levels after it are extra: a scene comes before the first of them (`beyond`) and after the last (`crown`). To add one, add a line to `ALL` in `levels.js`, its texts in both languages, the recording of its name, and the columns of `#levels` in `index.html`. A rival leaves after every second level, so give two levels in a row the same number of `rivals`.

### Change how hard it is

`MODES` in `levels.js`. Lives, speed of the rivals (`pace`), number of dangers (`danger`), warning time (`warn`), points for a life (`goal`), and how often rivals use special moves (`moves`). `hard` is added to the difficulty of the challenges. The comments above the table explain each value.

### Add an animal

1. **Numbers.** Add a line to `ANIMALS` in `race.js`. Start from the values in `base` and change only what is special. `kind` names the model.
   ```js
   bruno: animal({ name: 'Bruno', kind: 'bear', sprint: 13.2, size: 1.2, food: ['fish', 'berry'], strength: 'Hard to push', why: 'To find a quiet cave' }),
   ```
   Add the id to `PLAYABLE`. The start screen makes its button from that list.
2. **Model.** Add `bear` to `KINDS` in `animals.js`: length, legs, the rings of the body, head, ears, tail and colours. Copy the animal that is closest. Details such as a mane or trunk are in `extras`. Rivals use the same model with less detail (`light: true`).
3. **Food.** Use one of the foods in `meals` in `world.js`, or add one there.
4. **Special move and two challenges.** See below. Every playable animal needs one move in `MOVES` and exactly two challenges in `TRIALS` with its `kind`.
5. **Sound of the special move.** `power` in `sound.js`.
6. **Check:** `node tests/trials.mjs`, `node tests/jumps.mjs`, `npm test -- new powers rider`.

### Add an obstacle

Thin ice (`thin`) is a good example to read, because it is small and touches every file.

1. **Place it.** In `makeItems` in `course.js`, push `{ type: 'thin', s, u, r }` into `items`. Do it near the end of the function, as the fountains do, so that older things keep their places. Use the helpers: `calm(s, u)` keeps out of fixed places, `landing(s, u, r)` keeps the landing after a jump free, and `far(s, list, d)` keeps a distance.
2. **How many.** Add a value to the levels, and pass it on in `this.recipe` in `race.js`.
3. **What it does.** A new method that `step` calls, such as `springs`. If the obstacle only stands there, add it to `touches` and `playerTouches`. Let rivals go around it in `think`, and the test player in `autopilot`.
4. **Draw it.** In `world.js`, `setRound` builds one group for each item, and `update` moves it. Make shapes and materials once and share them.
5. **Maps.** A mark in `map.js` and `chart.js`.
6. **Tell the player.** `NEWS` in `main.js` explains it the first time it comes near. `heard` shows what happened. Always add the short text for phones.
7. **Sound**, and **a test** in `tests/controls.mjs`.
8. **Check** `node tests/jumps.mjs`, `node tests/levels.mjs` and `npm test -- gates mouse powers tracks`.

### Add a special move

In `powers.js`:

1. Add the kind to `MOVES`: `name`, `short` (for the phone button), `how` (the combination), `brief`, `what`.
2. In `moves`, add when the combination asks for it (the object `asked`), and what it does. `up(vy, vs)` is a leap. Remove keys that you used from `rest`, or the animal also kicks or slides.
3. For something that lasts, use a timer on the player, like `p.charge`, and count it down at the top of `moves`.
4. Draw it in `update` in `trials.js`.

The move takes `PRICE` energy and rests `REST` seconds. Rivals have simpler moves, in `LIKE` and `rivalMove`.

### Add a challenge

A challenge is one entry in `TRIALS` in `powers.js`. The game finds a random free place for it, draws the violet flags, starts it when the player passes them, and gives a life for winning. Losing costs nothing.

```js
rails: { kind: 'giraffe', name: 'Field of low logs', len: 55,
  goal: 'Shown when it starts. Keys like {jump} are filled in',
  brief: 'Short text for phones',
  tip: null,                      // or a kind: the hint then names the special move
  make(t, k, r) { },              // put things on t. k: difficulty from 0 to about 1, r(): random number
  step(race, t, p, input, press, dt, was) { }, // true: won. A word such as 'logs': lost. false: goes on
  solve(race, t, p, i, press) { },  // how the test player does it: set i.aim (u to steer for), i.sprint, press.jump
},
```

`t.s` is where it starts and `t.len` how long it is, at most 60 m or so (see `SLOTS`). What you can put on `t` in `make`, and `play` then handles for you:

| Field | Meaning |
| --- | --- |
| `t.time` | seconds allowed |
| `t.walls` | walls across the path, with an opening (`gap`, `gw`) or with strength (`hp`) |
| `t.forms` | things to stand on: `ledge`, `beam`, `crown`, `rim`, `top`, `flow`, each with `a`, `b`, `u`, `w` and `rel: [height at a, height at b]` |
| `t.pool` | water to swim in |
| `t.pit` | a gap in the ground |
| `t.lane` | a narrow passage with a roof |
| `t.marks` | points to reach. Use `t.got` for the ones done, and `t.need` for how many are needed |
| `t.mates` | animals that take part, made with `mates([[kind, s, u, options]])` |
| `t.slow`, `t.hop` | makes the player slower, or changes the jump |

Optional functions: `power` (the special move was used), `kick`, and `after` (goes on after the end).

If you return a new word for losing, add its text to `FAIL` in `main.js`. `build` in `trials.js` already draws the fields above. Add what is new for yours.

Then run `node tests/trials.mjs yourId`. The test player tries it in every level at every difficulty and must win at least 27 of 30, or the test fails.

### Add a side mission

The two missions of each place are in `JOBS` in `course.js`. `job()` takes the points to reach and an `aim`: `collect`, `break` (kick), `carry`, `slide` or `wake` (grab). `runMissions` in `race.js` plays them, and `drawMissions` in `world.js` draws them. A rival does the same mission in `time` seconds, and the player must be faster. Check with `node tests/missions.mjs`.

### Add a key or a mouse action

Add a line to `ACTIONS` in `main.js`: id, name in Settings, first key. It then appears in Settings, can be changed, and is saved.

- If the race should know it, add it to `NOW` (once for each press) or read it from `held` in `tick`.
- If it acts on the page, like the screenshot, handle it in the `keydown` listener and in `mouseDo`.
- Players who saved their keys before get a free key for it through `newcomers`. Add the id there.
- For phones, add a button with `data-k="id"` in `index.html`, inside `.act`.

What the mouse does at first is in `MOUSE` and `ZOOM`, and the quick settings are in `PRESETS`.

### Add a sound

In `play` in `sound.js`, add a line for your event. Everything is made from two helpers:

```js
tone(fx, { from: 150, till: 55, peak: 0.45, fall: 0.18 })            // a note that slides from one pitch to another
hiss(fx, { from: 1900, till: 400, q: 0.8, peak: 0.35, fall: 0.2 })   // filtered noise: wind, water, steps, cracks
```

`fx` is for effects and `back` for the background. `t: now + 0.1` starts later. Multiply `peak` by `far` when it should be softer from far away.

### Add a theme

`THEMES` in `world.js`: name, sky, fog, light and the three colours of the button in Settings. For the panels on the screen, add `:root[data-look=yourId]` to the styles in `index.html`.

### Add a story scene

`scenes()` in `story.js` returns lists of shots. A shot has a place, a sky, the way of the camera (`cam`), what it looks at (`eye`), who speaks and what is said. `HOME` in `main.js` says which level the look of a place comes from.

### Add a text or a voice line

English is written in the code, and everything that a player reads goes through one of these from `i18n.js`:

- `T('Settings')` for a fixed text
- `` L`${n} levels won` `` for a text with values. Its name in the language files is `{0} levels won`
- texts in `index.html` are found and translated by themselves. Put `data-keep` on an element that must stay as it is

The rules (`race.js`, `powers.js`, `course.js`, `levels.js`) stay English. `main.js` translates what they say when it is shown. Then:

1. Add the English text with its translation to `lang/fr.js` and `lang/ar.js`. A value can be a function, for plurals and for words that change with the animal.
2. `node tests/texts.mjs` names every text that is missing in a language.
3. To have it spoken, add it to `CALLS` or to a moment of `CHEERS` in `lines.js`, and record it: English and French with `tools/voices.py`, Arabic with `tools/voices_ar.py`. The top of each file says how. The Arabic voice reads `tools/arabic.txt`, where every line is written with tashkeel, the way it sounds in Cairo. Write normal words: يَابْنِي, not stretched spellings. Record it again when the words change.

`volume.voice` is the level of the narration and `volume.speed` its speed, 0.7 to 1.5. `stretch` in `voice.js` changes the speed without changing the pitch. `speak(line)` says a line, `cheer('fast')` picks one of a moment. Cheers never cut off another message and are never shown as text. A line without a recording is read by the voice of the device, if it has one for the language.

The name of the rider is never recorded by the tools, because a player can type anything. `cheerLine` adds the line `{ id: 'name', name }` to every second cheer, and the voice of the device reads it: an English voice for Latin letters, an Arabic one for Arabic letters. Without an Arabic voice, `inLatin` (`names.js`) writes the name in Latin letters for the English one. Only voices that work on the device (`localService`) get a name, so it is not sent to a server.

A recording of the player (`mine.js`) comes before the recording of the game. `OWN` in `lines.js` lists the cheers that can be recorded. The recording of the name belongs to the name that was typed when it was made. The page needs the `microphone` capability on claude.ai; without it, the player can choose a sound file.

### Add a language

Add it to `LANGS` and `BOOKS` in `i18n.js`, write `lang/<code>.js`, add its button (`data-lang`) in `index.html` on the start screen and in Settings, and record `game/voice/<code>.mp3`. Add the code to `tests/texts.mjs`, `tests/controls.mjs` (group `lang`), `tools/lines.mjs` and `SPOKEN` in `tools/voices.py`.

## Saved data

`localStorage`, key `summit-run`:

```
rider   kind, name, colours, cartoon face
keys    action -> key          mouse   mouse action -> action
preset  mouse, keyboard, custom          own     your Custom keys and mouse
look, volume, lang, level, hard          best    stars     runs    best times     seen    story scenes
```

Reading and writing are inside `try`, because some browsers forbid it. The game then works without remembering.

The save file is made by `saveText` and read by `readSave`, which checks everything before anything changes. When you add a setting, make it optional in `readSave`, so that older files still load. The face is not in the file, on purpose.

On claude.ai the page saves files through `claude.use('downloads')`. Anywhere else it is an ordinary download. This is `keepFile`.

## Tests

| Test | What it checks | Run it after changing |
| --- | --- | --- |
| `node tests/texts.mjs` | every text has its French and Egyptian Arabic, every fixed line is recorded | any text |
| `node tests/jumps.mjs` | no jump lands on the next obstacle | `course.js`, jumps, speed |
| `node tests/trials.mjs [id]` | every challenge can be won | `powers.js`, movement |
| `node tests/missions.mjs` | every side mission can be won in time | `JOBS`, movement |
| `node tests/places.mjs` | hidden places can be reached, edges hold | the land |
| `node tests/levels.mjs [easy, mid or hard] [mistakes] [races]` | how hard each level is. Prints a table, for judging by eye | `levels.js`, `race.js` |
| `node tests/sim.mjs layouts` or `race` | many random courses, nobody gets stuck | `course.js`, `race.js` |
| `node tests/controls.mjs <group>` | real keys, mouse and fingers in Chrome | see below |

Groups in Chrome: `move`, `rules`, `finish`, `new`, `race`, `missions`, `settings`, `screen`, `levels`, `combos`, `sound`, `places`, `jobs`, `map`, `feel`, `story`, `sprint`, `touch`, `rider`, `files`, `gates` (fire, tunnels, dives, rolling things), `mouse` (mouse, fountains, thin ice), `powers`, `tracks` (special moves and challenges), `beyond` (the levels after the summit), `clear` (points for clean jumps and slides, rivals, red coats), `lang` (languages, right to left, recordings, cheers), `live` (real time and memory).

A test in Chrome stops the clock with `SummitRun.stop()`, presses a real key, and steps by hand:

```js
await go(); await put(20);                      // start a practice, go to metre 20
await down('a'); await step(4); a = await P();  // hold A, 4 steps, read the player
ok('The animal jumps', !a.grounded);
```

Run at most four groups at the same time. `live` measures speed, so run it alone.

## Speed and memory

- At most 300,000 triangles in one picture. `SummitRun.renderer.info.render.triangles` shows it.
- Repeated things (grass, trees, clods) are `InstancedMesh`. Far trees are flat cards.
- Share shapes and materials. Shapes that belong to one item are freed in `setRound`, unless they are in the set `shared`.
- Only things near the player throw a shadow.
- **Goal: the game adds at most 300 MB to an empty Chrome while playing.** Most of it is the picture itself, about 45 bytes for each point, so `PIXELS` in `main.js` stops it at full HD. A larger screen shows it enlarged.
- An element that covers the page takes the memory of a whole screen, even with `opacity: 0`. Hide it with `visibility: hidden` or `hidden` when it shows nothing. The red edges are drawn in WebGL for this reason (`edges` in `main.js`).
- `shadowMap` in `world.js` makes the shadow picture with 3 bytes for each point. Three.js would take 8.
- Use `many()` instead of `new THREE.InstancedMesh`, so that all of them share programs. `keepPrograms` keeps programs from one place to the next.
- Animal models that a race does not need are taken out of memory with `letGo` when it starts.
- A spoken line takes about 20 times more memory when it is ready to play. `voice.js` keeps the last 12.
- Phones start with `setQuality(1)`: smaller shadows, less grass. `slow` in `frame` lowers it further when pictures take too long.

## Things that surprise people

- **`PLATFORMS`, `LOOSE`, `scene` and `MISSIONS` in `course.js` belong to the course now in use.** Making a new `Race` sets them. Do not keep two races and step them in turn.
- **`race.items` changes** when the player comes to a new part, and for a moment while a rival in another part is stepped. Do not keep your own copy of the list.
- **`press` is only true for one step.** `slide` and `jump` are remembered for a moment (`wantSlide`, `wantJump`), so that pressing slightly early works.
- **The player jumps higher than the rivals.** Its gravity is lower. The number 21 against `G` is in `move`.
- **The order of random numbers matters.** A new `r()` in the middle of `makeItems` moves everything after it, for every seed.
- **A `ShaderMaterial` with fog** needs `#include <fog_pars_fragment>` and `#include <fog_fragment>`, and an `#include` must start on its own line.
- **Browsers play no sound before the first click or key.**
- **A left click waits 90 ms before it jumps,** so that dragging can still turn the view.
