// 5 foto (jpeg)
const images = [
  "photos/01.jpeg",
  "photos/02.jpeg",
  "photos/03.jpeg",
  "photos/04.jpeg",
  "photos/05.jpeg"
];

const slide = document.getElementById("slide");
const audio = document.getElementById("music");

// Player elemanları
const curEl = document.getElementById("cur");
const durEl = document.getElementById("dur");
const barFill = document.getElementById("barFill");
const barDot = document.getElementById("barDot");

// Bitiş kartı
const endCard = document.getElementById("endCard");

// Autoplay overlay
const startOverlay = document.getElementById("startOverlay");
const startBtn = document.getElementById("startBtn");

// Fireworks canvas
const fx = document.getElementById("fx");
const ctx = fx.getContext("2d");

let slideshowTimer = null;
let rafId = null;
let started = false;
let fxRaf = null;

function resizeFx(){
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  fx.width = Math.floor(window.innerWidth * dpr);
  fx.height = Math.floor(window.innerHeight * dpr);
  fx.style.width = window.innerWidth + "px";
  fx.style.height = window.innerHeight + "px";
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
window.addEventListener("resize", resizeFx);
resizeFx();

function fmt(t){
  if (!isFinite(t) || t < 0) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2,"0")}`;
}

/* ✅ Fade’li foto değişimi */
function setSlide(src){
  slide.classList.add("fadeOut");
  setTimeout(() => {
    slide.src = src;
    slide.onload = () => {
      slide.classList.remove("fadeOut");
    };
  }, 320);
}

function startSlideshow(totalSeconds){
  const perImageMs = (totalSeconds / images.length) * 1000;
  let i = 0;

  setSlide(images[0]);

  slideshowTimer = setInterval(() => {
    i++;

    if (i >= images.length) {
      clearInterval(slideshowTimer);

      // Fotoğraflar bitti: müziği de bitir
      try { audio.currentTime = audio.duration; } catch {}
      audio.pause();

      endCard.hidden = false;

      // ✅ Havai fişek
      startFireworks(5200);
      return;
    }

    setSlide(images[i]);
  }, perImageMs);
}

function updatePlayer(){
  const d = audio.duration || 0;
  const t = audio.currentTime || 0;

  curEl.textContent = fmt(t);
  durEl.textContent = fmt(d);

  const p = d > 0 ? Math.min(1, Math.max(0, t / d)) : 0;
  const pct = (p * 100).toFixed(3) + "%";

  barFill.style.width = pct;
  barDot.style.left = pct;

  rafId = requestAnimationFrame(updatePlayer);
}

/* ✅ Fireworks (basit ama etkili) */
let particles = [];

function burst(x, y){
  const count = 90;
  for (let i=0; i<count; i++){
    const a = Math.random() * Math.PI * 2;
    const sp = 2 + Math.random() * 5.5;
    particles.push({
      x, y,
      vx: Math.cos(a)*sp,
      vy: Math.sin(a)*sp,
      life: 60 + Math.random()*30,
      alpha: 1
    });
  }
}

function stepFx(){
  ctx.clearRect(0,0,window.innerWidth, window.innerHeight);

  // hafif iz efekti
  ctx.fillStyle = "rgba(0,0,0,0.10)";
  ctx.fillRect(0,0,window.innerWidth, window.innerHeight);

  particles = particles.filter(p => p.life > 0);

  for (const p of particles){
    p.life -= 1;
    p.vy += 0.06; // gravity
    p.x += p.vx;
    p.y += p.vy;
    p.alpha = Math.max(0, p.life / 80);

    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.2, 0, Math.PI*2);
    ctx.fillStyle = `rgba(255, 220, 120, ${p.alpha})`;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.6, 0, Math.PI*2);
    ctx.fillStyle = `rgba(255, 80, 120, ${p.alpha})`;
    ctx.fill();
  }

  fxRaf = requestAnimationFrame(stepFx);
}

function startFireworks(durationMs){
  cancelAnimationFrame(fxRaf);
  particles = [];
  stepFx();

  const start = Date.now();
  const shoot = setInterval(() => {
    const x = 40 + Math.random() * (window.innerWidth - 80);
    const y = 80 + Math.random() * (window.innerHeight * 0.45);
    burst(x, y);

    if (Date.now() - start > durationMs) {
      clearInterval(shoot);
      // bitirirken temizle
      setTimeout(() => {
        cancelAnimationFrame(fxRaf);
        ctx.clearRect(0,0,window.innerWidth, window.innerHeight);
      }, 600);
    }
  }, 520);
}

async function startAll(){
  if (started) return;
  started = true;

  endCard.hidden = true;
  setSlide(images[0]);

  const waitMeta = new Promise((res) => {
    if (audio.duration && isFinite(audio.duration)) return res();
    audio.addEventListener("loadedmetadata", () => res(), { once: true });
  });

  try { await audio.play(); } catch {}
  await waitMeta;
  try { await audio.play(); } catch {}

  durEl.textContent = fmt(audio.duration);

  startSlideshow(audio.duration);

  cancelAnimationFrame(rafId);
  updatePlayer();
}

// Başlat
startBtn.addEventListener("click", async () => {
  startOverlay.style.display = "none";
  await startAll();
});

// Overlay boşluğuna tıklayınca da başlat
startOverlay.addEventListener("click", async (e) => {
  if (e.target === startOverlay) {
    startOverlay.style.display = "none";
    await startAll();
  }
});

// Foto yoksa konsola yaz
slide.addEventListener("error", () => {
  console.log("Foto bulunamadı:", slide.src);
});

// İlk foto hemen görünsün
slide.src = images[0];
