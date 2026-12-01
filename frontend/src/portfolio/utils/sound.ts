import { ORBIT_GATE, SOUND, SOUNDS, type CueId, type SoundId } from "../data/sound";

// The portfolio's sound engine: a module singleton over one AudioContext (Web Audio, because iOS ignores
// HTMLMediaElement.volume — the same reason as the invitation's player, re-implemented here per the product
// boundary). Nothing plays before the visitor's first click / tap / key (browser autoplay policy): `unlockSound`
// creates or resumes the context and lazily fetches + decodes every clip.

type Voice = { src: AudioBufferSourceNode; gain: GainNode; endsAt: number };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const buffers = new Map<SoundId, AudioBuffer[]>();
let loading: Promise<void> | null = null;
const voices = new Map<CueId, Voice[]>();
const lastPlay = new Map<CueId, number>();

// ---------- enabled store (localStorage "portfolio-sound": "on" | "off"; missing = on) ----------

function readEnabled(): boolean {
  try {
    const v = window.localStorage.getItem(SOUND.storageKey);
    return v === null ? SOUND.defaultOn : v === "on";
  } catch {
    return SOUND.defaultOn;   // storage disabled (Safari private mode)
  }
}

let enabled = typeof window === "undefined" ? SOUND.defaultOn : readEnabled();
const listeners = new Set<() => void>();

export const isSoundEnabled = () => enabled;
export const isSoundUnlocked = () => ctx !== null && ctx.state === "running";

export function subscribeSound(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const emit = () => listeners.forEach((cb) => cb());

// iOS: Web Audio follows the ringer switch by default, so a phone on silent hears nothing. The "playback" audio
// session (Safari 16.4+, secure contexts only) plays through it, but pauses other apps' audio too, so it's held
// only while sound is on.
function setAudioSession(on: boolean) {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (!session) return;
  try {
    session.type = on ? "playback" : "auto";
  } catch {
    // unsupported value
  }
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (ctx) setAudioSession(on);
  try {
    window.localStorage.setItem(SOUND.storageKey, on ? "on" : "off");
  } catch {
    // not persisted; the in-memory value still applies
  }
  if (ctx && master) {
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(on ? SOUND.master : 0, t + SOUND.toggleFadeSec);
  }
  if (!on) setLoop("orbit", false);
  emit();
}

// ---------- context + loading ----------

async function loadAll(c: AudioContext) {
  const entries = Object.entries(SOUNDS) as [SoundId, readonly string[]][];
  await Promise.all(
    entries.map(async ([id, urls]) => {
      const decoded = await Promise.all(
        urls.map(async (url) => {
          try {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`${res.status}`);
            return await c.decodeAudioData(await res.arrayBuffer());
          } catch (err) {
            console.warn(`[sound] skipped ${url}:`, err);
            return null;
          }
        }),
      );
      const ok = decoded.filter((b): b is AudioBuffer => b !== null);
      if (ok.length) buffers.set(id, ok);
    }),
  );
}

// Call from inside a user gesture (pointerdown / keydown / touchend). Safe to call repeatedly.
export function unlockSound() {
  if (typeof window === "undefined") return;
  if (!ctx) {
    setAudioSession(enabled);   // before the context exists, so it starts in that session
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = enabled ? SOUND.master : 0;
    master.connect(ctx.destination);
    ctx.addEventListener("statechange", emit);
  }
  // "suspended" before the first gesture; iOS also leaves it "interrupted" after a lock, a call or another app's
  // audio, and a resume outside a gesture can fail there, so every gesture tries again (useSoundUnlock)
  if (ctx.state !== "running" && ctx.state !== "closed" && !document.hidden) void ctx.resume();
  loading ??= loadAll(ctx);
  emit();
}

// Hidden tab: suspend; visible again: resume (only once unlocked).
export function setSoundVisible(visible: boolean) {
  if (!ctx) return;
  if (visible) void ctx.resume();
  else void ctx.suspend();
}

// ---------- one-shot cues ----------

function stopVoice(v: Voice, c: AudioContext) {
  const t = c.currentTime;
  v.gain.gain.cancelScheduledValues(t);
  v.gain.gain.setValueAtTime(v.gain.gain.value, t);
  v.gain.gain.linearRampToValueAtTime(0, t + SOUND.cutFadeSec);
  try {
    v.src.stop(t + SOUND.cutFadeSec + 0.005);
  } catch {
    // already stopped
  }
}

// opts.delaySec: added to the cue's own delaySec (e.g. to land on a CSS transition-delay)
export function playSound(id: CueId, opts: { rate?: number; pan?: number; delaySec?: number } = {}) {
  if (!ctx || !master || !enabled || ctx.state !== "running") return;
  const list = buffers.get(id);
  if (!list) return;   // not decoded yet (or the file isn't there): dropped
  const cfg = SOUND.cues[id];
  const now = performance.now();
  if (cfg.minIntervalMs && now - (lastPlay.get(id) ?? -Infinity) < cfg.minIntervalMs) return;
  lastPlay.set(id, now);

  const t = ctx.currentTime;
  const active = (voices.get(id) ?? []).filter((v) => v.endsAt > t);
  while (active.length >= cfg.voices) stopVoice(active.shift()!, ctx);

  const src = ctx.createBufferSource();
  src.buffer = list[Math.floor(Math.random() * list.length)];
  const range = "rate" in cfg ? cfg.rate : undefined;
  src.playbackRate.value = opts.rate ?? (range ? range[0] + Math.random() * (range[1] - range[0]) : 1);
  const gain = ctx.createGain();
  gain.gain.value = cfg.gain;
  if (opts.pan && typeof ctx.createStereoPanner === "function") {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, opts.pan));
    src.connect(gain).connect(panner).connect(master);
  } else src.connect(gain).connect(master);
  const at = t + ("delaySec" in cfg ? cfg.delaySec : 0) + Math.max(0, opts.delaySec ?? 0);
  src.start(at);
  active.push({ src, gain, endsAt: at + src.buffer.duration / src.playbackRate.value });
  voices.set(id, active);
}

// ---------- the orbit loop (gated) ----------

const loopState = {
  src: null as AudioBufferSourceNode | null,
  gain: null as GainNode | null,
  startedAt: 0,      // ctx time the current source started
  offset: 0,         // buffer offset it started from
  playhead: ORBIT_GATE.trimSec as number,   // where to resume after a stop
  level: null as GainNode | null,   // the distance level (setLoopLevel), after the gate's fade gain
  stopTimer: 0,
  on: false,
};

// The orbit loop's distance level, 0…1 (smoothed); applied on its own node so it never fights the gate's fades.
export function setLoopLevel(id: "orbit", level: number) {
  void id;
  const s = loopState;
  if (!ctx || !s.level) return;
  s.level.gain.setTargetAtTime(Math.max(0, Math.min(1, level)), ctx.currentTime, ORBIT_GATE.distance.smoothSec);
}

function stopLoopSource() {
  const s = loopState;
  if (!s.src || !ctx) return;
  const buf = s.src.buffer!;
  const span = buf.duration - 2 * ORBIT_GATE.trimSec;
  const elapsed = ctx.currentTime - s.startedAt;
  s.playhead = ORBIT_GATE.trimSec + ((s.offset - ORBIT_GATE.trimSec + elapsed) % span);
  try {
    s.src.stop();
  } catch {
    // already stopped
  }
  s.src.disconnect();
  s.src = null;
}

export function setLoop(id: "orbit", on: boolean) {
  const s = loopState;
  if (on === s.on) return;
  const buf = buffers.get(id)?.[0];
  // not unlocked / not decoded yet: stay "off", so the next gate opening tries again
  if (!ctx || !master || !buf) return;
  s.on = on;
  const t = ctx.currentTime;
  if (!s.gain) {
    s.gain = ctx.createGain();
    s.gain.gain.value = 0;
    s.level = ctx.createGain();
    s.gain.connect(s.level).connect(master);
  }
  window.clearTimeout(s.stopTimer);
  const g = s.gain.gain;
  g.cancelScheduledValues(t);
  g.setValueAtTime(g.value, t);
  if (on) {
    if (!enabled || ctx.state !== "running") {
      s.on = false;
      return;
    }
    if (!s.src) {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.loopStart = ORBIT_GATE.trimSec;
      src.loopEnd = buf.duration - ORBIT_GATE.trimSec;
      src.connect(s.gain);
      s.offset = s.playhead;
      s.startedAt = t;
      src.start(t, s.offset);
      s.src = src;
    }
    g.linearRampToValueAtTime(ORBIT_GATE.gain, t + ORBIT_GATE.fadeInSec);
  } else {
    g.linearRampToValueAtTime(0, t + ORBIT_GATE.fadeOutSec);
    s.stopTimer = window.setTimeout(stopLoopSource, (ORBIT_GATE.fadeOutSec + ORBIT_GATE.stopAfterSec) * 1000);
  }
}

