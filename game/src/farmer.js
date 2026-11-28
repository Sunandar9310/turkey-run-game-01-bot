// The farmer: the thing chasing the turkey.
//
// The farmer has three moods. He chases — running just behind the turkey,
// waving his fist when he gets close. He searches — when the turkey hides in
// a haystack he runs up to it, looks around, and scratches his head. And he
// gives up — after searching he storms back the way he came, which is what
// lets a hidden turkey slip away with a bigger lead.
//
// The farmer's displayed x chases a target each step (the turkey's x minus
// the gap, or the haystack while searching), so he runs smoothly instead of
// teleporting. The gap itself lives in the world; this file owns only his
// mood, his animation and where he stands.
import { FARMER } from './config.js';

export const MOOD_CHASE = 'chase';
export const MOOD_SEARCH = 'search';
export const MOOD_GIVE_UP = 'giveup';

export function createFarmer() {
  const farmer = {
    mood: MOOD_CHASE,
    moodTimer: 0,
    runCycle: 0,
    searchX: 0,
    displayX: -120,
    shoutTimer: 0,
  };

  return {
    state: farmer,

    reset() {
      farmer.mood = MOOD_CHASE;
      farmer.moodTimer = 0;
      farmer.runCycle = 0;
      farmer.searchX = 0;
      farmer.displayX = -120;
      farmer.shoutTimer = 0;
    },

    // Called when the turkey ducks into a haystack: run to it and search.
    startSearch(haystackX) {
      farmer.mood = MOOD_SEARCH;
      farmer.moodTimer = FARMER.searchSeconds;
      farmer.searchX = haystackX;
    },

    // Each step: advance the mood and walk toward the target spot. Returns
    // 'found' when the search ends and the farmer gives up, 'shout' when he
    // gets close enough to taunt the turkey.
    step(dt, gap, turkeyX, turkeyHidden) {
      farmer.runCycle += dt * 12;
      if (farmer.shoutTimer > 0) farmer.shoutTimer -= dt;

      let target = turkeyX - gap;
      let event = null;
      if (farmer.mood === MOOD_SEARCH) {
        target = farmer.searchX - 70;
        farmer.moodTimer -= dt;
        if (farmer.moodTimer <= 0) {
          farmer.mood = MOOD_GIVE_UP;
          farmer.moodTimer = 0.9;
          event = 'found';
        }
      } else if (farmer.mood === MOOD_GIVE_UP) {
        target = farmer.searchX - 70 - (0.9 - farmer.moodTimer) * 260;
        farmer.moodTimer -= dt;
        if (farmer.moodTimer <= 0) farmer.mood = MOOD_CHASE;
      } else if (!turkeyHidden && gap < FARMER.dangerGap && farmer.shoutTimer <= 0) {
        // Close enough to wave a fist and shout at the turkey.
        farmer.shoutTimer = 3;
        event = 'shout';
      }

      // Walk toward the target, fast enough to look like running.
      const maxStep = 720 * dt;
      const delta = target - farmer.displayX;
      farmer.displayX += Math.max(-maxStep, Math.min(maxStep, delta));
      return event;
    },

    screenX() {
      return farmer.displayX;
    },

    isDangerClose(gap) {
      return gap < FARMER.dangerGap && farmer.mood === MOOD_CHASE;
    },
  };
}
