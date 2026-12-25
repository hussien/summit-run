// The ten levels and the three difficulties. Everything that makes a level harder is a number here.
// track: the shape of the path, see track.js
// sides: harmful things along the two sides of the path, for each part of the race
// gap: distance between obstacles (smaller is harder); pace: speed of the rivals, a little more in every level; jets: rows of fountains; thin: sheets of cracking ice (both for each part of the race); grip: how fast you can turn and stop.
const level = o => ({ gap: 1, holes: 0, falls: 0, mud: 1, pace: 1, grip: 1, rain: 0, snow: 0, wind: 0.3, storm: false, view: 1, look: null, rivals: 5, ...o });
const TEN = [
  level({ scene: 'forest', track: 'straight', sides: 14, name: 'Old Oak Path', news: 'Logs, fire hoops, rock tunnels, fountains, and fire and spikes along the sides', pace: 1, jets: 2 }),
  level({ scene: 'forest', track: 'curved', sides: 20, name: 'Rabbit Holes', news: 'New: holes in the ground. Go around or jump', holes: 7, gap: 0.97, pace: 1.01, jets: 2 }),
  level({ scene: 'lake', track: 'circle', sides: 26, name: 'Rain on the Lake', news: 'New: rain. The ground is slippery and there is more mud', holes: 5, mud: 1.8, rain: 0.7, grip: 0.72, view: 0.8, gap: 0.95, rivals: 4, pace: 1.02, jets: 3 }),
  level({ scene: 'lake', track: 'oval', sides: 32, name: 'Windy Shore', news: 'New: falling branches. Go around the red circle', falls: 9, wind: 0.8, holes: 4, gap: 0.93, rivals: 4, pace: 1.03, jets: 3 }),
  level({ scene: 'cliffs', track: 'zigzag', sides: 38, name: 'Thunder Cliffs', news: 'Heavy rain, lightning, falling rocks, and wind that pushes you', gusts: true, falls: 9, holes: 8, mud: 1.8, rain: 1, grip: 0.66, storm: true, wind: 0.9, view: 0.66, gap: 0.9, rivals: 3, pace: 1.04, jets: 3 }),
  level({ scene: 'cliffs', track: 'rectangle', sides: 44, name: 'Snow on the Edge', news: 'New: snow, and ice that cracks. Cross it fast, jump, or go around', gusts: true, snow: 0.55, grip: 0.5, holes: 6, falls: 3, view: 0.85, gap: 0.88, rivals: 3, pace: 1.05, jets: 1, thin: 2 }),
  level({ scene: 'snow', track: 'zigcircle', sides: 50, name: 'Snow Mountain', news: 'Snowballs roll across the path, and an avalanche comes from behind', snow: 0.8, grip: 0.45, holes: 9, falls: 2, balls: 6, avalanche: true, view: 0.75, gap: 0.83, rivals: 2, pace: 1.06, thin: 3 }),
  level({ scene: 'snow', track: 'ovalrect', sides: 56, name: 'Moonlit Chase', news: 'Snowballs and the avalanche again, now in the dark', look: 'night', snow: 0.25, grip: 0.6, falls: 6, holes: 7, balls: 8, avalanche: true, wind: 0.7, gap: 0.8, rivals: 2, pace: 1.07, thin: 3 }),
  level({ scene: 'summit', track: 'circurve', sides: 63, name: 'White Ridge', news: 'A snowstorm with gusts, and Brakk has set traps', snow: 1.3, grip: 0.42, gusts: true, traps: 0.35, holes: 8, falls: 8, wind: 1.2, view: 0.45, gap: 0.77, rivals: 1, pace: 1.09, jets: 1, thin: 3 }),
  level({ scene: 'summit', track: 'all', sides: 70, name: 'The Summit', news: 'Everything at once: storm, traps, falling rocks and Brakk', look: 'sunset', rain: 0.9, grip: 0.55, storm: true, gusts: true, traps: 0.5, holes: 11, falls: 12, mud: 1.6, wind: 1.2, view: 0.6, gap: 0.72, rivals: 1, pace: 1.1, jets: 3 }),
];
export const LEVELS = TEN.map((l, i) => ({ ...l, hard: i / 9 })); // hard: from 0 in the first level to 1 in the last
// goal: points that win a life; gates: how often a log or branch is a fire hoop, a fire curtain or a rock tunnel instead
// close: obstacles never stand closer than this, so a careful player always has room to land and act
// pace: how fast the rivals are, on top of the pace of the level
// ahead: metres still left to you when the branch lands
// warn: seconds between the crack and the fall of a branch; wait: how much rivals slow down when you are behind
// hard: added to how hard the challenges are; moves: least seconds between the special moves of a rival, 0 for never
export const MODES = {
  easy: { name: 'Easy', lives: 5, pace: 0.88, gap: 1.3, danger: 0.5, warn: 1.5, ahead: 20, safe: 4, cool: 10, wait: 0.7, spare: 3, goal: 50, gates: 0.45, hard: 0, moves: 0 },
  mid:  { name: 'Mid', lives: 4, pace: 1, gap: 1, danger: 1, warn: 1.1, ahead: 16, safe: 3, cool: 6, wait: 0.74, spare: 0, goal: 100, gates: 0.6, hard: 0.2, moves: 16 },
  hard: { name: 'Hard', lives: 3, pace: 1.06, gap: 0.85, danger: 1.35, warn: 0.8, ahead: 12, safe: 2, cool: 4, wait: 0.84, spare: -1.2, close: 0.76, goal: 150, gates: 0.7, hard: 0.4, moves: 11 },
};
