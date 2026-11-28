// Boot and the one loop of Gobble Dash.
//
// Input is read every frame; the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints
// what is there. The game moves between five screens: title, play, paused,
// caught and escaped.
//
// ?seed=N fixes the farm's random rolls. ?shot=start|play|kitchen|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createSound } from './audio.js';
import { createWorld, EVENT_CAUGHT, EVENT_CORN, EVENT_DASH, EVENT_ESCAPED, EVENT_FEATHER, EVENT_HIDE, EVENT_HIT, EVENT_PIE, EVENT_SHOUT, EVENT_STAGE, EVENT_STUMBLE } from './world.js';
import { ACTION_CONFIRM, ACTION_DASH, ACTION_JUMP, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

// The longest frame the loop catches up on; a longer stall (a hidden tab) is
// dropped, not replayed.
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const sound = createSound();

// The canvas's backing store is its CSS size times the device pixel ratio,
// so the game is crisp on a retina screen and exactly 1280x720 on a plain
// one. Without this the canvas stays at its 300x150 default and the game
// paints into a corner of it.
function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
  const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
}
resize();
window.addEventListener('resize', resize);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts one visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen
  // changes and each hit.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    sound.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    sound.gobble();
    announce(`Playing. ${LIVES} lives. Outrun the farmer!`);
  }

  function endGame(escaped) {
    screen = escaped ? SCREEN_ESCAPED : SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (escaped) sound.escaped();
    else sound.caught();
    announce(
      escaped
        ? `Escaped! Score ${world.state.score}. Best ${best}.`
        : `Caught. Score ${world.state.score}. Best ${best}.`,
    );
  }

  function react(events) {
    if (events & EVENT_HIT) {
      sound.hit();
      announce(world.state.lives === 1 ? 'Hit! One life left.' : `Hit! ${world.state.lives} lives left.`);
    }
    if (events & EVENT_CORN) sound.corn();
    if (events & EVENT_FEATHER) sound.feather();
    if (events & EVENT_PIE) sound.pie();
    if (events & EVENT_STAGE) {
      sound.stage();
      announce(`Now entering the ${world.stageName()}.`);
    }
    if (events & EVENT_SHOUT) sound.farmerShout();
    if (events & EVENT_STUMBLE) sound.stumble();
    if (events & EVENT_HIDE) announce('Hidden in the haystack. The farmer is searching…');
    if (events & EVENT_DASH) sound.dash();
    if (events & EVENT_ESCAPED) endGame(true);
    else if (events & EVENT_CAUGHT) endGame(false);
  }

  function step() {
    const actions = input.takeActions();
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM | ACTION_JUMP)) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_ESCAPED) {
      if (actions & (ACTION_CONFIRM | ACTION_JUMP)) startGame();
      // The world scrolls behind the menu, but nothing can hurt the turkey.
      world.step(STEP, { move: 0, jump: false, dash: false, slideHeld: false }, true);
      return;
    }
    const wasGrounded = world.turkey.state.onGround;
    const wasSliding = world.turkey.state.sliding;
    const events = world.step(STEP, {
      move: input.steer(),
      jump: Boolean(actions & ACTION_JUMP),
      dash: Boolean(actions & ACTION_DASH),
      slideHeld: input.isSliding(),
    });
    if (actions & ACTION_JUMP && wasGrounded) sound.jump();
    if (world.turkey.state.sliding && !wasSliding) sound.slide();
    react(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (screen === SCREEN_PLAY || screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_ESCAPED) {
      while (accumulator >= STEP && screen !== SCREEN_PAUSED) {
        step();
        accumulator -= STEP;
        if (screen === SCREEN_PAUSED) break;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer
  // catch the turkey unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Dash. Press Space or click to run from the farmer.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
