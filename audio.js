export class AudioEngine {
  constructor() { this.ctx = null; this.enabled = true; }
  unlock() {
    if (!this.enabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx ||= new Ctx();
      if (this.ctx.state === "suspended") this.ctx.resume();
    } catch {}
  }
  tone(freq=520, duration=.08, type="sine", volume=.035, endFreq=null) {
    if (!this.enabled) return;
    this.unlock(); if (!this.ctx) return;
    const now=this.ctx.currentTime, osc=this.ctx.createOscillator(), gain=this.ctx.createGain();
    osc.type=type; osc.frequency.setValueAtTime(freq,now);
    if(endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(30,endFreq),now+duration);
    gain.gain.setValueAtTime(.0001,now); gain.gain.exponentialRampToValueAtTime(volume,now+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.connect(gain); gain.connect(this.ctx.destination); osc.start(now); osc.stop(now+duration+.02);
  }
  click(){this.tone(650,.055,"sine",.025,430)}
  coin(){this.tone(880,.12,"triangle",.04,1320);setTimeout(()=>this.tone(1180,.12,"sine",.025,1550),65)}
  success(){this.tone(520,.12,"sine",.035,780);setTimeout(()=>this.tone(780,.16,"sine",.03,1050),100)}
  alert(){this.tone(340,.18,"triangle",.035,240)}
  toggle(){this.enabled=!this.enabled;if(this.enabled)this.click();return this.enabled}
}
