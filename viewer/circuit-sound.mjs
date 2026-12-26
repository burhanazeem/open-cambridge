// Synthesized engine pulses and tire noise. No recordings or music.
// The audio context is created only when the sound button is pressed.
export function engine() {
  const ctx = new AudioContext(),
    master = ctx.createGain(),
    low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = 480;
  low.Q.value = 0.6;
  master.gain.value = 0;
  master.connect(ctx.destination);
  low.connect(master);
  const tones = [1, 2, 3, 4.02].map((ratio, i) => {
    const pulse = ctx.createOscillator(),
      amp = ctx.createGain();
    pulse.type = i === 0 ? "triangle" : "sawtooth";
    amp.gain.value = [0.5, 0.18, 0.08, 0.045][i];
    pulse.connect(amp).connect(low);
    pulse.start();
    return { pulse, ratio };
  });
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
    s = b.getChannelData(0);
  for (let i = 0; i < s.length; i++) s[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource(),
    tires = ctx.createGain(),
    friction = ctx.createBiquadFilter();
  friction.type = "bandpass";
  friction.frequency.value = 1150;
  noise.buffer = b;
  noise.loop = true;
  noise.connect(friction).connect(tires).connect(master);
  noise.start();
  return function (moving, speed, gas, boost, bump, brake) {
    const t = ctx.currentTime;
    master.gain.setTargetAtTime(moving ? 0.18 : 0, t, 0.05);
    if (!moving) return;
    const gear = Math.min(5, Math.floor(speed / 35)),
      rev = 29 + speed * 0.36 + (speed - gear * 35) * 1.26;
    for (const { pulse, ratio } of tones) pulse.frequency.setTargetAtTime(rev * ratio, t, 0.07);
    low.frequency.setTargetAtTime(boost ? 1200 : gas ? 730 : 330, t, 0.1);
    tires.gain.setTargetAtTime(bump ? 0.83 : (brake ? 0.25 : 0.075) * Math.min(1, speed / 108), t, 0.05);
  };
}
