/* ==========================================================================
   Shadow Route — Procedural Web Audio Engine (Dark Stealth Atmosphere & SFX)
   ========================================================================== */

(function (global) {
  "use strict";

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.musicNodes = [];
      this.musicRunning = false;
      this.muted = false;
      this.volume = 0.45;
      this.lastFootstepTime = 0;
      this.lastAlertTime = 0;
    }

    _ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;
        this.masterGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.32;
        this.musicGain.connect(this.masterGain);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.7;
        this.sfxGain.connect(this.masterGain);
      }

      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return true;
    }

    startMusic() {
      if (!this._ensureContext() || this.musicRunning) return;
      this.musicRunning = true;

      const ctx = this.ctx;

      // Deep dark drone (C2 + slight detune)
      const oscA = ctx.createOscillator();
      oscA.type = "sawtooth";
      oscA.frequency.value = 55; // A1

      const oscB = ctx.createOscillator();
      oscB.type = "triangle";
      oscB.frequency.value = 55.35;

      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 140;
      filter.Q.value = 2.5;

      // Slow breathing LFO on filter cutoff
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = 48;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.28;

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(droneGain);
      droneGain.connect(this.musicGain);

      // Faint eerie stealth pad (fifth above)
      const pad = ctx.createOscillator();
      pad.type = "sine";
      pad.frequency.value = 164.81; // E3
      const padGain = ctx.createGain();
      padGain.gain.value = 0.045;
      pad.connect(padGain);
      padGain.connect(this.musicGain);

      oscA.start();
      oscB.start();
      lfo.start();
      pad.start();

      this.musicNodes = [oscA, oscB, lfo, pad];
    }

    stopMusic() {
      if (!this.musicRunning) return;
      this.musicNodes.forEach((n) => {
        try {
          n.stop();
        } catch (_err) {}
      });
      this.musicNodes = [];
      this.musicRunning = false;
    }

    setVolume(val) {
      const v = Math.max(0, Math.min(1, Number(val)));
      this.volume = Number.isFinite(v) ? v : 0.45;
      if (this.masterGain && !this.muted) {
        this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(
          this.muted ? 0 : this.volume,
          this.ctx.currentTime,
          0.04
        );
      }
      return this.muted;
    }

    playFootstep(inShadow) {
      if (!this._ensureContext() || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this.lastFootstepTime < 0.26) return;
      this.lastFootstepTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(inShadow ? 78 : 96, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.055);

      gain.gain.setValueAtTime(inShadow ? 0.06 : 0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.07);
    }

    playAlert(high = false) {
      if (!this._ensureContext() || this.muted) return;
      const now = this.ctx.currentTime;
      if (now - this.lastAlertTime < 0.55) return;
      this.lastAlertTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = high ? "sawtooth" : "triangle";
      const startFreq = high ? 520 : 340;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 1.45, now + 0.16);

      gain.gain.setValueAtTime(high ? 0.14 : 0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    playVictory() {
      if (!this._ensureContext() || this.muted) return;
      const now = this.ctx.currentTime;
      const notes = [330, 440, 554.37, 659.25];
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "triangle";
        const t = now + i * 0.09;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.45);
      });
    }

    playDefeat() {
      if (!this._ensureContext() || this.muted) return;
      const now = this.ctx.currentTime;
      const notes = [220, 174.61, 130.81];
      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = "sawtooth";
        const t = now + i * 0.12;
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + 0.28);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }
  }

  global.ShadowRoute = global.ShadowRoute || {};
  global.ShadowRoute.AudioEngine = AudioEngine;
})(window);
