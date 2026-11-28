// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays
// the real rules forward from a fresh world, steered by a simple autopilot,
// so the frame is what a real game looks like and the same seed always gives
// the same frame.
//
// The autopilot is a hurried player with good reflexes: it jumps the fence
// in front of it, slides under the beam, steps away from a falling knife's
// mark, and dashes when the farmer gets close. The end scene's pilot is a
// different bird entirely — it never moves at all, so the farmer catches it.
import { FIELD, STEP, TURKEY } from './config.js';
import { EVENT_CAUGHT, EVENT_ESCAPED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 16;
const KITCHEN_DISTANCE = 1020;
const KITCHEN_EXTRA_SECONDS = 4;
const END_LIMIT_SECONDS = 300;

/** The nearest ground obstacle the turkey is about to run into, if any. */
function autopilot(state, obstacles, turkey) {
  const box = turkey.box();
  if (!box) return { move: 0, jump: false, dash: false, slideHeld: false };
  const turkeyCentre = box.x + box.width / 2;
  const ground = FIELD.groundY;

  // A falling knife: step away from its mark while it is still warning.
  // Once the knife is actually falling, the turkey is committed to whatever
  // it was doing — the warning is the moment to move. The zone is tight:
  // a knife only hurts if it lands on the turkey, so a near miss is not
  // worth standing up from a slide under a beam.
  for (const obstacle of obstacles) {
    if (obstacle.name !== 'knife' || !obstacle.falling) continue;
    if (turkey.state.sliding) continue;
    if (obstacle.fallDelay > 0 && Math.abs(obstacle.x + 13 - turkeyCentre) < 70) {
      const away = obstacle.x + 13 < turkeyCentre ? 1 : -1;
      return { move: away, jump: false, dash: false, slideHeld: false };
    }
  }

  // The nearest thing in the turkey's path, by how far ahead it is.
  let nearest = null;
  let nearestGap = Infinity;
  for (const obstacle of obstacles) {
    if (obstacle.name === 'haystack' || obstacle.name === 'puddle') continue;
    if (obstacle.falling) continue;
    // Still a threat while any part of it overlaps the turkey: it only
    // stops mattering once its back edge has passed the turkey's back edge.
    if (obstacle.x + obstacle.width < box.x) continue;
    const gap = obstacle.x - (box.x + box.width);
    if (gap > 320) continue;
    if (gap < nearestGap) {
      nearestGap = gap;
      nearest = obstacle;
    }
  }

  // Dash when the farmer is breathing down the turkey's neck.
  const dash = state.gap < 170 && turkey.state.dashCooldown <= 0;

  if (nearest) {
    if (nearest.beat === 'slide') {
      // Slide under it and stay low until it has passed.
      if (nearestGap < 200) return { move: 0, jump: false, dash, slideHeld: true };
      return { move: 0, jump: false, dash, slideHeld: false };
    }
    // Jump it late: the turkey must still be high while the obstacle passes
    // underneath. Wide obstacles (the oven) need the jump a little sooner.
    const jumpGap = nearest.width > 90 ? 120 : 60;
    if (turkey.state.onGround && nearestGap < jumpGap) {
      return { move: 0, jump: true, dash, slideHeld: false };
    }
    return { move: 0, jump: false, dash, slideHeld: false };
  }

  // Nothing ahead: stand still and let the farm come to the turkey.
  return { move: 0, jump: false, dash, slideHeld: false };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any name other than play, kitchen or end is the
 * title scene.
 */
export function stageShot(name, world) {
  world.reset();
  const steps = (seconds) => Math.floor(seconds / STEP);

  if (name !== 'play' && name !== 'kitchen' && name !== 'end') {
    for (let i = 0; i < steps(START_SECONDS); i += 1) {
      // The title's backdrop: the world scrolls, nothing can hurt the turkey.
      world.step(STEP, { move: 0, jump: false, dash: false, slideHeld: false }, true);
    }
    // Pose the pair for the title: the turkey mid-field, the farmer lurking
    // at the left edge, mid-stride.
    world.turkey.state.x = 760;
    world.farmer.state.displayX = 110;
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'end') {
    for (let i = 0; i < steps(END_LIMIT_SECONDS); i += 1) {
      const events = world.step(STEP, { move: 0, jump: false, dash: false, slideHeld: false });
      if (events & EVENT_CAUGHT) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }

  if (name === 'kitchen') {
    let index = 0;
    while (world.state.distance < KITCHEN_DISTANCE && index < steps(END_LIMIT_SECONDS)) {
      world.step(STEP, autopilot(world.state, world.obstacles, world.turkey));
      index += 1;
    }
    for (let i = 0; i < steps(KITCHEN_EXTRA_SECONDS); i += 1) {
      const events = world.step(STEP, autopilot(world.state, world.obstacles, world.turkey));
      if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
    }
    return { screen: world.state.outcome === 'escaped' ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }

  for (let i = 0; i < steps(PLAY_SECONDS); i += 1) {
    const events = world.step(STEP, autopilot(world.state, world.obstacles, world.turkey));
    if (events & (EVENT_CAUGHT | EVENT_ESCAPED)) break;
  }
  return { screen: SCREEN_PLAY, best: world.state.score };
}

export { autopilot, TURKEY };
