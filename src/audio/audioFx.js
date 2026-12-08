import * as Tone from 'tone';

export const AudioFX = {
    enabled: true,
    ready: false,
    synth: null,
    poly: null,
    noise: null,

    init() {
        if (this.ready || typeof Tone === 'undefined') return;
        try {
            Tone.start();
            this.synth = new Tone.Synth({
                oscillator: { type: 'sine' },
                envelope: { attack: 0.01, decay: 0.12, sustain: 0.0, release: 0.1 }
            }).toDestination();
            this.synth.volume.value = -14;

            this.poly = new Tone.PolySynth(Tone.Synth, {
                oscillator: { type: 'triangle' },
                envelope: { attack: 0.02, decay: 0.25, sustain: 0.1, release: 0.35 }
            }).toDestination();
            this.poly.volume.value = -16;

            this.noise = new Tone.NoiseSynth({
                noise: { type: 'brown' },
                envelope: { attack: 0.02, decay: 0.6, sustain: 0.0, release: 0.4 }
            }).toDestination();
            this.noise.volume.value = -12;

            this.ready = true;
        } catch (e) {
            console.warn('Audio init skipped:', e);
        }
    },

    playPickup(pitch = 'C5') {
        if (!this.enabled) return;
        if (!this.ready) this.init();
        try {
            this.synth && this.synth.triggerAttackRelease(pitch, '32n');
        } catch (_) {}
    },

    playBuild() {
        if (!this.enabled) return;
        if (!this.ready) this.init();
        try {
            this.poly && this.poly.triggerAttackRelease(['C4', 'E4', 'G4'], '16n');
        } catch (_) {}
    },

    playEvolve() {
        if (!this.enabled) return;
        if (!this.ready) this.init();
        try {
            this.poly && this.poly.triggerAttackRelease(['C4', 'E4', 'G4', 'B4', 'C5'], '8n');
        } catch (_) {}
    },

    playHit() {
        if (!this.enabled) return;
        if (!this.ready) this.init();
        try {
            this.synth && this.synth.triggerAttackRelease('A2', '32n');
        } catch (_) {}
    },

    playNuke() {
        if (!this.enabled) return;
        if (!this.ready) this.init();
        try {
            this.noise && this.noise.triggerAttackRelease('1n');
            this.poly && this.poly.triggerAttackRelease(['C2', 'G2', 'C3'], '2n');
        } catch (_) {}
    }
};
