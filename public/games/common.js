// Tiny helpers shared by Palm games.
export const lite = localStorage.getItem("palm:lite") === "1";
export function best(id, score) {
  const k = "palm:game:" + id + ":best";
  const b = Number(localStorage.getItem(k) || 0);
  if (score !== undefined && score > b) { localStorage.setItem(k, score); return score; }
  return b;
}
// Size a canvas to its box; cap pixel density so old GPUs keep 60fps.
export function fitCanvas(canvas, onResize) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const dpr = Math.min(window.devicePixelRatio || 1, lite ? 1 : 1.5);
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    onResize && onResize(w, h);
  }
  addEventListener("resize", fit); fit();
  return ctx;
}
// Fixed-step game loop that pauses when the tab is hidden (saves CPU on old machines).
export function loop(update, draw) {
  let last = performance.now(), acc = 0, running = true;
  const step = 1 / 120;
  function frame(now) {
    if (!running) return;
    acc += Math.min(0.1, (now - last) / 1000); last = now;
    while (acc >= step) { update(step); acc -= step; }
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame((t) => { last = t; frame(t); });
  return { stop() { running = false; } };
}
export function overlay(el, html, onGo) {
  el.innerHTML = `<div class="card">${html}<br><button>Play</button></div>`;
  el.classList.remove("hide");
  const btn = el.querySelector("button");
  const go = () => { el.classList.add("hide"); removeEventListener("keydown", key); onGo(); };
  const key = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
  btn.onclick = go;
  setTimeout(() => addEventListener("keydown", key), 250);
  btn.focus();
}
