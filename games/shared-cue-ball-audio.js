const EMPTY_LABELS = Object.freeze({ on: "Sound on", off: "Sound off", toggle: "Toggle game sounds" });

export function mapCueBallEvents(events, frameCount) {
  const count = Math.max(0, Math.floor(Number(frameCount) || 0));
  const frames = Array.from({ length: count }, () => ({ ball: 0, rail: 0, pocket: 0 }));
  if (!count || !Array.isArray(events)) return frames;

  for (const event of events) {
    if (!event || !["ball", "rail", "pocket"].includes(event.type)) continue;
    const step = Math.max(0, Math.floor(Number(event.step) || 0));
    const frameIndex = Math.min(count - 1, Math.floor(step / 4) + 1);
    const strength = Math.max(0, Math.min(1, Number(event.strength) || 0));
    frames[frameIndex][event.type] = Math.max(frames[frameIndex][event.type], strength);
  }
  return frames;
}

export function createCueBallAudio(button, getLabels = () => EMPTY_LABELS) {
  let enabled = true;
  let context = null;
  let masterGain = null;
  let cachedNoise = null;
  const lastPlayed = { ball: -Infinity, rail: -Infinity, pocket: -Infinity };

  function currentLabels() {
    try {
      return (typeof getLabels === "function" ? getLabels() : getLabels) || EMPTY_LABELS;
    } catch {
      return EMPTY_LABELS;
    }
  }

  function refreshLabel() {
    if (!button) return;
    const labels = currentLabels();
    button.textContent = "♫ " + (enabled ? labels.on : labels.off);
    button.setAttribute("aria-pressed", String(enabled));
    button.setAttribute("aria-label", labels.toggle || EMPTY_LABELS.toggle);
    button.title = labels.toggle || EMPTY_LABELS.toggle;
  }

  function getContext() {
    if (!enabled || typeof window === "undefined") return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    try {
      if (!context) {
        context = new AudioContextClass();
        masterGain = context.createGain();
        masterGain.gain.setValueAtTime(0.42, context.currentTime);
        masterGain.connect(context.destination);
      }
      if (context.state === "suspended") context.resume().catch(() => {});
      return context;
    } catch {
      return null;
    }
  }

  function getNoiseBuffer(ctx) {
    if (cachedNoise && cachedNoise.sampleRate === ctx.sampleRate) return cachedNoise;
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.18));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) channel[index] = (Math.random() * 2 - 1) * 0.72;
    cachedNoise = buffer;
    return buffer;
  }

  function tone(ctx, startHz, endHz, duration, level, wave = "triangle") {
    const oscillator = ctx.createOscillator();
    const envelope = ctx.createGain();
    const now = ctx.currentTime;
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(Math.max(35, startHz), now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(35, endHz), now + duration);
    envelope.gain.setValueAtTime(Math.max(0.0001, level), now);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(envelope);
    envelope.connect(masterGain);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.005);
  }

  function noise(ctx, duration, level, filterType, frequency) {
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const envelope = ctx.createGain();
    const now = ctx.currentTime;
    source.buffer = getNoiseBuffer(ctx);
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, now);
    filter.Q.setValueAtTime(0.7, now);
    envelope.gain.setValueAtTime(Math.max(0.0001, level), now);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(masterGain);
    source.start(now, 0, duration);
    source.stop(now + duration + 0.005);
  }

  function playCue(power = 0.7) {
    const ctx = getContext();
    if (!ctx) return;
    const strength = Math.max(0.28, Math.min(1, Number(power) || 0.7));
    noise(ctx, 0.034, 0.16 * strength, "highpass", 720);
    tone(ctx, 205, 112, 0.075, 0.18 * strength, "triangle");
    tone(ctx, 920, 430, 0.022, 0.045 * strength, "square");
  }

  function playBall(strength = 0.5) {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - lastPlayed.ball < 0.032) return;
    lastPlayed.ball = now;
    const level = Math.max(0.18, Math.min(1, strength || 0.45));
    noise(ctx, 0.018, 0.08 * level, "highpass", 1050);
    tone(ctx, 1480, 690, 0.035, 0.105 * level, "triangle");
    tone(ctx, 760, 390, 0.045, 0.055 * level, "sine");
  }

  function playRail(strength = 0.4) {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - lastPlayed.rail < 0.045) return;
    lastPlayed.rail = now;
    const level = Math.max(0.16, Math.min(1, strength || 0.4));
    noise(ctx, 0.038, 0.07 * level, "lowpass", 1100);
    tone(ctx, 245, 108, 0.082, 0.105 * level, "triangle");
  }

  function playPocket(strength = 0.45) {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - lastPlayed.pocket < 0.075) return;
    lastPlayed.pocket = now;
    const level = Math.max(0.18, Math.min(1, strength || 0.45));
    noise(ctx, 0.075, 0.07 * level, "lowpass", 640);
    tone(ctx, 138, 52, 0.135, 0.13 * level, "sine");
  }

  function playEvents(frameEvents) {
    if (!enabled || !frameEvents) return;
    if (frameEvents.pocket > 0) playPocket(frameEvents.pocket);
    if (frameEvents.ball > 0) playBall(frameEvents.ball);
    if (frameEvents.rail > 0) playRail(frameEvents.rail);
  }

  if (button) {
    button.addEventListener("click", () => {
      enabled = !enabled;
      refreshLabel();
      if (enabled) getContext();
    });
  }
  refreshLabel();

  return {
    playCue,
    playEvents,
    refreshLabel,
    setEnabled(value) {
      enabled = Boolean(value);
      refreshLabel();
      if (enabled) getContext();
    },
    get enabled() {
      return enabled;
    }
  };
}
