
let bars = [];
let cellSize;
let lastGlobalEvent = 0;

// AUDIO
let windNoise;
let windFilter;
let windGain;
let audioStarted = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  angleMode(RADIANS);
  strokeCap(SQUARE);

  for (let i = 0; i < 16; i++) {
    bars.push({
      angle: random(TWO_PI),
      speed: random(-0.035, 0.035),
      targetSpeed: random(-0.035, 0.035),
      state: "moving",
      timer: random(30, 240),
      nextChange: random(60, 300),
      touchBoost: 0
    });
  }
}

function startAudio() {
  if (audioStarted) return;

  userStartAudio();

  windNoise = new p5.Noise("pink");
  windFilter = new p5.LowPass();
  windGain = new p5.Gain();

  windNoise.disconnect();
  windNoise.connect(windFilter);

  windFilter.disconnect();
  windFilter.connect(windGain);

  windGain.connect();

  windFilter.freq(280);
  windFilter.res(0.5);

  windGain.amp(0);

  windNoise.start();

  audioStarted = true;
}

function draw() {
  background(255);

  cellSize = min(width / 4, height / 4) * 0.78;

  let startX = (width - cellSize * 4) / 2;
  let startY = (height - cellSize * 4) / 2;

  let now = frameCount;

  let totalMotion = 0;
  let activeBars = 0;

  // GLOBAL RANDOM EVENTS
  if (now - lastGlobalEvent > random(100, 500)) {

    let event = floor(random(4));

    if (event === 0) {
      let commonSpeed = random(-0.06, 0.06);
      let count = floor(random(2, 9));
      let selected = shuffle([...Array(16).keys()]);

      for (let i = 0; i < count; i++) {
        bars[selected[i]].targetSpeed = commonSpeed;
      }
    }

    if (event === 1) {
      let count = floor(random(1, 7));
      let selected = shuffle([...Array(16).keys()]);

      for (let i = 0; i < count; i++) {
        bars[selected[i]].state = "stopping";
        bars[selected[i]].timer = random(40, 180);
      }
    }

    if (event === 2) {
      let count = floor(random(2, 8));
      let selected = shuffle([...Array(16).keys()]);

      for (let i = 0; i < count; i++) {
        bars[selected[i]].targetSpeed *= -1;
      }
    }

    if (event === 3) {
      let b = random(bars);
      b.targetSpeed = random(-0.12, 0.12);
    }

    lastGlobalEvent = now;
  }

  // 16 ROTATING BARS
  for (let i = 0; i < 16; i++) {

    let b = bars[i];

    let col = i % 4;
    let row = floor(i / 4);

    let x = startX + col * cellSize + cellSize / 2;
    let y = startY + row * cellSize + cellSize / 2;

    let d = dist(mouseX, mouseY, x, y);

    let isTouching = mouseIsPressed && d < cellSize * 0.75;
    let isHovering = d < cellSize * 0.55;

    b.timer--;
    b.nextChange--;

    if (b.state === "moving" && b.timer <= 0) {
      b.state = "stopping";
      b.timer = random(20, 180);
    }

    else if (b.state === "stopping") {

      b.speed *= 0.92;

      if (b.timer <= 0) {
        b.state = "moving";
        b.targetSpeed = random(-0.09, 0.09);
        b.timer = random(60, 300);
      }
    }

    if (b.state === "moving") {
      b.speed = lerp(b.speed, b.targetSpeed, 0.025);
    }

    if (b.nextChange <= 0) {
      b.targetSpeed = random(-0.1, 0.1);
      b.nextChange = random(50, 400);

      if (random() < 0.18) {
        b.state = "stopping";
        b.timer = random(30, 160);
      }
    }

    // TOUCH RESPONSE
    if (isTouching) {

      let direction =
        (mouseX - pmouseX) +
        (mouseY - pmouseY);

      if (abs(direction) < 0.5) {
        direction = random([-1, 1]);
      }

      b.touchBoost += direction * 0.008;
      b.touchBoost = constrain(b.touchBoost, -0.18, 0.18);
    }

    else if (isHovering) {
      b.targetSpeed += random(-0.002, 0.002);
    }

    b.touchBoost *= 0.97;

    let actualSpeed = b.speed + b.touchBoost;

    b.angle += actualSpeed;

    // MOTION ANALYSIS
    let motion = abs(actualSpeed);

    totalMotion += motion;

    if (motion > 0.008) {
      activeBars++;
    }

    // DRAW
    push();

    translate(x, y);
    rotate(b.angle);

    stroke(0);
    strokeWeight(20);

    line(
      -cellSize * 0.32,
      0,
       cellSize * 0.32,
      0
    );

    pop();
  }

  // WIND SOUND CONTROL
  if (audioStarted) {

    let motion = constrain(totalMotion / 0.85, 0, 1);

    let density = activeBars / 16;

    // Combine speed and number of moving bars
    let windStrength =
      motion * 0.65 +
      density * 0.35;

    windStrength = constrain(windStrength, 0, 1);

    // Quiet natural wind
    let volume = windStrength * 0.12;

    // Keep the sound low and soft
    let frequency = map(
      windStrength,
      0,
      1,
      180,
      450
    );

    // Smooth fade in / fade out
    windGain.amp(volume, 0.5);

    windFilter.freq(frequency, 0.5);
  }
}

// MOUSE
function mousePressed() {
  startAudio();
  activateBars(mouseX, mouseY);
  return false;
}

// TOUCH
function touchStarted() {
  startAudio();
  activateBars(mouseX, mouseY);
  return false;
}

// ACTIVATE BARS
function activateBars(px, py) {

  let startX = (width - cellSize * 4) / 2;
  let startY = (height - cellSize * 4) / 2;

  for (let i = 0; i < 16; i++) {

    let col = i % 4;
    let row = floor(i / 4);

    let x = startX + col * cellSize + cellSize / 2;
    let y = startY + row * cellSize + cellSize / 2;

    let d = dist(px, py, x, y);

    if (d < cellSize * 0.75) {

      let b = bars[i];

      b.state = "moving";
      b.timer = random(100, 300);

      b.targetSpeed =
        random([-1, 1]) * random(0.06, 0.16);

      b.touchBoost = random([-1, 1]) * 0.12;
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
