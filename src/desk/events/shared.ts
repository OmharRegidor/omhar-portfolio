/** Plays a short original tune on a loop, made in code. Returns how to stop it. */
export function melody(ac: AudioContext, notes: [beat: number, hz: number][], beat: number, loop: number, type: OscillatorType, volume = 0.02) {
  const out = ac.createGain(); out.gain.value = volume; out.connect(ac.destination);
  let from = ac.currentTime + 0.1, on = true;
  const plan = () => {
    if (!on) return;
    for (const [b, hz] of notes) for (const [mul, amp] of [[1, 1], [2, 0.32], [3, 0.1]] as const) {
      const o = ac.createOscillator(), g = ac.createGain(), at = from + b * beat;
      o.type = type; o.frequency.value = hz * mul; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(amp, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.7);
      o.connect(g).connect(out); o.start(at); o.stop(at + 1.8);
    }
    from += loop * beat;
  };
  plan(); const id = window.setInterval(() => { if (from - ac.currentTime < loop * beat * 0.5) plan(); }, 700);
  return () => { on = false; clearInterval(id); out.gain.linearRampToValueAtTime(0, ac.currentTime + 0.3); setTimeout(() => out.disconnect(), 400); };
}
