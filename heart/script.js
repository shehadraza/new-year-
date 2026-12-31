
const video = document.getElementById("backgroundVideo");
const canvas = document.getElementById("fireworks");
const ctx = canvas.getContext("2d");

const startScreen = document.getElementById("startScreen");
const startButton = document.getElementById("startButton");
const soundButton = document.getElementById("soundButton");
const soundText = document.getElementById("soundText");
const soundIcon = document.getElementById("soundIcon");
const fullscreenButton = document.getElementById("fullscreenButton");

let W = 0;
let H = 0;
let dpr = 1;

let particles = [];
let rockets = [];
let audioContext = null;

let soundEnabled = true;
let running = false;
let lastLaunch = 0;

// Canvas setup
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);

  W = window.innerWidth;
  H = window.innerHeight;

  canvas.width = W * dpr;
  canvas.height = H * dpr;

  canvas.style.width = W + "px";
  canvas.style.height = H + "px";

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resize);
resize();

// Random values
function random(min, max) {
  return Math.random() * (max - min) + min;
}

// Firework colors
const colors = [
  [255, 220, 140],
  [255, 170, 80],
  [255, 90, 100],
  [255, 255, 230],
  [130, 190, 255],
  [255, 120, 190],
  [180, 140, 255]
];

// Audio setup
function initAudio() {
  if (!audioContext) {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    audioContext = new AudioContextClass();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }
}

// Firework launch sound
function launchSound() {
  if (!soundEnabled || !audioContext) return;

  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();

  osc.type = "sine";

  osc.frequency.setValueAtTime(
    120,
    audioContext.currentTime
  );

  osc.frequency.exponentialRampToValueAtTime(
    650,
    audioContext.currentTime + 0.5
  );

  gain.gain.setValueAtTime(
    0.0001,
    audioContext.currentTime
  );

  gain.gain.exponentialRampToValueAtTime(
    0.12,
    audioContext.currentTime + 0.1
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    audioContext.currentTime + 0.6
  );

  osc.connect(gain);
  gain.connect(audioContext.destination);

  osc.start();
  osc.stop(audioContext.currentTime + 0.65);
}

// Firework explosion sound
function explosionSound() {
  if (!soundEnabled || !audioContext) return;

  const duration = 1.3;
  const length = Math.floor(
    audioContext.sampleRate * duration
  );

  const buffer = audioContext.createBuffer(
    1,
    length,
    audioContext.sampleRate
  );

  const data = buffer.getChannelData(0);

  for (let i = 0; i < length; i++) {
    const fade = Math.pow(1 - i / length, 2.5);
    data[i] = (Math.random() * 2 - 1) * fade;
  }

  const source = audioContext.createBufferSource();
  const filter = audioContext.createBiquadFilter();
  const gain = audioContext.createGain();

  source.buffer = buffer;

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(
    1800,
    audioContext.currentTime
  );

  filter.frequency.exponentialRampToValueAtTime(
    180,
    audioContext.currentTime + duration
  );

  gain.gain.setValueAtTime(
    0.0001,
    audioContext.currentTime
  );

  gain.gain.exponentialRampToValueAtTime(
    0.65,
    audioContext.currentTime + 0.04
  );

  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    audioContext.currentTime + duration
  );

  source.connect(filter);
  filter.connect(gain);
  gain.connect(audioContext.destination);

  source.start();
}

// Create rocket
function launchRocket() {
  const x = random(W * 0.12, W * 0.88);
  const targetY = random(H * 0.12, H * 0.58);

  const color = colors[
    Math.floor(Math.random() * colors.length)
  ];

  rockets.push({
    x,
    y: H + 10,
    targetY,
    vx: random(-0.8, 0.8),
    speed: random(6, 10),
    color
  });

  launchSound();
}

// Explosion particles
function explode(x, y, color) {
  const count = Math.floor(
    Math.min(170, Math.max(85, W * H / 9000))
  );

  const type = Math.random();

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;

    const speed = type < 0.3
      ? random(1, 4)
      : random(1.5, 7);

    particles.push({
      x,
      y,

      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,

      gravity: 0.045 + Math.random() * 0.045,

      friction: 0.985,

      life: 1,
      decay: random(0.007, 0.018),

      size: random(0.8, 2.2),

      color,

      twinkle: Math.random() < 0.25
    });
  }

  // Bright central flash
  particles.push({
    x,
    y,
    vx: 0,
    vy: 0,
    gravity: 0,
    friction: 1,
    life: 1,
    decay: 0.07,
    size: 20,
    color: [255, 255, 255],
    flash: true
  });

  explosionSound();
}

// Rocket animation
function updateRockets() {
  for (let i = rockets.length - 1; i >= 0; i--) {
    const r = rockets[i];

    r.x += r.vx;
    r.y -= r.speed;

    // Rocket trail
    ctx.beginPath();
    ctx.moveTo(r.x, r.y + 18);
    ctx.lineTo(r.x, r.y);

    ctx.strokeStyle =
      `rgba(${r.color.join(",")},0.85)`;

    ctx.lineWidth = 2;
    ctx.stroke();

    // Small trail sparks
    if (Math.random() < 0.6) {
      particles.push({
        x: r.x,
        y: r.y + 8,
        vx: random(-1, 1),
        vy: random(0.5, 2),
        gravity: 0.04,
        friction: 0.96,
        life: 1,
        decay: 0.05,
        size: random(1, 2),
        color: r.color
      });
    }

    if (r.y <= r.targetY) {
      explode(r.x, r.y, r.color);
      rockets.splice(i, 1);
    }
  }
}

// Particle animation
function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    p.vx *= p.friction;
    p.vy *= p.friction;

    p.vy += p.gravity;

    p.x += p.vx;
    p.y += p.vy;

    p.life -= p.decay;

    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }

    const twinkle = p.twinkle
      ? random(0.4, 1)
      : 1;

    const alpha = Math.max(0, p.life * twinkle);

    if (p.flash) {
      const radius = p.size * (1 - p.life);

      const gradient = ctx.createRadialGradient(
        p.x, p.y, 0,
        p.x, p.y, p.size
      );

      gradient.addColorStop(0, `rgba(255,255,255,${alpha})`);
      gradient.addColorStop(1, "rgba(255,255,255,0)");

      ctx.fillStyle = gradient;

      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1, radius), 0, Math.PI * 2);
      ctx.fill();

      continue;
    }

    const [r, g, b] = p.color;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);

    ctx.fillStyle =
      `rgba(${r},${g},${b},${alpha})`;

    ctx.shadowBlur = 12;
    ctx.shadowColor =
      `rgba(${r},${g},${b},${alpha})`;

    ctx.fill();

    ctx.shadowBlur = 0;
  }
}

// Main animation
function animate(time) {
  if (!running) return;

  ctx.clearRect(0, 0, W, H);

  // Random automatic fireworks
  if (time - lastLaunch > random(550, 1150)) {
    launchRocket();
    lastLaunch = time;
  }

  // Occasionally launch double fireworks
  if (Math.random() < 0.008) {
    launchRocket();
  }

  updateRockets();
  updateParticles();

  requestAnimationFrame(animate);
}

// Start experience
async function startExperience() {
  initAudio();

  try {
    await video.play();
  } catch (error) {
    console.warn("Video playback needs user interaction.");
  }

  running = true;

  startScreen.classList.add("hidden");

  lastLaunch = performance.now();

  requestAnimationFrame(animate);
}

startButton.addEventListener("click", startExperience);

// Sound toggle
soundButton.addEventListener("click", () => {
  initAudio();

  soundEnabled = !soundEnabled;

  if (soundEnabled) {
    soundText.textContent = "Sound On";

    soundIcon.innerHTML = `
      <path d="M11 5L6 9H2v6h4l5 4V5z"/>
      <path d="M15.5 8.5a5 5 0 0 1 0 7"/>
      <path d="M19 5a10 10 0 0 1 0 14"/>
    `;

  } else {
    soundText.textContent = "Sound Off";

    soundIcon.innerHTML = `
      <path d="M11 5L6 9H2v6h4l5 4V5z"/>
      <path d="M16 9l5 6m0-6l-5 6"/>
    `;
  }
});

// Fullscreen
fullscreenButton.addEventListener("click", async () => {
  const element = document.documentElement;

  try {
    if (!document.fullscreenElement) {
      if (element.requestFullscreen) {
        await element.requestFullscreen();
      }
    } else {
      await document.exitFullscreen();
    }
  } catch (error) {
    console.warn("Fullscreen is not supported here.");
  }
});

// Tap anywhere to launch extra fireworks
canvas.addEventListener("pointerdown", (e) => {
  if (!running) return;

  const color = colors[
    Math.floor(Math.random() * colors.length)
  ];

  explode(e.clientX, e.clientY, color);
});
