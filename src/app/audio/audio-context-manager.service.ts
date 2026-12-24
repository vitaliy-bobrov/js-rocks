import { moveItemInArray } from '@angular/cdk/drag-drop';
import type { OnDestroy } from '@angular/core';
import { Injectable } from '@angular/core';
import { clamp } from '@audio/utils';
import { LocalStorageService } from '@shared/storage/local-storage.service';
import { BehaviorSubject } from 'rxjs';
import {
  AudioContext,
  GainNode,
  MediaStreamAudioDestinationNode,
  MediaStreamAudioSourceNode
} from 'standardized-audio-context';
import type { CabinetInfo } from './effects/cabinet';
import type { Effect } from './effects/effect';
import type { Active } from './interfaces/active.interface';
import type { AudioIO } from './interfaces/audio-io.interface';
import type { Preset } from './preset-manager.service';

interface WapPluginInstance {
  loadGui(): Promise<Node>;
  load(): Promise<Effect<Active>>;
}

type WapPluginConstructor = new (
  context: AudioContext,
  url: string
) => WapPluginInstance;

interface MediaElementWithSinkId extends HTMLMediaElement {
  readonly sinkId: string;
  setSinkId(deviceId: string): Promise<void>;
}

interface AudioConstraints extends MediaTrackConstraints {
  latency?: number;
}

@Injectable()
export class AudioContextManager implements OnDestroy {
  static readonly CURRENT_INPUT_KEY = 'jsr_current_input';
  static readonly CURRENT_OUTPUT_KEY = 'jsr_current_output';
  private static readonly WAP_SDK_URL =
    'https://wasabi.i3s.unice.fr/WebAudioPluginBank/sdk/WebAudioSDK.js';

  context: AudioContext;
  private effects: Effect<Active>[] = [];
  private lineInSource: MediaStreamAudioSourceNode<AudioContext>;
  private audioElement = new Audio();
  private destination: MediaStreamAudioDestinationNode<AudioContext>;
  private masterGain: GainNode<AudioContext>;
  private masterSub$ = new BehaviorSubject(0);
  private inputSub$ = new BehaviorSubject<string>(null);
  private outputSub$ = new BehaviorSubject<string>(null);
  private inputs: AudioIO[] = [];
  private outputs: AudioIO[] = [];
  private createNewStream = true;
  private isWapSdkLoaded = false;

  private get sinkAudioElement(): MediaElementWithSinkId {
    return this.audioElement as unknown as MediaElementWithSinkId;
  }

  readonly master$ = this.masterSub$.asObservable();
  readonly input$ = this.inputSub$.asObservable();
  readonly output$ = this.outputSub$.asObservable();

  /**
   * Whether the audio stream source is currently active.
   */
  private active = false;

  set master(value: number) {
    const gain = clamp(0, 1, value);
    this.masterSub$.next(gain);
    this.masterGain.gain.setTargetAtTime(gain, this.context.currentTime, 0.01);
  }

  get inputDevices(): AudioIO[] {
    return this.inputs;
  }

  get outputDevices(): AudioIO[] {
    return this.outputs;
  }

  private get mediaDevices(): MediaDevices {
    return (navigator as unknown as Navigator).mediaDevices;
  }

  constructor(private storage: LocalStorageService) {
    if ('enumerateDevices' in this.mediaDevices) {
      void this.getIODevices();
      this.mediaDevices.addEventListener('devicechange', () => {
        void this.handleDeviceChange();
      });
    }

    this.context = new AudioContext({
      latencyHint: 'interactive'
    });
    this.destination = new MediaStreamAudioDestinationNode(this.context);
    this.masterGain = new GainNode(this.context);
    this.masterGain.connect(this.destination);
    this.masterSub$.next(1);
  }

  private async handleDeviceChange(): Promise<void> {
    await this.getIODevices();

    // Check if current input/output exist.
    // If previous input/output is not available reset it.
    if (
      this.inputSub$.value &&
      !this.inputs.find(input => input.label === this.inputSub$.value)
    ) {
      await this.changeInputDevice(null);
    }

    if (
      this.outputSub$.value &&
      !this.outputs.find(output => output.label === this.outputSub$.value)
    ) {
      await this.changeOutputDevice(this.outputs[0]?.id);
    }
  }

  /**
   * Starts a stream with audio data. Creates a new stream
   * during the first execution or after input device update.
   */
  async plugLineIn(): Promise<void> {
    try {
      if (this.createNewStream) {
        this.disconnectAll();
        const deviceInfo = this.inputSub$.value
          ? { deviceId: this.inputSub$.value }
          : {};
        const audioConstraints: AudioConstraints = {
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false,
          latency: 0,
          ...deviceInfo
        };
        const mediaStream = await this.mediaDevices.getUserMedia({
          audio: audioConstraints
        });

        // Updating the input device again as there is
        // no guarantee the selected device will be used.
        const track = mediaStream.getAudioTracks()[0];
        this.saveInput(track.label);

        this.lineInSource = new MediaStreamAudioSourceNode(this.context, {
          mediaStream
        });
        this.createNewStream = false;

        this.audioElement.srcObject = this.destination.stream;
        this.saveOutput();
        void this.audioElement.play();

        this.connectAll();
      }
    } catch (err) {
      // TODO: Show errors to the user.
      console.error(err);
    }

    if (this.context.state === 'suspended') {
      await this.context.resume();
    }

    this.active = true;
  }

  async unplugLineIn(): Promise<void> {
    if (this.context.state === 'running') {
      await this.context.suspend();
    }
    this.audioElement.pause();
    this.active = false;
  }

  addEffect(effect: Effect<Active>, post = false): void {
    this.disconnectAll();

    if (post) {
      this.effects.push(effect);
    } else {
      this.effects.splice(-1, 0, effect);
    }

    this.connectAll();
  }

  async addWapEffect(
    url: string,
    symbol: string
  ): Promise<{ node: Effect<Active>; pluginUI: Node }> {
    if (!this.isWapSdkLoaded) {
      await this.addScript(AudioContextManager.WAP_SDK_URL);
      this.isWapSdkLoaded = true;
    }

    const pluginUrl = `${url}/main.js`;
    await this.addScript(pluginUrl);
    const pluginConstructors = window as unknown as Record<
      string,
      WapPluginConstructor
    >;
    const plugin = new pluginConstructors[symbol](this.context, url);
    const pluginUI = await plugin.loadGui();
    console.log(pluginUI);
    const node = await plugin.load();
    console.log(node);
    this.addEffect(node);

    return {
      node,
      pluginUI
    };
  }

  private async addScript(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const scriptTag = document.createElement('script');
      scriptTag.async = true;
      scriptTag.onload = () => resolve();
      scriptTag.onerror = reject;
      scriptTag.src = url;
      document.head.insertBefore(scriptTag, document.head.firstChild);
    });
  }

  removeEffect(effect: Effect<Active>): void {
    this.disconnectAll();
    this.effects = this.effects.filter(eff => eff !== effect);
    this.connectAll();
  }

  moveEffect(previousIndex: number, currentIndex: number): void {
    this.disconnectAll();
    moveItemInArray(this.effects, previousIndex, currentIndex);
    this.connectAll();
  }

  connectAll(): void {
    if (this.effects.length) {
      if (this.lineInSource) {
        this.lineInSource.connect(this.effects[0].input);
      }

      for (let i = this.effects.length - 1; i > 0; --i) {
        this.effects[i - 1].connect(this.effects[i]);
      }

      this.effects[this.effects.length - 1].output.connect(this.masterGain);
    } else if (this.lineInSource) {
      this.lineInSource.connect(this.masterGain);
    }
  }

  disconnectAll(): void {
    if (this.lineInSource) {
      this.lineInSource.disconnect();
    }

    for (const effect of this.effects) {
      effect.disconnect();
    }
  }

  takeSnapshot(): Preset {
    if (!this.effects.length) {
      return;
    }

    const cabinet = this.effects[
      this.effects.length - 1
    ].takeSnapshot() as CabinetInfo;
    cabinet.params.volume = this.masterSub$.value;

    const snapshot: Preset = {
      cabinet,
      pedals: []
    };

    for (let i = 0; i < this.effects.length - 1; i++) {
      const effectParams = this.effects[i].takeSnapshot();
      snapshot.pedals.push(effectParams);
    }

    return snapshot;
  }

  ngOnDestroy(): void {
    this.masterSub$.complete();
    this.inputSub$.complete();
    this.outputSub$.complete();
  }

  async changeInputDevice(id: string | null): Promise<void> {
    if (this.inputSub$.value !== id) {
      this.inputSub$.next(id);
      this.createNewStream = this.active;

      // If audio is enabled
      if (this.active) {
        await this.unplugLineIn();
        await this.plugLineIn();
      } else {
        await this.plugLineIn();
        await this.unplugLineIn();
      }
    }
  }

  async changeOutputDevice(id: string): Promise<void> {
    if (this.outputSub$.value !== id) {
      this.disconnectAll();
      try {
        await this.sinkAudioElement.setSinkId(id);
        this.saveOutput();
      } catch (err) {
        // TODO: Show errors to the user.
        console.error(err);
      }
      this.connectAll();
    }
  }

  private async getIODevices(): Promise<void> {
    const devices = await this.mediaDevices.enumerateDevices();
    this.inputs = [];
    this.outputs = [];
    let inputIndex = 0;
    let outputIndex = 0;

    for (const device of devices) {
      if (device.kind === 'audioinput') {
        this.inputs.push({
          id: device.deviceId,
          label: device.label || `Microphone ${++inputIndex}`
        });
      }

      if (device.kind === 'audiooutput') {
        this.outputs.push({
          id: device.deviceId,
          label: device.label || `Speakers ${++outputIndex}`
        });
      }
    }

    const previousInput = this.storage.getItem(
      AudioContextManager.CURRENT_INPUT_KEY
    );

    if (
      previousInput &&
      this.inputs.some(input => input.label === previousInput)
    ) {
      this.inputSub$.next(this.inputDeviceIdByLabel(previousInput));
    }

    const previousOutput = this.storage.getItem(
      AudioContextManager.CURRENT_OUTPUT_KEY
    );

    let outputDeviceId: string;

    if (
      previousOutput &&
      this.outputs.some(output => output.label === previousOutput)
    ) {
      outputDeviceId = this.outputDeviceIdByLabel(previousOutput);
    } else if (this.outputs.length) {
      outputDeviceId = this.outputs[0].id;
    }

    if (!outputDeviceId) {
      return;
    }

    try {
      this.outputSub$.next(outputDeviceId);
      await this.sinkAudioElement.setSinkId(outputDeviceId);
    } catch (err) {
      // TODO: Show errors to the user.
      console.error(err);
    }
  }

  private inputDeviceIdByLabel(label: string) {
    return this.inputs.find(input => input.label === label)?.id;
  }

  private outputDeviceIdByLabel(label: string) {
    return this.outputs.find(input => input.label === label)?.id;
  }

  private saveInput(label: string) {
    this.inputSub$.next(this.inputDeviceIdByLabel(label));
    this.storage.setItem(AudioContextManager.CURRENT_INPUT_KEY, label);
  }

  private saveOutput() {
    const id = this.sinkAudioElement.sinkId;
    const label = this.outputs.find(output => output.id === id)?.label ?? '';
    this.outputSub$.next(id);
    this.storage.setItem(AudioContextManager.CURRENT_OUTPUT_KEY, label);
  }
}
