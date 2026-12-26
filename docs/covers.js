// Katalogdaki kapak sırasına göre hareket ve ışık rengi.
const coverEffects = [
  ["scan", "#55ffed"], ["orbit", "#c38aff"], ["rain", "#9beaff"], ["scan", "#ff8db7"],
  ["network", "#f9afff"], ["orbit", "#50ffe9"], ["network", "#ffcf70"], ["stars", "#a8cdff"],
  ["orbit", "#8dedff"], ["stars", "#ffda83"], ["orbit", "#ff875c"], ["stars", "#ffd268"],
  ["scan", "#ff9591"], ["rain", "#77d7ff"], ["network", "#50ffdb"], ["sound", "#ec9aff"],
  ["scan", "#ffbd70"], ["orbit", "#7bffcb"], ["stars", "#5cffe5"], ["rain", "#ffb462"],
  ["scan", "#e2a3ff"], ["sound", "#ffaa59"], ["rain", "#58edff"], ["network", "#d2a1ff"],
  ["network", "#ffa45c"], ["stars", "#ffc86b"], ["scan", "#4fe3ff"], ["rain", "#5dffb8"]
];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

function playCover(cover, art) {
  if (reducedMotion.matches || cover.classList.contains("playing")) return;
  const [effect, color] = coverEffects[art];
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 420;
  canvas.setAttribute("aria-hidden", "true");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  cover.append(canvas);
  cover.classList.add("playing");
  const start = performance.now();
  const points = Array.from({length: 32}, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    phase: Math.random() * 6.28
  }));
  if (effect === "network") {
    for (const point of points) {
      point.neighbors = points.filter(other =>
        other.x < point.x && Math.hypot(other.x - point.x, other.y - point.y) < 118);
    }
  }
  const spark = ctx.createRadialGradient(0, 0, 0, 0, 0, 12);
  spark.addColorStop(0, "white");
  spark.addColorStop(.23, color);
  spark.addColorStop(1, color + "00");
  function light(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = spark;
    ctx.fillRect(-12, -12, 24, 24);
    ctx.restore();
  }

  function frame(now) {
    const t = Math.max(0, (now - start) / 3000);
    if (t >= 1 || !cover.isConnected || reducedMotion.matches || !cover.classList.contains("playing")) {
      canvas.remove();
      cover.classList.remove("playing");
      return;
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = Math.min(1, t * 6, (1 - t) * 5);
    ctx.strokeStyle = color + "aa";
    ctx.lineWidth = 2;
    if (effect === "orbit") {
      ctx.save();
      ctx.translate(300, 206);
      ctx.rotate(-.32);
      for (let i = 0; i < 2; i++) {
        const angle = t * 7 + i * Math.PI;
        ctx.beginPath();
        ctx.ellipse(0, 0, 277, 86, 0, angle - 1.4, angle);
        ctx.stroke();
        light(Math.cos(angle) * 277, Math.sin(angle) * 86, 1.6);
      }
      ctx.restore();
    }
    if (effect === "scan") {
      const y = t * 560 - 60;
      const beam = ctx.createLinearGradient(0, y - 85, 0, y);
      beam.addColorStop(0, color + "00");
      beam.addColorStop(1, color + "66");
      ctx.fillStyle = beam;
      ctx.fillRect(0, y - 85, 600, 85);
      ctx.fillStyle = color;
      ctx.fillRect(0, y, 600, 2);
      light(300 + 260 * Math.sin(t * 12), y, 1.5);
    }
    if (effect === "sound") {
      ctx.fillStyle = color;
      for (let x = 6; x < 600; x += 12) {
        const height = 6 + 78 * Math.abs(Math.sin(x / 48 + t * 11) * Math.cos(x / 32 - t * 26));
        ctx.fillRect(x, 375 - height / 2, 5, height);
      }
    }
    for (const point of points) {
      const x = point.x + Math.sin(t * 5 + point.phase) * 12;
      const y = (point.y + 840 - t * (effect === "rain" ? 490 : 82)) % 420;
      const pulse = .5 + .45 * Math.sin(point.phase + t * 12);
      if (effect === "network") {
        for (const other of point.neighbors) {
          const otherY = (other.y + 420 - t * 82) % 420;
          if (Math.abs(otherY - y) >= 118) continue;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(other.x + Math.sin(t * 5 + other.phase) * 12, otherY);
          ctx.stroke();
        }
      }
      if (effect === "rain" || effect === "stars") {
        ctx.fillStyle = color + "aa";
        ctx.fillRect(x, y - 14 * pulse, 1.7, (effect === "rain" ? 65 : 28) * pulse);
        if (effect === "stars") ctx.fillRect(x - 12 * pulse, y, 24 * pulse, 1.7);
      }
      light(x, y, pulse);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
