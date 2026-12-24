class AudioParamMock {
  value: number;
  connections: unknown[] = [];

  constructor(value = 0) {
    this.value = value;
  }

  setTargetAtTime(value: number): void {
    this.value = value;
  }

  exponentialRampToValueAtTime(value: number): void {
    this.value = value;
  }

  linearRampToValueAtTime(value: number): void {
    this.value = value;
  }

  setValueAtTime(value: number): void {
    this.value = value;
  }

  cancelScheduledValues(): void {
    this.value = this.value;
  }

  cancelAndHoldAtTime(): void {
    this.value = this.value;
  }

  setValueCurveAtTime(): void {
    this.value = this.value;
  }
}

class AudioNodeMock {
  context: AudioContextMock;
  connections: unknown[] = [];

  constructor(context: AudioContextMock) {
    this.context = context;
  }

  connect(destination: unknown): unknown {
    this.connections.push(destination);
    return destination;
  }

  disconnect(): void {
    this.connections = [];
  }
}

class GainNodeMock extends AudioNodeMock {
  gain: AudioParamMock;

  constructor(context: AudioContextMock, options?: { gain?: number }) {
    super(context);
    this.gain = new AudioParamMock(options?.gain ?? 1);
  }
}

class BiquadFilterNodeMock extends AudioNodeMock {
  type: string;
  frequency: AudioParamMock;
  Q: AudioParamMock;
  gain: AudioParamMock;
  detune: AudioParamMock;

  constructor(
    context: AudioContextMock,
    options?: {
      type?: string;
      frequency?: number;
      Q?: number;
      gain?: number;
      detune?: number;
    }
  ) {
    super(context);
    this.type = options?.type ?? 'lowpass';
    this.frequency = new AudioParamMock(options?.frequency ?? 350);
    this.Q = new AudioParamMock(options?.Q ?? 1);
    this.gain = new AudioParamMock(options?.gain ?? 0);
    this.detune = new AudioParamMock(options?.detune ?? 0);
  }
}

class DelayNodeMock extends AudioNodeMock {
  delayTime: AudioParamMock;

  constructor(context: AudioContextMock, options?: { delayTime?: number }) {
    super(context);
    this.delayTime = new AudioParamMock(options?.delayTime ?? 0);
  }
}

class WaveShaperNodeMock extends AudioNodeMock {
  curve: Float32Array | null = null;
  oversample: string;

  constructor(
    context: AudioContextMock,
    options?: { curve?: Float32Array | null; oversample?: string }
  ) {
    super(context);
    this.curve = options?.curve ?? null;
    this.oversample = options?.oversample ?? 'none';
  }
}

class OscillatorNodeMock extends AudioNodeMock {
  type: string;
  frequency: AudioParamMock;
  detune: AudioParamMock;
  periodicWave: unknown = null;
  started = false;
  stopped = false;

  constructor(
    context: AudioContextMock,
    options?: { type?: string; frequency?: number; detune?: number }
  ) {
    super(context);
    this.type = options?.type ?? 'sine';
    this.frequency = new AudioParamMock(options?.frequency ?? 440);
    this.detune = new AudioParamMock(options?.detune ?? 0);
  }

  start(): void {
    this.started = true;
  }

  stop(): void {
    this.stopped = true;
  }

  setPeriodicWave(wave: unknown): void {
    this.periodicWave = wave;
  }
}

class ConstantSourceNodeMock extends AudioNodeMock {
  offset: AudioParamMock;
  started = false;
  stopped = false;

  constructor(context: AudioContextMock, options?: { offset?: number }) {
    super(context);
    this.offset = new AudioParamMock(options?.offset ?? 1);
  }

  start(): void {
    this.started = true;
  }

  stop(): void {
    this.stopped = true;
  }
}

class PeriodicWaveMock {
  context: AudioContextMock;
  real: Iterable<number>;
  imag: Iterable<number>;
  disableNormalization: boolean;

  constructor(
    context: AudioContextMock,
    options: {
      real: Iterable<number>;
      imag: Iterable<number>;
      disableNormalization: boolean;
    }
  ) {
    this.context = context;
    this.real = options.real;
    this.imag = options.imag;
    this.disableNormalization = options.disableNormalization;
  }
}

class IIRFilterNodeMock extends AudioNodeMock {
  feedforward: number[];
  feedback: number[];

  constructor(
    context: AudioContextMock,
    options?: { feedforward?: number[]; feedback?: number[] }
  ) {
    super(context);
    this.feedforward = options?.feedforward ?? [];
    this.feedback = options?.feedback ?? [];
  }
}

class ChannelSplitterNodeMock extends AudioNodeMock {
  numberOfOutputs: number;

  constructor(
    context: AudioContextMock,
    options?: { numberOfOutputs?: number }
  ) {
    super(context);
    this.numberOfOutputs = options?.numberOfOutputs ?? 6;
  }
}

class ChannelMergerNodeMock extends AudioNodeMock {
  numberOfInputs: number;

  constructor(
    context: AudioContextMock,
    options?: { numberOfInputs?: number }
  ) {
    super(context);
    this.numberOfInputs = options?.numberOfInputs ?? 6;
  }
}

class ConvolverNodeMock extends AudioNodeMock {
  buffer: unknown = null;
}

class DynamicsCompressorNodeMock extends AudioNodeMock {
  attack: AudioParamMock;
  knee: AudioParamMock;
  ratio: AudioParamMock;
  release: AudioParamMock;
  threshold: AudioParamMock;

  constructor(
    context: AudioContextMock,
    options?: {
      attack?: number;
      knee?: number;
      ratio?: number;
      release?: number;
      threshold?: number;
    }
  ) {
    super(context);
    this.attack = new AudioParamMock(options?.attack ?? 0.003);
    this.knee = new AudioParamMock(options?.knee ?? 30);
    this.ratio = new AudioParamMock(options?.ratio ?? 12);
    this.release = new AudioParamMock(options?.release ?? 0.25);
    this.threshold = new AudioParamMock(options?.threshold ?? -24);
  }
}

class AnalyserNodeMock extends AudioNodeMock {
  fftSize: number;

  constructor(context: AudioContextMock, options?: { fftSize?: number }) {
    super(context);
    this.fftSize = options?.fftSize ?? 2048;
  }

  get frequencyBinCount(): number {
    return this.fftSize / 2;
  }

  getByteTimeDomainData(buffer: Uint8Array): void {
    buffer.fill(128);
  }
}

class MediaStreamAudioDestinationNodeMock extends AudioNodeMock {
  stream = { id: 'mock-stream' };
}

class MediaStreamAudioSourceNodeMock extends AudioNodeMock {
  mediaStream: unknown;

  constructor(context: AudioContextMock, options?: { mediaStream?: unknown }) {
    super(context);
    this.mediaStream = options?.mediaStream;
  }
}

class AudioContextMock {
  currentTime = 0;
  sampleRate = 44100;
  state = 'suspended';
  destination = {};
  options: unknown;

  constructor(options?: unknown) {
    this.options = options;
  }

  createGain(): GainNodeMock {
    return new GainNodeMock(this);
  }

  resume(): Promise<void> {
    this.state = 'running';
    return Promise.resolve();
  }

  suspend(): Promise<void> {
    this.state = 'suspended';
    return Promise.resolve();
  }

  decodeAudioData(
    buffer: unknown,
    success?: (decoded: unknown) => void,
    error?: (err: unknown) => void
  ): Promise<unknown> {
    if (buffer === 'error') {
      const err = new Error('decode error');
      error?.(err);
      return Promise.resolve(undefined);
    }

    const decoded = { duration: 1, buffer };
    success?.(decoded);
    return Promise.resolve(decoded);
  }
}

export {
  AnalyserNodeMock as AnalyserNode,
  AudioContextMock as AudioContext,
  BiquadFilterNodeMock as BiquadFilterNode,
  ChannelMergerNodeMock as ChannelMergerNode,
  ChannelSplitterNodeMock as ChannelSplitterNode,
  ConstantSourceNodeMock as ConstantSourceNode,
  ConvolverNodeMock as ConvolverNode,
  DelayNodeMock as DelayNode,
  DynamicsCompressorNodeMock as DynamicsCompressorNode,
  GainNodeMock as GainNode,
  IIRFilterNodeMock as IIRFilterNode,
  MediaStreamAudioDestinationNodeMock as MediaStreamAudioDestinationNode,
  MediaStreamAudioSourceNodeMock as MediaStreamAudioSourceNode,
  OscillatorNodeMock as OscillatorNode,
  PeriodicWaveMock as PeriodicWave,
  WaveShaperNodeMock as WaveShaperNode
};
