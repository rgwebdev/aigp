/* ceremony.js: анимация итогов. Заставка -> накрутка счётчиков -> победитель.
   Использование: Ceremony.play({ title, rows:[{name, desc, votes}], closable, onClose }) */
(function () {
  const CSS = `
.cer{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#fff8ec;
  font-family:"Manrope",system-ui,sans-serif;background:radial-gradient(1000px 700px at 70% -10%,var(--cer-glow,#3a1c68),transparent 70%),var(--cer-base,#140a24);animation:cerIn .5s ease-out}
@keyframes cerIn{from{opacity:0}}
.cer *{box-sizing:border-box}
.cer-in{width:min(1100px,100%);max-height:100%;padding:4vh 5vw;text-align:center;overflow:hidden}
.cer-logo{display:block;margin:0 auto 3vh;max-height:clamp(40px,10vh,120px);max-width:60%;object-fit:contain}
.cer-k{font:700 clamp(13px,1.8vw,22px)/1.2 "Manrope",sans-serif;letter-spacing:.28em;text-transform:uppercase;color:#f6d38a;margin-bottom:2.5vh}
.cer h1,.cer h2{font-family:"Unbounded","Arial Black",sans-serif;font-weight:700;margin:0;line-height:1.12;overflow-wrap:anywhere}
.cer h1{font-size:clamp(30px,6.4vw,84px)}
.cer h2{font-size:clamp(28px,6vw,88px);color:#f6d38a}
.cer-dots{display:flex;gap:14px;justify-content:center;margin-top:5vh}
.cer-dots i{width:14px;height:14px;border-radius:50%;background:#f6d38a;animation:cerDot 1s infinite ease-in-out}
.cer-dots i:nth-child(2){animation-delay:.18s}.cer-dots i:nth-child(3){animation-delay:.36s}
@keyframes cerDot{0%,100%{transform:scale(.5);opacity:.4}50%{transform:scale(1.15);opacity:1}}
.cer-rows{text-align:left;margin-top:3vh}
.cer-row{margin-bottom:var(--gap,14px);transition:opacity .7s}
.cer-top{display:flex;justify-content:space-between;align-items:baseline;gap:16px;font-size:var(--fs,22px)}
.cer-name{font-weight:700;overflow-wrap:anywhere}
.cer-name small{font-weight:400;color:#b9a9d6;font-size:.62em;margin-left:.7em}
.cer-num{font-family:"Unbounded",sans-serif;color:#f6d38a;font-variant-numeric:tabular-nums}
.cer-bar{height:clamp(8px,1.3vh,14px);border-radius:99px;background:rgba(255,255,255,.1);margin-top:6px;overflow:hidden}
.cer-bar i{display:block;height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,#f6d38a,#ff6a5c)}
.cer-row.dim{opacity:.18}
.cer-row.top .cer-name{color:#f6d38a}
.cer-win{animation:cerPop .8s cubic-bezier(.2,1.4,.4,1)}
@keyframes cerPop{from{transform:scale(.6);opacity:0}}
.cer-win p{margin:1.6vh 0 0;font-size:clamp(16px,2.4vw,30px);color:#e8dff8}
.cer-prize{margin-top:3vh;font-size:clamp(18px,2.8vw,38px);font-weight:700;color:#fff8ec}
.cer-big{font-family:"Unbounded",sans-serif;font-size:clamp(20px,3.2vw,40px);color:#f6d38a;margin-top:3vh}
.cer canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.cer-x{position:absolute;top:calc(env(safe-area-inset-top) + 12px);right:14px;z-index:2;background:rgba(255,255,255,.1);border:1px solid rgba(246,211,138,.35);color:#fff8ec;border-radius:999px;padding:8px 16px;font:600 15px "Manrope",sans-serif;cursor:pointer}
@media (prefers-reduced-motion:reduce){.cer,.cer-win,.cer-dots i{animation:none}}`;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const plural = (n, f) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? f[2] : b > 1 && b < 5 ? f[1] : b === 1 ? f[0] : f[2]; };
  let current = null;

  function inject() {
    if (document.getElementById('cer-css')) return;
    const s = document.createElement('style'); s.id = 'cer-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function stop() { if (current) { current.cancel(); current = null; } }

  function confetti(host, alive) {
    const c = document.createElement('canvas'); host.appendChild(c);
    const x = c.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = c.width = host.clientWidth * dpr, H = c.height = host.clientHeight * dpr;
    const cols = ['#f6d38a', '#ff6a5c', '#fff8ec', '#7fe3b1', '#b79cff'];
    const ps = Array.from({ length: 180 }, () => ({
      x: Math.random() * W, y: -Math.random() * H * 0.6, w: (6 + Math.random() * 8) * dpr, h: (10 + Math.random() * 10) * dpr,
      vy: (2 + Math.random() * 4) * dpr, vx: (Math.random() - .5) * 3 * dpr, r: Math.random() * 6.28, vr: (Math.random() - .5) * .3,
      c: cols[Math.random() * cols.length | 0] }));
    const t0 = performance.now();
    (function f(now) {
      if (!alive()) return;
      x.clearRect(0, 0, W, H); let any = false;
      ps.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.r += p.vr; if (p.y < H + 40) any = true;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore();
      });
      if (any && now - t0 < 9000) requestAnimationFrame(f); else c.remove();
    })(t0);
  }

  async function play(o) {
    stop(); inject();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let dead = false;
    const el = document.createElement('div'); el.className = 'cer'; document.body.appendChild(el);
    const ctl = { cancel() { dead = true; el.remove(); } }; current = ctl;
    const alive = () => !dead;
    if (o.closable) {
      const x = document.createElement('button'); x.className = 'cer-x'; x.textContent = 'Закрыть';
      x.onclick = () => { ctl.cancel(); if (current === ctl) current = null; if (o.onClose) o.onClose(); };
      el.appendChild(x);
    }
    if (o.theme && o.theme.from && o.theme.to) { el.style.setProperty('--cer-base', o.theme.from); el.style.setProperty('--cer-glow', o.theme.to); }
    const logo = o.logo && /^https:\/\//.test(o.logo) ? `<img class="cer-logo" src="${esc(o.logo)}" alt="">` : '';
    const body = document.createElement('div'); body.className = 'cer-in'; el.appendChild(body);

    // 1. заставка
    body.innerHTML = `${logo}<div class="cer-k">Итоги номинации</div><h1>${esc(o.title)}</h1><div class="cer-dots"><i></i><i></i><i></i></div>`;
    await sleep(reduce ? 700 : 3600); if (!alive()) return;

    // 2. накрутка счётчиков (чем больше голосов, тем дольше считает: лидер заканчивает последним)
    const rows = [...o.rows].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    const max = Math.max(0, ...rows.map(r => r.votes));
    const fs = Math.max(14, Math.min(34, window.innerHeight * 0.62 / Math.max(rows.length, 1) / 1.9));
    body.style.setProperty('--fs', fs + 'px'); body.style.setProperty('--gap', Math.round(fs * .55) + 'px');
    body.innerHTML = `<div class="cer-k">${esc(o.title)}</div><div class="cer-rows">${rows.map(r =>
      `<div class="cer-row"><div class="cer-top"><span class="cer-name">${esc(r.name)}${r.desc ? `<small>${esc(r.desc)}</small>` : ''}</span><span class="cer-num">0</span></div><div class="cer-bar"><i></i></div></div>`).join('')}</div>`;
    const els = [...body.querySelectorAll('.cer-row')];
    const dur = r => reduce ? 400 : 2600 + (max ? r.votes / max : 0) * 4400;
    await new Promise(res => {
      const t0 = performance.now();
      (function f(now) {
        if (!alive()) return res();
        const t = now - t0; let done = true;
        rows.forEach((r, i) => {
          const p = Math.min(1, t / dur(r)), e = 1 - Math.pow(1 - p, 3);
          els[i].querySelector('.cer-num').textContent = Math.round(r.votes * e);
          els[i].querySelector('.cer-bar i').style.width = (max ? r.votes / max * 100 * e : 0) + '%';
          if (p < 1) done = false;
        });
        done ? res() : requestAnimationFrame(f);
      })(t0);
    });
    if (!alive()) return;
    await sleep(reduce ? 300 : 1100); if (!alive()) return;

    // 3. победитель
    const winners = max > 0 ? rows.filter(r => r.votes === max) : [];
    rows.forEach((r, i) => els[i].classList.add(winners.includes(r) ? 'top' : 'dim'));
    await sleep(reduce ? 200 : 1300); if (!alive()) return;
    if (!winners.length) { body.innerHTML = '<div class="cer-win"><div class="cer-k">Итоги</div><h2>Голосов нет</h2></div>'; return; }
    body.innerHTML = `<div class="cer-win">${logo}<div class="cer-k">${winners.length > 1 ? 'Ничья! Победители' : 'Победитель'}</div>
      <h2>${winners.map(w => esc(w.name)).join(' · ')}</h2>
      ${winners.length === 1 && winners[0].desc ? `<p>${esc(winners[0].desc)}</p>` : ''}
      <div class="cer-big">${max} ${plural(max, ['голос', 'голоса', 'голосов'])}</div>
      ${o.prize ? `<div class="cer-prize">🏆 Приз: ${esc(o.prize)}</div>` : ''}</div>`;
    if (!reduce) confetti(el, alive);
  }

  window.Ceremony = { play, stop };
})();
