window.TimerAudio = (() => {
  const key = 'cubeflow.timerAudio.v1';
  const tempo = n => Math.max(30, Math.min(360, Math.round(Number(n) || 120)));
  let prefs = {}, audio, beat, speech;
  try { prefs = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  // Start silent until the user opts in through the current settings screen.
  prefs.enabled = prefs.metronomeOptIn === true;

  function settings(host) {
    host.innerHTML = `
      <label><input type="checkbox" id="voiceWarnings" ${prefs.voice ? 'checked' : ''}> Speak inspection warnings</label>
      <small>Uses an English voice on this device, with beeps as a fallback.</small>
      <label><input type="checkbox" id="metronome" ${prefs.enabled ? 'checked' : ''}> Metronome while solving</label>
      <label>Tempo (30–360 BPM)<input type="number" id="metronomeBpm" min="30" max="360" value="${tempo(prefs.bpm)}"></label>`;
    const sounds = document.getElementById('signals');
    const voice = host.querySelector('#voiceWarnings');
    const enabled = host.querySelector('#metronome');
    const bpm = host.querySelector('#metronomeBpm');
    const sync = () => {
      voice.disabled = !sounds.checked;
      bpm.disabled = !enabled.checked;
    };
    sounds.addEventListener('change', sync);
    enabled.onchange = sync;
    sync();
  }

  function save() {
    prefs = {
      voice: document.getElementById('voiceWarnings').checked,
      enabled: document.getElementById('metronome').checked,
      metronomeOptIn: document.getElementById('metronome').checked,
      bpm: tempo(document.getElementById('metronomeBpm').value),
    };
    try { localStorage.setItem(key, JSON.stringify(prefs)); } catch {}
  }

  function unlock() {
    if (prefs.voice) {
      try { window.speechSynthesis?.getVoices(); } catch {}
    }
    if (!prefs.enabled && !prefs.voice) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state !== 'running') audio.resume().catch(() => {});
    } catch {}
  }

  function stop() {
    if (speech) {
      speech = null;
      try { window.speechSynthesis.cancel(); } catch {}
    }
    if (beat) {
      try { beat.stop(); } catch {}
      beat.disconnect();
      beat = null;
    }
  }

  function warn(seconds) {
    if (!prefs.voice || db.signals === false) return false;
    try {
      const synth = window.speechSynthesis;
      const voice = synth.getVoices().find(v => v.localService && /^en(-|_|$)/i.test(v.lang));
      if (!voice || synth.paused) return false;
      stop();
      const line = new SpeechSynthesisUtterance(seconds + ' seconds');
      line.voice = voice;
      line.lang = voice.lang;
      speech = line;
      line.onend = () => { if (speech === line) speech = null; };
      line.onerror = () => {
        if (speech !== line) return;
        speech = null;
        // A local voice can fail after the browser accepts the utterance.
        if (audio) {
          try { play(seconds === 8 ? 680 : 980, 0.23, seconds === 8 ? 1 : 2); } catch { stop(); }
        }
      };
      synth.speak(line);
      return true;
    } catch {
      speech = null;
      return false;
    }
  }

  function play(hz, interval, count = 0) {
    // Loop one beat on the audio clock so frame timing cannot shift the tempo.
    const rate = audio.sampleRate;
    const buffer = audio.createBuffer(1, Math.round(rate * interval), rate);
    const samples = buffer.getChannelData(0);
    const length = count ? 0.16 : 0.045;
    for (let i = 0; i < rate * length; i++) {
      const t = i / rate;
      samples[i] = 0.14 * Math.sin(2 * Math.PI * hz * t) * (1 - t / length) ** (count ? 1 : 3);
    }
    beat = audio.createBufferSource();
    beat.buffer = buffer;
    beat.loop = true;
    beat.connect(audio.destination);
    beat.start();
    if (count) beat.stop(audio.currentTime + count * interval);
  }

  function start() {
    stop();
    if (!prefs.enabled) return;
    unlock();
    if (audio) {
      try { play(1200, 60 / tempo(prefs.bpm)); } catch { stop(); }
    }
  }
  return { settings, save, unlock, warn, start, stop };
})();
