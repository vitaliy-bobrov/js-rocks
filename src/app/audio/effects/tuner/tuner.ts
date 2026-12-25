import { signal } from '@angular/core';
import type { Active } from '@audio/interfaces/active.interface';
import type { AudioContext } from 'standardized-audio-context';
import { AnalyserNode, BiquadFilterNode } from 'standardized-audio-context';
import { Effect } from '../effect';
import type { Note, TunerResponseMessage } from './tuner.interface';
import { createTunerWorker } from './tuner.worker-factory';

export class Tuner extends Effect<Active> {
  private static readonly emptyNote: Note = {
    symbol: '',
    frequency: null,
    octave: null,
    cents: null
  };
  private worker: Worker;
  private preHPFilter: BiquadFilterNode<AudioContext>;
  private analyserNode: AnalyserNode<AudioContext>;
  private readonly noteState = signal<Note>(Tuner.emptyNote);
  private pitchTimer: ReturnType<typeof setInterval> | null = null;

  get note(): Note {
    return this.noteState();
  }

  constructor(
    context: AudioContext,
    id: string,
    protected defaults: Active
  ) {
    super(context, id);

    this.preHPFilter = new BiquadFilterNode(context, {
      type: 'highpass',
      Q: Math.SQRT1_2,
      frequency: 20
    });

    this.analyserNode = new AnalyserNode(context, {
      fftSize: 4096
    });

    this.processor = [this.preHPFilter, this.analyserNode];
    this.connectNodes(this.processor);
    this.applyDefaults();

    this.worker = createTunerWorker();
    this.worker.onmessage = ({ data }: TunerResponseMessage) => {
      if (this.isBypassEnabled) {
        return;
      }

      this.noteState.set(data.note ?? Tuner.emptyNote);
    };
  }

  toggleBypass() {
    super.toggleBypass();

    if (this.isBypassEnabled) {
      this.stopPitchDetection();
      this.noteState.set(Tuner.emptyNote);
    } else {
      this.startPitchDetection();
    }
  }

  dispose() {
    this.stopPitchDetection();
    super.dispose();

    this.worker.terminate();
  }

  private startPitchDetection(): void {
    if (this.pitchTimer) {
      return;
    }

    this.pitchTimer = setInterval(() => this.detectPitch(), 300);
  }

  private stopPitchDetection(): void {
    if (!this.pitchTimer) {
      return;
    }

    clearInterval(this.pitchTimer);
    this.pitchTimer = null;
  }

  private detectPitch() {
    const buffer = new Uint8Array(this.analyserNode.frequencyBinCount);
    this.analyserNode.getByteTimeDomainData(buffer);

    this.worker.postMessage({ buffer, sampleRate: this.sampleRate });
  }
}
