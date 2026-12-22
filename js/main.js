'use strict';
// Starts the game.
(function () {
  G.cv = document.getElementById('stage'); G.c = G.cv.getContext('2d'); G.d3 = document.getElementById('world');
  loadSave(); let ok = false; try { ok = R.init(G.d3); } catch (e) { console.error(String(e)); }
  if (!ok) { document.body.innerHTML = '<p style="color:#eef5ff;font:24px Salsa,sans-serif;text-align:center;margin:20vh 8vw">This game needs a newer web browser. Try the latest Chrome, Edge or Safari.</p>'; return; }
  addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize(); bindInput();
  const open = () => { const q = /[?&]scene=(\w+)/.exec(location.search); enter(G.test && q && G.scenes[q[1]] ? q[1] : 'menu', {}); if (!G.test) requestAnimationFrame(frame); else window.__ready = true; };
  const f = document.fonts && document.fonts.load ? document.fonts.load('40px Salsa') : Promise.resolve(); let done = false; const once = () => { if (!done) { done = true; open(); } }; f.then(once, once); setTimeout(once, 2500);
})();
