/* Garden jingles: a short original tune per season, synthesised with the Web Audio API. Off until the Sound chip is pressed. */
(function () {
  var seasons = document.getElementById('seasons'), baub = document.getElementById('baub');
  if (!seasons || !(window.AudioContext || window.webkitAudioContext)) return;
  var N = function (n) { return 261.63 * Math.pow(2, n / 12); };
  /* notes are semitones above middle C; null is a rest; each entry is [note, beats] */
  var TUNES = {
    christmas: { bpm: 112, wave: 'sine', tone: 'bell', bass: [0, 7], melody: [[12, .5], [16, .5], [19, 1], [16, .5], [14, .5], [12, 1], [14, .5], [16, .5], [19, .5], [21, .5], [19, 2], [21, .5], [19, .5], [16, .5], [14, .5], [12, .5], [14, .5], [16, 1], [14, 1], [7, 1], [12, 2]] },
    halloween: { bpm: 84, wave: 'triangle', tone: 'pluck', bass: [-12, -11], melody: [[9, 1], [8, .5], [9, .5], [12, 1], [null, 1], [11, 1], [10, .5], [11, .5], [14, 1], [null, 1], [9, .5], [8, .5], [7, .5], [8, .5], [9, 1], [4, 1], [5, 1], [3, 1], [4, 2]] },
    thanksgiving: { bpm: 96, wave: 'triangle', tone: 'warm', bass: [-12, -5], melody: [[7, 1], [9, .5], [7, .5], [4, 1], [7, 1], [9, 1], [12, 1], [9, 1], [7, 2], [5, 1], [7, .5], [5, .5], [2, 1], [5, 1], [4, 1], [2, 1], [0, 3]] },
    newyear: { bpm: 132, wave: 'square', tone: 'pluck', bass: [-12, -5], melody: [[0, .5], [4, .5], [7, .5], [12, .5], [7, .5], [4, .5], [7, .5], [12, .5], [5, .5], [9, .5], [12, .5], [17, .5], [12, .5], [9, .5], [12, .5], [17, .5], [7, .5], [11, .5], [14, .5], [19, .5], [14, .5], [11, .5], [14, .5], [19, .5], [24, 2]] },
    rose: { bpm: 72, wave: 'sine', tone: 'box', bass: [-15, -8], melody: [[9, 1], [12, 1], [16, 1], [14, 1.5], [12, .5], [11, 1], [9, 1.5], [7, .5], [8, 1], [11, 1], [14, 1], [12, 3], [16, 1], [19, 1], [16, 1], [14, 1], [12, 1], [11, 1], [9, 3]] }
  };
  var ctx, master, on = false, season = 'christmas', timer = null, nextT = 0, idx = 0, gen = 0;
  function note(f, t, d, wave, tone, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain(), peak = vol, dec = d;
    o.type = wave; o.frequency.value = f;
    if (tone === 'bell' || tone === 'box') { dec = Math.max(d, 0.9); var h = ctx.createOscillator(), hg = ctx.createGain(); h.type = 'sine'; h.frequency.value = f * (tone === 'bell' ? 2.76 : 3); hg.gain.setValueAtTime(vol * 0.35, t); hg.gain.exponentialRampToValueAtTime(0.0005, t + dec * 0.6); h.connect(hg); hg.connect(master); h.start(t); h.stop(t + dec); }
    if (tone === 'pluck') dec = Math.min(d, 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dec);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dec + 0.05);
  }
  function tick(g) {
    if (g !== gen || !on) return;
    var T = TUNES[season], beat = 60 / T.bpm;
    while (nextT < ctx.currentTime + 0.4) {
      var m = T.melody[idx % T.melody.length], d = m[1] * beat;
      if (m[0] !== null) note(N(m[0]), nextT, d * 1.4, T.wave, T.tone, T.wave === 'square' ? 0.05 : 0.16);
      if (idx % T.melody.length === 0 || (idx % 4 === 0)) note(N(T.bass[(idx / 4 | 0) % 2]), nextT, beat * 2, 'sine', 'warm', 0.1);
      nextT += d; idx++;
    }
    timer = setTimeout(function () { tick(g); }, 120);
  }
  function start() { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); stop(); gen++; idx = 0; nextT = ctx.currentTime + 0.1; tick(gen); }
  function stop() { clearTimeout(timer); gen++; }
  function init() {
  var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.id = 'snd'; b.setAttribute('aria-pressed', 'false'); b.textContent = 'Sound: off';
  var lab = baub && baub.closest('label'); if (lab) lab.parentNode.insertBefore(b, lab.nextSibling); else seasons.parentNode.appendChild(b);
  b.addEventListener('click', function () { on = !on; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Sound: on' : 'Sound: off'; on ? start() : stop(); });
  function cur() { var p = seasons.querySelector('[aria-pressed="true"]'); return p ? p.getAttribute('data-season') : 'christmas'; }
  season = cur();
  seasons.addEventListener('click', function () { setTimeout(function () { season = cur(); if (on) start(); }, 0); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { if (on) stop(); } else if (on) start(); });
  }
  if (seasons.querySelector('button')) init(); else { var mo = new MutationObserver(function () { if (seasons.querySelector('button')) { mo.disconnect(); init(); } }); mo.observe(seasons, { childList: true }); }
})();
