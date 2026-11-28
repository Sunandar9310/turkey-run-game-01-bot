// Keyboard and pointer input for Gobble Dash.
//
// Held keys steer the turkey (left / right / slide). One-shot presses — jump,
// dash, start, restart, pause — are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice.
// A pointer tap on the left or right half of the canvas steers; a tap in the
// middle jumps; the title and end screens take any tap as "start".
export const ACTION_JUMP = 1;
export const ACTION_DASH = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;

const LEFT_KEYS = new Set(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = new Set(['ArrowRight', 'KeyD']);
const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyF', 'KeyX']);
const CONFIRM_KEYS = new Set(['Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let sliding = false;
  let actions = 0;
  let pointerX = null;

  function pressJump() {
    actions |= ACTION_JUMP | ACTION_CONFIRM;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT_KEYS.has(event.code)) left = true;
    else if (RIGHT_KEYS.has(event.code)) right = true;
    else if (event.code === 'ArrowDown' || event.code === 'KeyS') sliding = true;
    else if (JUMP_KEYS.has(event.code)) {
      if (!event.repeat) pressJump();
    } else if (DASH_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DASH;
    } else if (CONFIRM_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE_KEYS.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    if (LEFT_KEYS.has(event.code)) left = false;
    else if (RIGHT_KEYS.has(event.code)) right = false;
    else if (event.code === 'ArrowDown' || event.code === 'KeyS') sliding = false;
  });

  // A key released while the tab is hidden never sends keyup: let go of
  // everything on blur so the turkey never runs off on its own.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    sliding = false;
    pointerX = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    pointerX = x;
    if (x < 0.35) left = true;
    else if (x > 0.65) right = true;
    else pressJump();
  });
  canvas.addEventListener('pointerup', () => {
    left = false;
    right = false;
    pointerX = null;
  });
  canvas.addEventListener('pointercancel', () => {
    left = false;
    right = false;
    pointerX = null;
  });

  return {
    // -1 for left, 1 for right, 0 for neither or both.
    steer() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    isSliding() {
      return sliding;
    },
    pointerSide() {
      return pointerX;
    },
    // The one-shot presses since the last call, as ACTION_* flags.
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
