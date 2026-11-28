// The world: the rules of Gobble Dash, with no drawing and no browser in
// it, so the same code runs the game on screen and in a headless test.
//
// The turkey runs right while the farm scrolls left. The farmer chases from
// behind, measured as a gap in pixels: hits and stumbles shrink it, corn and
// a good hiding place grow it, and the gap reaching zero means caught. The
// run crosses three stages — farmyard, barn, kitchen — and ends at the
// forest gate, 1400 metres out, where the turkey escapes.
import {
  ESCAPE_DISTANCE,
  FARMER,
  FIELD,
  LIVES,
  METRES_PER_PIXEL,
  SCORE,
  STAGES,
  STAGE_BONUS,
  STEP,
  TURKEY,
} from './config.js';
import { createRandom } from './random.js';
import { createTurkey } from './turkey.js';
import { createFarmer } from './farmer.js';
import { createSpawner, moveThings, pruneThings } from './obstacles.js';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_FEATHER = 4;
export const EVENT_PIE = 8;
export const EVENT_STAGE = 16;
export const EVENT_CAUGHT = 32;
export const EVENT_ESCAPED = 64;
export const EVENT_HIDE = 128;
export const EVENT_DASH = 256;
export const EVENT_STUMBLE = 512;
export const EVENT_SHOUT = 1024;

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const turkey = createTurkey();
  const farmer = createFarmer();
  const spawner = createSpawner(random);
  const obstacles = [];
  const pickups = [];

  const state = {
    score: 0,
    bonus: 0,
    lives: LIVES,
    distance: 0,
    gap: FARMER.startGap,
    stageIndex: 0,
    stageBanner: 0,
    elapsed: 0,
    shake: 0,
    outcome: null,
    best: 0,
    hideCooldown: 0,
  };

  function stageFor(distance) {
    let index = 0;
    for (let i = 0; i < STAGES.length; i += 1) {
      if (distance >= STAGES[i].start) index = i;
    }
    return index;
  }

  function scrollSpeed() {
    return STAGES[state.stageIndex].scroll;
  }

  function reset() {
    turkey.reset();
    farmer.reset();
    spawner.reset();
    obstacles.length = 0;
    pickups.length = 0;
    state.score = 0;
    state.bonus = 0;
    state.lives = LIVES;
    state.distance = 0;
    state.gap = FARMER.startGap;
    state.stageIndex = 0;
    state.stageBanner = 0;
    state.elapsed = 0;
    state.shake = 0;
    state.outcome = null;
    state.hideCooldown = 0;
  }

  // Try to hide: the turkey must be on the ground, holding slide, and
  // overlapping a haystack. Returns true when the hide begins.
  function tryHide(slideHeld) {
    if (!slideHeld || turkey.state.hidden || !turkey.state.onGround) return false;
    if (state.hideCooldown > 0) return false;
    const box = turkey.box();
    if (!box) return false;
    for (const obstacle of obstacles) {
      if (obstacle.name !== 'haystack' || obstacle.used) continue;
      if (boxesOverlap(box, obstacle)) {
        // Each haystack hides the turkey once: after popping out, the same
        // straw cannot swallow it again, or the run would stall forever.
        obstacle.used = true;
        turkey.hide();
        farmer.startSearch(obstacle.x + obstacle.width / 2);
        return true;
      }
    }
    return false;
  }

  function hitTurkey(obstacle) {
    if (turkey.state.invulnerable > 0 || turkey.state.hidden) return 0;
    state.lives -= 1;
    state.gap = Math.max(0, state.gap - FARMER.hitGapLoss);
    state.shake = 0.45;
    turkey.hurt();
    obstacle.passed = true;
    if (state.lives <= 0) {
      state.outcome = 'caught';
      return EVENT_HIT | EVENT_CAUGHT;
    }
    return EVENT_HIT;
  }

  function checkCollisions() {
    let events = 0;
    const box = turkey.box();
    if (!box) return events;
    for (let i = obstacles.length - 1; i >= 0; i -= 1) {
      const obstacle = obstacles[i];
      if (obstacle.name === 'haystack') continue;
      const obstacleBox = {
        x: obstacle.x + 4,
        y: obstacle.y,
        width: obstacle.width - 8,
        height: obstacle.height,
      };
      // A hanging obstacle only hits a turkey standing tall under it.
      if ((obstacle.name === 'beam' || obstacle.name === 'hangingPan') && turkey.state.sliding) continue;
      if (!boxesOverlap(box, obstacleBox)) continue;
      if (obstacle.name === 'puddle') {
        if (!obstacle.stumbled) {
          obstacle.stumbled = true;
          state.gap = Math.max(0, state.gap - FARMER.stumbleGapLoss);
          events |= EVENT_STUMBLE;
        }
        continue;
      }
      if (obstacle.falling) {
        // A knife still in the air only hurts on its way down.
        if (obstacle.vy <= 0) continue;
      }
      events |= hitTurkey(obstacle);
      obstacles.splice(i, 1);
      if (events & EVENT_CAUGHT) return events;
    }
    for (let i = pickups.length - 1; i >= 0; i -= 1) {
      const pickup = pickups[i];
      if (pickup.taken) continue;
      const pickupBox = { x: pickup.x, y: pickup.y, width: pickup.width, height: pickup.height };
      if (!boxesOverlap(box, pickupBox)) continue;
      pickup.taken = true;
      pickups.splice(i, 1);
      if (pickup.name === 'corn') {
        state.bonus += SCORE.corn;
        state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.cornGapGain);
        events |= EVENT_CORN;
      } else if (pickup.name === 'feather') {
        state.bonus += SCORE.feather;
        state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.featherGapGain);
        events |= EVENT_FEATHER;
      } else if (pickup.name === 'pie') {
        state.lives = Math.min(LIVES, state.lives + 1);
        events |= EVENT_PIE;
      }
    }
    return events;
  }

  // One fixed step. `input` is { move, jump, dash, slideHeld }. `ambient`
  // runs the world as a harmless backdrop (the title screen): it scrolls and
  // spawns, but nothing can hurt the turkey and nothing scores. Returns the
  // events of this step as bit flags.
  function step(dt, input, ambient = false) {
    if (state.outcome) return 0;
    let events = 0;
    state.elapsed += dt;
    if (state.stageBanner > 0) state.stageBanner -= dt;
    if (state.shake > 0) state.shake -= dt;

    const hidden = turkey.state.hidden;
    const scroll = hidden ? 0 : scrollSpeed();

    if (ambient) {
      state.distance += scroll * dt * METRES_PER_PIXEL;
      turkey.step(dt, 0, false, false, false);
      spawner.update(dt, state.stageIndex, obstacles, pickups, state.distance);
      moveThings(dt, scroll, obstacles, pickups);
      pruneThings(obstacles, pickups);
      return 0;
    }

    // The farmer's search ends when he gives up: the turkey slips out with
    // a bigger lead.
    const farmerEvent = farmer.step(dt, state.gap, turkey.state.x, hidden);
    if (farmerEvent === 'found' && hidden) {
      turkey.emerge();
      // Popping out takes a beat, and the turkey is briefly untouchable so
      // it cannot be hit by whatever was standing on the straw.
      turkey.state.invulnerable = 1.0;
      state.hideCooldown = 1.5;
      state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.hideGapGain);
      events |= EVENT_HIDE;
    } else if (farmerEvent === 'shout') {
      events |= EVENT_SHOUT;
    }

    if (!hidden) {
      state.distance += scroll * dt * METRES_PER_PIXEL;
      state.gap = Math.max(0, state.gap - FARMER.driftPerSecond * dt);
      if (state.hideCooldown > 0) state.hideCooldown -= dt;

      const started = turkey.step(dt, input.move, input.jump, input.slideHeld, input.dash);
      if (started === 'dash') {
        state.gap = Math.min(FARMER.maxGap, state.gap + TURKEY.dashGapGain);
        events |= EVENT_DASH;
      }
      if (tryHide(input.slideHeld)) events |= EVENT_HIDE;

      spawner.update(dt, state.stageIndex, obstacles, pickups, state.distance);
      moveThings(dt, scroll, obstacles, pickups);
      pruneThings(obstacles, pickups);

      // Dodged an obstacle cleanly: a couple of points for the nerve, and a
      // little more room from the farmer.
      const box = turkey.box();
      for (const obstacle of obstacles) {
        if (!obstacle.passed && box && obstacle.x + obstacle.width < box.x) {
          obstacle.passed = true;
          state.bonus += 2;
          state.gap = Math.min(FARMER.maxGap, state.gap + FARMER.dodgeGapGain);
        }
      }

      events |= checkCollisions();

      // Score ticks up with distance: one point a metre, plus every bonus.
      state.score = Math.floor(state.distance) * SCORE.metre + state.bonus;

      const nextStage = stageFor(state.distance);
      if (nextStage !== state.stageIndex) {
        state.stageIndex = nextStage;
        state.bonus += STAGE_BONUS;
        state.stageBanner = 2.4;
        events |= EVENT_STAGE;
      }
      // Recompute after any bonus, so the end screen shows the true score.
      state.score = Math.floor(state.distance) * SCORE.metre + state.bonus;
      if (state.distance >= ESCAPE_DISTANCE) {
        state.outcome = 'escaped';
        state.bonus += 500;
        events |= EVENT_ESCAPED;
        return events;
      }
      if (state.gap <= 0) {
        state.outcome = 'caught';
        events |= EVENT_CAUGHT;
        return events;
      }
    }

    return events;
  }

  reset();
  return {
    state,
    turkey,
    farmer,
    obstacles,
    pickups,
    reset,
    step,
    scrollSpeed,
    stageName() {
      return STAGES[state.stageIndex].name;
    },
  };
}

export { STEP };
