// "Combo set from one sound": makes combo_1..16 and their power versions from a single sound the
// user picks. Each step plays a bit higher; loudness is matched to the game's own combo
// sounds. Everything is done inside the add-on, in the browser.
(() => {
  const SR = 48000;
  const MAX_BYTES = 10 * 1024 * 1024;

  // Measured loudness of TETR.IO's own combo sounds (max momentary loudness over 400 ms, LUFS):
  // [normal, power]
  const TARGETS = {
    1: [-26.8, -21.21], 2: [-27.72, -21.03], 3: [-26.94, -20.47], 4: [-28.17, -21.45],
    5: [-28.21, -21.04], 6: [-27.91, -21.51], 7: [-27.75, -20.95], 8: [-23.33, -18.03],
    9: [-23.42, -18.15], 10: [-23.07, -17.86], 11: [-23.23, -17.8], 12: [-23.41, -18.39],
    13: [-23.28, -18.24], 14: [-22.97, -18.87], 15: [-22.84, -17.8], 16: [-21.91, -17.32]
  };

  let source = null;   // { name, buffer }
  let lastSet = null;  // last generated AudioBuffers (for preview)

  // ---------------------------------------------------------------- loudness measurement (ITU BS.1770, 48 kHz)
  function biquad(x, b, a) {
    const y = new Float64Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
    }
    return y;
  }
  const kWeight = (x) => biquad(
    biquad(x, [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]),
    [1, -2, 1], [1, -1.99004745483398, 0.99007225036621]
  );
  // For short sounds the 400 ms window counts as padded with silence (TETR.IO's sounds were measured this way too)
  function momentaryMax(chs) {
    const kw = chs.map(kWeight);
    const n = chs[0].length, B = Math.round(0.4 * SR), H = Math.round(0.05 * SR);
    let mx = 0;
    for (let i = 0; i < Math.max(1, n - B + 1); i += H) {
      let z = 0;
      for (const y of kw) {
        let s = 0;
        const end = Math.min(n, i + B);
        for (let j = i; j < end; j++) s += y[j] * y[j];
        z += s / B;
      }
      mx = Math.max(mx, z);
    }
    // Treat a mono sound like stereo (the game sounds were measured in stereo)
    if (chs.length === 1) mx *= 2;
    return -0.691 + 10 * Math.log10(mx || 1e-12);
  }
  const peakOf = (chs) => chs.reduce((m, c) => { for (const v of c) m = Math.max(m, Math.abs(v)); return m; }, 0);

  // ---------------------------------------------------------------- helpers
  async function decode(file) {
    const ab = await file.arrayBuffer();
    // Decoding with OfflineAudioContext converts the sound to 48 kHz
    const ctx = new OfflineAudioContext(2, 1, SR);
    return ctx.decodeAudioData(ab);
  }

  // Cut leading/trailing silence; returns the whole trimmed sound (the steps are sliced from it)
  function trimmed(buffer) {
    const chs = [];
    for (let c = 0; c < Math.min(2, buffer.numberOfChannels); c++) chs.push(buffer.getChannelData(c));
    const n = chs[0].length;
    const pk = peakOf(chs) || 1;
    const thr = pk * 0.05; // -26 dB relative to the peak
    let a = 0;
    while (a < n && !chs.some((c) => Math.abs(c[a]) > thr)) a++;
    let b = n - 1;
    while (b > a && !chs.some((c) => Math.abs(c[b]) > thr * 0.1)) b--;
    a = Math.max(0, a - Math.round(0.002 * SR));
    b = Math.min(n, b + Math.round(0.02 * SR));
    return chs.map((c) => c.subarray(a, Math.max(a + Math.round(0.03 * SR), b)));
  }

  // Take a srcLen-second slice from the start of the trimmed sound; soften its start and end.
  // fadeLen: length of the fade (seconds, in source time)
  function slice(chs, srcLen, fadeLen) {
    const len = Math.max(1, Math.min(chs[0].length, Math.round(srcLen * SR)));
    const out = chs.map((c) => Float32Array.from(c.subarray(0, len)));
    const fi = Math.min(len, Math.round(0.002 * SR));
    const fo = Math.min(len - fi, Math.round(fadeLen * SR));
    for (const c of out) {
      for (let i = 0; i < fi; i++) c[i] *= i / fi;
      for (let i = 0; i < fo; i++) c[len - fo + i] *= 0.5 + 0.5 * Math.cos(Math.PI * i / fo);
    }
    const ab = new AudioBuffer({ length: len, numberOfChannels: out.length, sampleRate: SR });
    out.forEach((c, i) => ab.copyToChannel(c, i));
    return ab;
  }

  // Slice for step n: the sound speeds up and shortens as it gets higher, so a longer piece of the source is used,
  // so the sound gets longer as the combo rises (like the game's own combo sounds)
  const GROW = 0.30; // 16. komboda +0,30 sn
  function sliceForLevel(chs, n, rate) {
    const avail = chs[0].length / SR;
    const outLen = firstLen() + (grow() ? GROW * (n - 1) / 15 : 0);
    const srcLen = Math.min(avail, outLen * rate);
    return slice(chs, srcLen, Math.min(0.35 * srcLen, 0.12 * rate));
  }

  // Raise the sound by playing it "rate" times faster (pitch and length both change, a natural "speed-up" feel)
  async function pitched(buffer, rate) {
    const len = Math.max(1, Math.ceil(buffer.length / rate));
    const ctx = new OfflineAudioContext(buffer.numberOfChannels, len, SR);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    src.connect(ctx.destination);
    src.start();
    const r = await ctx.startRendering();
    const chs = [];
    for (let c = 0; c < r.numberOfChannels; c++) chs.push(Float32Array.from(r.getChannelData(c)));
    return chs;
  }

  function saturate(chs, k) {
    const pk = peakOf(chs) || 1;
    const norm = Math.tanh(k);
    return chs.map((c) => c.map((v) => Math.tanh(k * v / pk) * pk / norm));
  }

  function toWavDataUrl(chs) {
    const n = chs[0].length, ch = chs.length;
    const buf = new ArrayBuffer(44 + n * ch * 2);
    const v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
    v.setUint32(24, SR, true); v.setUint32(28, SR * ch * 2, true); v.setUint16(32, ch * 2, true);
    v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * ch * 2, true);
    let o = 44;
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < ch; c++) {
        const s = Math.max(-1, Math.min(1, chs[c][i]));
        v.setInt16(o, Math.round(s * 32767), true);
        o += 2;
      }
    }
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return 'data:audio/wav;base64,' + btoa(bin);
  }

  const toAudioBuffer = (chs) => {
    const ab = new AudioBuffer({ length: chs[0].length, numberOfChannels: chs.length, sampleRate: SR });
    chs.forEach((c, i) => ab.copyToChannel(c, i));
    return ab;
  };

  function playSamples(bufs) {
    const ctx = window.SfxApi.audioContext();
    let t = ctx.currentTime + 0.02;
    for (const b of bufs) {
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.connect(ctx.destination);
      s.start(t);
      t += Math.max(0.25, b.duration + 0.08);
    }
  }

  // ---------------------------------------------------------------- interface
  const $ = (id) => document.getElementById(id);
  const step = () => Number($('cgStep').value) / 100;
  const firstLen = () => Number($('cgLen').value) / 100;
  const grow = () => $('cgGrow').checked;

  function refresh() {
    $('cgStepOut').textContent = step().toFixed(2).replace(/\.?0+$/, '') + ' semitone(s)';
    $('cgLenOut').textContent = firstLen().toFixed(2) + ' s';
    $('cgLenHint').textContent = grow()
      ? `${(firstLen() + GROW).toFixed(2)} s at combo 16 (if the sound is long enough)`
      : 'All steps have the same length (if the sound is long enough)';
    $('cgTop').textContent = `+${(15 * step()).toFixed(1).replace(/\.0$/, '')} semitones at combo 16`;
    $('cgMake').disabled = !source;
    $('cgListen').disabled = !source;
    $('cgSrc').textContent = source ? `${source.name} · ${source.buffer.duration.toFixed(2)} s` : 'No sound chosen yet';
    $('cgPreview').disabled = !lastSet;
  }

  async function makeSet() {
    if (!source) return;
    const api = window.SfxApi;
    $('cgMake').disabled = true;
    setMsg('Preparing combo set…');
    try {
      const src = trimmed(source.buffer);
      const power = $('cgPower').checked;
      const stamp = Date.now().toString(36);
      const sfx = api.get();
      const made = {};
      const samples = [];
      let limited = 0;
      for (let n = 1; n <= 16; n++) {
        const rate = Math.pow(2, ((n - 1) * step()) / 12);
        const chs = await pitched(sliceForLevel(src, n, rate), rate);
        for (const isPower of [false, true]) {
          let z = isPower && power ? saturate(chs, 3) : chs.map((c) => Float32Array.from(c));
          const target = TARGETS[n][isPower ? 1 : 0];
          let g = Math.pow(10, (target - momentaryMax(z)) / 20);
          const pk = peakOf(z) * g;
          const lim = Math.pow(10, -1 / 20); // at most -1 dBFS: no clipping
          if (pk > lim) { g *= lim / pk; limited++; }
          z = z.map((c) => c.map((v) => v * g));
          const name = `combo_${n}${isPower ? '_power' : ''}`;
          made[name] = toWavDataUrl(z);
          if (!isPower && [1, 5, 10, 16].includes(n)) samples.push(toAudioBuffer(z));
        }
        setMsg(`Preparing combo set… ${n}/16`);
      }
      // Remove the old generated set, write the new one (save() cleans up unused files)
      for (const [name, url] of Object.entries(made)) {
        const id = `combogen-${stamp}-${name}`;
        sfx.files[id] = { url, name: `${source.name} → ${name}` };
        sfx.map[name] = { file: id, vol: 1 };
      }
      sfx.enabled = true;
      lastSet = samples;
      await api.save(`Combo set ready: 32 sounds (16 steps + power versions).` +
        (limited ? ` Volume was lowered a bit on ${limited} sounds to avoid distortion.` : '') +
        ' Reload the TETR.IO tab.');
      api.render();
      playSamples(samples);
    } catch (e) {
      setMsg('Couldn\'t make the combo set: ' + (e.message || e), 'err');
    }
    refresh();
  }

  $('cgPick').addEventListener('click', () => { $('cgFile').value = ''; $('cgFile').click(); });
  $('cgFile').addEventListener('change', async () => {
    const f = $('cgFile').files[0];
    if (!f) return;
    if (f.size > MAX_BYTES) {
      setMsg('File too large (max 10 MB). Pick a short sound.', 'err');
      return;
    }
    try {
      source = { name: f.name.replace(/\.[^.]+$/, ''), buffer: await decode(f) };
      lastSet = null;
      setMsg('Sound loaded. Choose the settings and press "Make combo set".', 'ok');
    } catch (e) {
      source = null;
      setMsg('This file can\'t be played. Try MP3, OGG or WAV.', 'err');
    }
    refresh();
  });
  $('cgStep').addEventListener('input', refresh);
  $('cgLen').addEventListener('input', refresh);
  $('cgGrow').addEventListener('change', refresh);
  $('cgMake').addEventListener('click', makeSet);
  $('cgPreview').addEventListener('click', () => lastSet && playSamples(lastSet));
  $('cgListen').addEventListener('click', () => {
    if (!source) return;
    playSamples([sliceForLevel(trimmed(source.buffer), 1, 1)]);
  });

  refresh();
})();
