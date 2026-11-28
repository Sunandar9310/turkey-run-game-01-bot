// The turkey: a bird that runs, jumps, slides, dashes and hides.
//
// The turkey's own x is free inside a band of the screen (the world scrolls
// past it), so dodging is a choice of where to stand as well as when to jump.
// y is physics: gravity pulls it back to the ground. Hiding only works inside
// a haystack the world offers; the world decides when a hide begins and ends.
import { FIELD, TURKEY } from './config.js';

export const TURKEY_GROUND_Y = FIELD.groundY - TURKEY.height;

export function createTurkey() {
  const turkey = {
    x: 340,
    y: TURKEY_GROUND_Y,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    onGround: true,
    sliding: false,
    slideTimer: 0,
    slideCooldown: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashing: false,
    hidden: false,
    invulnerable: 0,
    runCycle: 0,
    facing: 1,
  };

  function bodyHeight() {
    return turkey.sliding ? TURKEY.height * 0.55 : TURKEY.height;
  }

  return {
    state: turkey,

    reset() {
      turkey.x = 340;
      turkey.y = TURKEY_GROUND_Y;
      turkey.vy = 0;
      turkey.onGround = true;
      turkey.sliding = false;
      turkey.slideTimer = 0;
      turkey.slideCooldown = 0;
      turkey.dashTimer = 0;
      turkey.dashCooldown = 0;
      turkey.dashing = false;
      turkey.hidden = false;
      turkey.invulnerable = 0;
      turkey.runCycle = 0;
      turkey.facing = 1;
    },

    // The box the world collides with: lower when sliding, none when hidden.
    box() {
      if (turkey.hidden) return null;
      const height = bodyHeight();
      return {
        x: turkey.x,
        y: turkey.y + (TURKEY.height - height),
        width: turkey.width,
        height,
      };
    },

    // `move` is -1 / 0 / 1, `wantJump`, `wantSlide` and `wantDash` are presses
    // this step. Returns 'jump' | 'dash' | 'slide' when one starts, else null.
    step(dt, move, wantJump, wantSlide, wantDash) {
      if (turkey.hidden) return null;
      let started = null;

      if (turkey.invulnerable > 0) turkey.invulnerable -= dt;
      if (turkey.slideCooldown > 0) turkey.slideCooldown -= dt;
      if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;

      // Steering. The dash adds a burst on top of the run speed.
      const speed = TURKEY.runSpeed + (turkey.dashTimer > 0 ? TURKEY.dashSpeed : 0);
      if (move !== 0) turkey.facing = move;
      turkey.x = Math.min(
        TURKEY.maxX,
        Math.max(TURKEY.minX, turkey.x + move * speed * dt),
      );

      if (turkey.dashTimer > 0) {
        turkey.dashTimer -= dt;
        turkey.dashing = turkey.dashTimer > 0;
      } else if (wantDash && turkey.dashCooldown <= 0) {
        turkey.dashTimer = TURKEY.dashTime;
        turkey.dashCooldown = TURKEY.dashCooldown;
        turkey.dashing = true;
        started = 'dash';
      }

      // Sliding: hold the key and the turkey stays low until the key is let
      // go (or the slide's own limit runs out), so one long low stretch can
      // be slid through. Standing up again takes a beat.
      if (wantSlide && turkey.onGround && turkey.slideCooldown <= 0) {
        if (!turkey.sliding) {
          turkey.sliding = true;
          turkey.slideTimer = TURKEY.slideTime;
          started = 'slide';
        }
      } else if (turkey.sliding) {
        turkey.sliding = false;
        turkey.slideCooldown = TURKEY.slideCooldown;
      }
      if (turkey.sliding) {
        turkey.slideTimer -= dt;
        if (turkey.slideTimer <= 0 || !turkey.onGround) {
          turkey.sliding = false;
          turkey.slideCooldown = TURKEY.slideCooldown;
        }
      }

      if (wantJump && turkey.onGround) {
        turkey.vy = -TURKEY.jumpVelocity;
        turkey.onGround = false;
        turkey.sliding = false;
        started = started ?? 'jump';
      }
      if (!turkey.onGround) {
        turkey.vy += TURKEY.gravity * dt;
        turkey.y += turkey.vy * dt;
        if (turkey.y >= TURKEY_GROUND_Y) {
          turkey.y = TURKEY_GROUND_Y;
          turkey.vy = 0;
          turkey.onGround = true;
        }
      }

      turkey.runCycle += dt * (turkey.onGround ? 11 : 4);
      return started;
    },

    hide() {
      turkey.hidden = true;
      turkey.sliding = false;
      turkey.vy = 0;
    },

    emerge() {
      turkey.hidden = false;
    },

    hurt() {
      turkey.invulnerable = 1.6;
    },
  };
}
