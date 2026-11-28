// Obstacles and pickups: what the world throws at the turkey.
//
// Every obstacle is a plain object with a kind, an x in world pixels, and a
// `beat` telling the player how to get past it: jump it, slide under it, get
// out of its way, or hide from it. Pickups are corn (score), a golden feather
// (big score) and a slice of pumpkin pie (a life back). Spawning is weighted
// by stage, so the farmyard is fences and hay bales and the kitchen is ovens
// and falling carving knives.
import { FIELD, OBSTACLES, PICKUPS, SPAWN } from './config.js';
import { pickWeighted } from './random.js';

export const KIND_OBSTACLE = 'obstacle';
export const KIND_PICKUP = 'pickup';

const STAGE_TABLES = [
  // Farmyard: fences, hay bales, puddles, the odd haystack to hide in.
  [
    [5, 'fence'],
    [4, 'hayBale'],
    [2, 'puddle'],
    [1, 'haystack'],
  ],
  // Barn: tighter gaps, pitchforks, low beams to slide under.
  [
    [4, 'fence'],
    [4, 'hayBale'],
    [3, 'pitchfork'],
    [3, 'beam'],
    [1, 'puddle'],
    [1, 'haystack'],
  ],
  // Kitchen: ovens, rolling pins, hanging pans, and knives from above.
  [
    [4, 'oven'],
    [3, 'rollingPin'],
    [3, 'hangingPan'],
    [2, 'pitchfork'],
    [1, 'hayBale'],
  ],
];

function makeObstacle(kind, x) {
  const spec = OBSTACLES[kind];
  const obstacle = {
    kind: KIND_OBSTACLE,
    name: kind,
    x,
    width: spec.width,
    height: spec.height,
    beat: spec.beat,
    passed: false,
    // Falling knives start above the screen and drop onto a marked spot.
    falling: kind === 'knife',
    fallDelay: 0,
    vy: 0,
    y: 0,
    stuck: false,
    stuckTimer: 0,
    rollX: 0,
  };
  if (spec.hangY !== undefined) obstacle.y = FIELD.groundY - spec.hangY - spec.height;
  else if (kind === 'knife') obstacle.y = -spec.height;
  else obstacle.y = FIELD.groundY - spec.height;
  if (spec.rolls) obstacle.rollX = x;
  return obstacle;
}

function makePickup(kind, x, y) {
  const spec = PICKUPS[kind];
  return {
    kind: KIND_PICKUP,
    name: kind,
    x,
    y: y ?? FIELD.groundY - 130,
    width: spec.size,
    height: spec.size,
    points: spec.points,
    taken: false,
    bob: 0,
  };
}

export function createSpawner(random) {
  const spawner = {
    obstacleTimer: 1.2,
    cornTimer: 0.6,
    knifeTimer: 3.5,
    haystackTimer: SPAWN.haystackEvery,
    nextX: FIELD.width + 80,
  };

  // Where the next thing appears: just past the right edge, with a little
  // spread so two obstacles never stack on the same pixel.
  function spawnX() {
    return FIELD.width + 60 + random() * 120;
  }

  return {
    // Spawn whatever is due for `stage` (0, 1 or 2). New obstacles and
    // pickups are pushed onto the arrays the world owns.
    update(dt, stage, obstacles, pickups, distance) {
      spawner.obstacleTimer -= dt;
      if (spawner.obstacleTimer <= 0) {
        const kind = pickWeighted(random, STAGE_TABLES[stage]);
        obstacles.push(makeObstacle(kind, spawnX()));
        const gap = SPAWN.obstacleEvery[stage];
        spawner.obstacleTimer = gap + random() * SPAWN.obstacleJitter;
      }

      spawner.cornTimer -= dt;
      if (spawner.cornTimer <= 0) {
        const roll = random();
        const kind = roll < SPAWN.pieChance ? 'pie' : roll < SPAWN.pieChance + SPAWN.featherChance ? 'feather' : 'corn';
        // Corn sometimes hangs in an arc of three, over a fence or a bale.
        const count = kind === 'corn' && random() < 0.4 ? 3 : 1;
        const baseX = spawnX();
        for (let i = 0; i < count; i += 1) {
          pickups.push(makePickup(kind, baseX + i * 44, FIELD.groundY - 120 - (i === 1 ? 46 : 0)));
        }
        spawner.cornTimer = SPAWN.cornEvery + random() * SPAWN.cornJitter;
      }

      // Kitchen knives: a glint marks the spot, then the knife drops.
      if (stage === 2) {
        spawner.knifeTimer -= dt;
        if (spawner.knifeTimer <= 0) {
          // Pick a drop spot clear of the other obstacles, so the turkey
          // is never asked to dodge a knife and jump a fence at the same
          // instant. If no clear spot turns up, skip this knife.
          let x = null;
          for (let attempt = 0; attempt < 6 && x === null; attempt += 1) {
            const candidate = 200 + random() * (FIELD.width - 320);
            const clear = obstacles.every((o) => Math.abs(o.x + o.width / 2 - candidate) > 300);
            if (clear) x = candidate;
          }
          if (x !== null) {
            const knife = makeObstacle('knife', x);
            knife.fallDelay = 0.7;
            obstacles.push(knife);
          }
          spawner.knifeTimer = SPAWN.knifeEvery + random() * SPAWN.knifeJitter;
        }
      }

      // A haystack now and then in the first two stages: a hiding place.
      if (stage < 2) {
        spawner.haystackTimer -= dt;
        if (spawner.haystackTimer <= 0) {
          obstacles.push(makeObstacle('haystack', spawnX()));
          spawner.haystackTimer = SPAWN.haystackEvery + random() * 4;
        }
      }
    },

    reset() {
      spawner.obstacleTimer = 1.2;
      spawner.cornTimer = 0.6;
      spawner.knifeTimer = 3.5;
      spawner.haystackTimer = SPAWN.haystackEvery;
    },
  };
}

// Move every obstacle and pickup with the scroll. Falling knives drop once
// their warning is up; a stuck knife stays in the floor a while, then fades.
export function moveThings(dt, scroll, obstacles, pickups) {
  for (const obstacle of obstacles) {
    if (obstacle.falling) {
      if (obstacle.fallDelay > 0) {
        obstacle.fallDelay -= dt;
        obstacle.x -= scroll * dt * 0.25;
      } else {
        obstacle.vy += 2600 * dt;
        obstacle.y += obstacle.vy * dt;
        if (obstacle.y >= FIELD.groundY - obstacle.height) {
          obstacle.y = FIELD.groundY - obstacle.height;
          obstacle.falling = false;
          obstacle.stuck = true;
          obstacle.stuckTimer = 3;
        }
      }
    } else {
      obstacle.x -= scroll * dt;
      if (obstacle.name === 'rollingPin') obstacle.rollX -= scroll * dt * 1.6;
      if (obstacle.stuck) obstacle.stuckTimer -= dt;
    }
  }
  for (const pickup of pickups) {
    pickup.x -= scroll * dt;
    pickup.bob += dt * 4;
  }
}

// Drop anything that scrolled off the left edge.
export function pruneThings(obstacles, pickups) {
  for (let i = obstacles.length - 1; i >= 0; i -= 1) {
    const obstacle = obstacles[i];
    if (obstacle.x + obstacle.width < -80 || (obstacle.stuck && obstacle.stuckTimer <= 0)) obstacles.splice(i, 1);
  }
  for (let i = pickups.length - 1; i >= 0; i -= 1) {
    if (pickups[i].x + pickups[i].width < -80) pickups.splice(i, 1);
  }
}
