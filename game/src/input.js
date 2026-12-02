// Keyboard and mouse input, read once per frame.
// Keys are held-state; pressedKeys fires once per physical press (edge trigger)
// so Space / R / P / M never repeat while held down.

export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    mouseDown: false,
    mouseX: 0,
    mouseY: 0,
    mouseSeen: false, // true once the pointer has moved over the canvas
    pressedKeys: new Set(), // edge-triggered keys, drained by consumePressedKey
    anyKeyPressed: false,
  };

  const KEY_MAP = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.pressedKeys.add(event.code);
    input.anyKeyPressed = true;
    const field = KEY_MAP[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
    }
    if (event.code === 'Space') event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    const field = KEY_MAP[event.code];
    if (field) input[field] = false;
  });

  window.addEventListener('blur', () => {
    input.left = input.right = input.up = input.down = false;
    input.mouseDown = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseSeen = true;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = canvasPoint(event);
    input.mouseX = point.x;
    input.mouseY = point.y;
    input.mouseSeen = true;
    input.mouseDown = true;
    input.anyKeyPressed = true;
  });

  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });

  return input;
}

// True once if the key was pressed since the last frame; drains the press.
export function consumePressedKey(input, code) {
  if (input.pressedKeys.has(code)) {
    input.pressedKeys.delete(code);
    return true;
  }
  return false;
}

export function endFrameInput(input) {
  input.pressedKeys.clear();
  input.anyKeyPressed = false;
}
