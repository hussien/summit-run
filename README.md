# Summit Run

A 3D animal race in the browser. Highwood is running out of water, and the animals race up the mountain to choose the new Keeper of the spring. Pick one of ten animals, run through forest, lake, cliffs, snow and summit, and do not come in last.

![The start screen: pick an animal, a level and how hard it is](docs/images/start.jpg)

Made with plain JavaScript and [Three.js](https://threejs.org). There is nothing to build. It runs on computers and on Android phones, in **English, Egyptian Arabic and French**, with spoken messages in all three.

**Author:** Hussein Abdallah

## Start the game

You need [Node.js](https://nodejs.org) 20 or newer, only to serve the files.

```
npm start
```

Then open http://localhost:8080. Any other web server that serves the `game` folder works too. Opening `index.html` straight from the disk does not work, because browsers do not load JavaScript modules that way.

## How to play

![Five rivals at the start of the race](docs/images/forest.jpg)

Reach the finish before the last rival. A race has three parts, joined by caves, and takes at least three minutes. After every second level the slowest rival leaves the race.

The rivals start slower and get faster all the way to the finish. They jump, slide and run through the same obstacles as you. Your own speed is only up to you. The faster an animal runs, the redder its coat.

### The fifteen tracks

![The course map of level 3, a circle](docs/images/track.jpg)

Every level has a track of its own shape, and the start screen shows it.

| Level | Track | Level | Track |
| --- | --- | --- | --- |
| 1 | Straight | 6 | Rectangle, three laps |
| 2 | Curved | 7 | Zigzag and circle |
| 3 | Circle, three laps | 8 | Oval and rectangle |
| 4 | Oval, three laps | 9 | Circle, rectangle and curves |
| 5 | Zigzag | 10 | Zigzag, oval, rectangle and circle |

### Beyond the summit

The story ends with level 10. Five harder races wait after it, each with a danger of its own. A hit costs 20 points.

| Level | Track | New danger |
| --- | --- | --- |
| 11 Swinging Woods | Hairpin bends | Heavy logs swing across the path. Pass just behind them |
| 12 Lightning Lake | Figure eight, three laps | Lightning aims at you three times in a row. Leave the bright circle, then keep off the fire it leaves |
| 13 Dancing Fire | Four-leaf clover, three laps | The fire hoops move from side to side |
| 14 Whirlwind Pass | Bends that get tighter | Whirlwinds wander over the path and throw you up |
| 15 Crown of Highwood | Hairpins, clover and circle | All of them, at night |

### Controls on a computer

| Action | Key | Mouse |
| --- | --- | --- |
| Run, stop, left, right | Arrow keys (W also runs) | |
| Jump | A or Space | Left click |
| Slide | X | Right click |
| Sprint: fast, very fast, off | S or Left Shift | Wheel forward speeds up, wheel backward slows down |
| Special move of your animal | Q | Double left click |
| Kick (add a direction to kick left, right or back) | F | Double right click |
| Move down, dive in water | Z | |
| Grab a vine, let go | E | |
| Look around | | Drag with the left button |
| Zoom | + and − | Ctrl with the wheel, or the slider on the right |
| Course map, pause, full screen | M, P, G | |
| Screenshot, sound on or off | C, N | |

Settings, Controls has three quick settings: **Mouse and keyboard**, **Keyboard** and **Custom**. You can change every key and every mouse action, and your own choices are kept under Custom.

![The controls in Settings](docs/images/settings.jpg)

Keys work together. Sprint and jump gives the longest leap, sprint and slide a long slide, and a kick while sliding trips a rival.

### Controls on a phone

Hold the stick on the left to run and steer. The buttons on the right do the rest, and the violet one is the special move. Drag to look around, and pinch to zoom.

![The game on a phone](docs/images/phone.jpg)

### Points and lives

- Every life holds 50 points. Each 50 points you lose cost a life, with a red flash. At 0 points the level is lost.
- Fire, rolling snow, falling branches, fountains and broken ice cost 20 points per hit. Thorns and toadstools cost 5.
- Fires, sharp rocks, stakes, thorns, ice and iron spikes stand along both sides of the path, more of them in every level. Each hit costs 5 points.
- Holes, traps, rivals' kicks, falls, and running into a log, branch or rock cost a life.
- Every obstacle you cross cleanly with a jump or a slide gives 10 points, once for each obstacle: logs, roots, branches, fire curtains, rocks, stumps, holes, plants, thin ice, rolling fire, and the harmful things along the sides. They first fill up the points you lost, and the rest are bonus points.
- Food gives bonus points too. 50 bonus points (easy), 100 (mid) or 150 (hard) win a new life.
- Side missions at the blue lights and the violet challenges of your animal also win a life.
- A leaf gives a shield against one hit. While you have it, a blue bubble is around your animal.

### What is in your way

| | |
| --- | --- |
| ![A fire hoop](docs/images/hoop.jpg) | ![A fountain bursts out of the ground](docs/images/fountain.jpg) |
| **Fire hoop:** too high to jump. Run through the hoop. Slide under a fire curtain, and run through rock tunnels. | **Fountains:** the water bubbles first, then bursts up. Pass when it is still, or go around. |
| ![Thin ice on the snow mountain](docs/images/ice.jpg) | ![The treetops challenge](docs/images/treetops.jpg) |
| **Thin ice:** it cracks when you step on it. Sprint, jump, or go around. | **Challenges:** violet flags mark the start. Every animal has two of its own. |
| ![A fire beside the path](docs/images/sides.jpg) | |
| **Sides of the path:** fire and sharp things. Stay on the path, or jump over them. | |

The small map at the top right shows what comes next: orange means jump, blue slide, red avoid and green go. Red triangles are the things along the sides.

### The animals

A special move takes 25 energy. The Special key does it, and so does the combination in the table.

| Animal | Special move | Combination | Challenges |
| --- | --- | --- | --- |
| Rusk the fox | Zigzag dash | Slide, then left or right | Thorn maze, Collapsing burrow |
| Nilo the otter | Torpedo roll | Move down and slide, in water | Against the current, Waterfall ride |
| Pira the goat | Wall bounce | Jump, and jump again near a rock, log or tree | Cliff ledges, Beam in the wind |
| Tiko the monkey | Vine chain | Jump, then grab with left or right | Treetops, Swinging fruit |
| Roan the horse | Gallop leap | Very fast sprint and jump | Wide canyon, Stampede |
| Kesh the tiger | Pounce | Hold move down, then jump | Sleeping guards, Catch the thief |
| Oren the lion | Roar | Move down and kick | Hyena pack, Hold the hilltop |
| Moke the donkey | Double back kick | Stop and kick | Break the rock wall, Cart up the slope |
| Tembo the elephant | Charge | Sprint and kick | Clear the road, Put out the fires |
| Twiga the giraffe | Neck sweep | Grab and kick | Fruit of the tall trees, Field of low logs |

### Languages and voice

Choose English, عربي (Egyptian Arabic) or Français at the top of the start screen or in Settings. The first time, the game uses the language of your browser. In Arabic the whole page runs from right to left.

A voice says the race messages, the story, and cheers you on: when you sprint, pass a rival, come near a hole or an edge, win or lose. Settings, Sound has two sliders for this narration: its level and its speed.

If your rider has a name, every second cheer calls it: "Good! Hussein!", "أيوه يا معلم! حسين!". Type any name, in Latin or Arabic letters. The voice of your device reads it.

You can also use your own voice. On the Rider screen or in Settings, Sound, choose "Record with your voice" and record the name and ten cheers, in English, Arabic and French. The game then plays your recordings. They stay in your browser and are never sent. Where the microphone is not available, you can choose a sound file.

### More

- Fifteen levels, each on easy, mid and hard. Rivals get faster with every level and every difficulty.
- **Practise alone** runs a course without rivals, and lives do not count.
- **Add a rider** puts a boy or girl on your animal, with a name and a cartoon face made from a photo. The photo is worked on inside your browser. It is never sent or stored.
- Settings, Save file writes your settings, levels won, stars and best times to a file, and loads them again.

## For developers

- [Developer guide](docs/DEVELOPERS.md): how the code works, and how to add an animal, a level, an obstacle, a challenge or a special move
- [Contributing](CONTRIBUTING.md): how to propose a change

## License

No license has been chosen for the game yet, so all rights stay with the author. `game/vendor` holds Three.js, which has the [MIT license](game/vendor/LICENSE). The voices are computer-made: English and French with [Supertonic 3](https://github.com/supertone-inc/supertonic) through [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx), Egyptian Arabic with [VoiceTut](https://github.com/MohammedAly22/VoiceTuT-TTS).
