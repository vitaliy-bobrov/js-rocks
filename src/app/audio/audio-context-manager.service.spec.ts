import { LocalStorageService } from '@shared/storage/local-storage.service';
import type { BehaviorSubject, Observable } from 'rxjs';
import type { AudioContext } from 'standardized-audio-context';

import { AudioContextManager } from './audio-context-manager.service';
import type { Effect } from './effects/effect';
import type { Active } from './interfaces/active.interface';
import type { AudioIO } from './interfaces/audio-io.interface';

interface EffectMock {
  input: { id: string };
  output: { connect: jest.Mock; disconnect: jest.Mock };
  connect: jest.Mock;
  disconnect: jest.Mock;
  takeSnapshot: jest.Mock;
}

interface LineInMock {
  connect: jest.Mock;
  disconnect: jest.Mock;
  connections: unknown[];
  mediaStream?: unknown;
}

interface SinkAudioElement extends HTMLMediaElement {
  sinkId: string;
  setSinkId(deviceId: string): Promise<void>;
}

interface ServiceInternals {
  effects: EffectMock[];
  lineInSource: LineInMock;
  audioElement: SinkAudioElement;
  destination: { stream: unknown };
  masterGain: { connections: unknown[]; gain: { value: number } };
  masterSub$: BehaviorSubject<number>;
  inputSub$: BehaviorSubject<string>;
  outputSub$: BehaviorSubject<string>;
  inputs: AudioIO[];
  outputs: AudioIO[];
  createNewStream: boolean;
  isWapSdkLoaded: boolean;
  active: boolean;
  getIODevices: () => Promise<void>;
  handleDeviceChange: () => Promise<void>;
  addScript: (url: string) => Promise<void>;
  saveInput: (label: string) => void;
  saveOutput: () => void;
  inputDeviceIdByLabel: (label: string) => string;
  outputDeviceIdByLabel: (label: string) => string;
}

interface MediaDevicesMock {
  enumerateDevices: jest.Mock;
  getUserMedia: jest.Mock;
  addEventListener: jest.Mock;
}

const WAP_SDK_URL =
  'https://wasabi.i3s.unice.fr/WebAudioPluginBank/sdk/WebAudioSDK.js';

const flushPromises = (): Promise<void> =>
  new Promise(resolve => {
    setTimeout(resolve, 0);
  });

const latest = <T>(source: Observable<T>): T => {
  let value: T = null;
  const subscription = source.subscribe(item => {
    value = item;
  });

  subscription.unsubscribe();

  return value;
};

const internals = (service: AudioContextManager): ServiceInternals =>
  service as unknown as ServiceInternals;

const setContextState = (context: AudioContext, state: string): void => {
  (context as unknown as { state: string }).state = state;
};

const createEffectMock = (
  snapshot: unknown = { model: 'effect', params: { active: true } }
): EffectMock => ({
  input: { id: 'effect-input' },
  output: { connect: jest.fn(), disconnect: jest.fn() },
  connect: jest.fn(),
  disconnect: jest.fn(),
  takeSnapshot: jest.fn().mockReturnValue(snapshot)
});

const asEffect = (effect: EffectMock): Effect<Active> =>
  effect as unknown as Effect<Active>;

const createLineInMock = (): LineInMock => ({
  connect: jest.fn(),
  disconnect: jest.fn(),
  connections: []
});

describe('AudioContextManager', () => {
  let mediaDevices: MediaDevicesMock;
  let service: AudioContextManager;
  let storage: LocalStorageService;
  let originalMediaDevicesDescriptor: PropertyDescriptor;
  let pluginKeys: string[];
  let deviceChangeListeners: (() => void)[];

  const registerPlugin = (
    symbol: string,
    loadGui: jest.Mock,
    load: jest.Mock
  ): jest.Mock => {
    const pluginConstructor = jest
      .fn()
      .mockImplementation(() => ({ loadGui, load }));
    (window as unknown as Record<string, unknown>)[symbol] = pluginConstructor;
    pluginKeys.push(symbol);
    return pluginConstructor;
  };

  const mockScriptLoads = (
    shouldFail: (src: string) => boolean = () => false
  ) => {
    const scripts: HTMLScriptElement[] = [];
    const insertBeforeSpy = jest
      .spyOn(document.head, 'insertBefore')
      .mockImplementation((newChild: Node): Node => {
        const script = newChild as unknown as HTMLScriptElement;
        scripts.push(script);
        script.dispatchEvent(
          new Event(shouldFail(script.src) ? 'error' : 'load')
        );
        return newChild;
      });

    return { scripts, insertBeforeSpy };
  };

  const defineSetSinkId = (
    targetService: AudioContextManager,
    implementation: (deviceId: string) => Promise<void> = () =>
      Promise.resolve()
  ): jest.Mock => {
    const setSinkId = jest.fn(implementation);
    Object.defineProperty(internals(targetService).audioElement, 'setSinkId', {
      configurable: true,
      writable: true,
      value: setSinkId
    });
    return setSinkId;
  };

  beforeEach(async () => {
    originalMediaDevicesDescriptor = Object.getOwnPropertyDescriptor(
      navigator,
      'mediaDevices'
    );
    pluginKeys = [];
    deviceChangeListeners = [];
    localStorage.clear();
    mediaDevices = {
      enumerateDevices: jest.fn().mockResolvedValue([]),
      getUserMedia: jest.fn(),
      addEventListener: jest.fn((event: string, listener: () => void) => {
        if (event === 'devicechange') {
          deviceChangeListeners.push(listener);
        }
      })
    };
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: mediaDevices
    });
    storage = new LocalStorageService();
    service = new AudioContextManager(storage);

    await flushPromises();
  });

  afterEach(() => {
    for (const key of pluginKeys) {
      Reflect.deleteProperty(window, key);
    }

    jest.restoreAllMocks();
    localStorage.clear();
    Object.defineProperty(
      navigator,
      'mediaDevices',
      originalMediaDevicesDescriptor
    );
  });

  describe('constructor', () => {
    it('should initialize the audio context, destination and subjects', async () => {
      const created = new AudioContextManager(storage);

      await flushPromises();

      const context = created.context as unknown as { options: unknown };
      expect(context.options).toEqual({ latencyHint: 'interactive' });
      expect(latest(created.master$)).toBe(1);
      expect(latest(created.input$)).toBeNull();
      expect(latest(created.output$)).toBeNull();
      expect(created.inputDevices).toEqual([]);
      expect(created.outputDevices).toEqual([]);
      expect(internals(created).masterGain.connections).toContain(
        internals(created).destination
      );
    });

    it('should enumerate devices and listen for device changes on creation', async () => {
      mediaDevices.enumerateDevices.mockClear();
      mediaDevices.addEventListener.mockClear();

      const created = new AudioContextManager(storage);

      await flushPromises();

      expect(created).toBeTruthy();
      expect(mediaDevices.enumerateDevices).toHaveBeenCalledTimes(1);
      expect(mediaDevices.addEventListener).toHaveBeenCalledWith(
        'devicechange',
        expect.any(Function)
      );
    });

    it('should skip device enumeration when enumerateDevices is unavailable', () => {
      const bareMediaDevices = { addEventListener: jest.fn() };
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: bareMediaDevices
      });

      const created = new AudioContextManager(storage);

      expect(created).toBeTruthy();
      expect(bareMediaDevices.addEventListener).not.toHaveBeenCalled();
      expect(created.inputDevices).toEqual([]);
      expect(created.outputDevices).toEqual([]);
    });
  });

  describe('master', () => {
    it('should apply a master value within range to the gain node', () => {
      service.master = 0.5;

      expect(latest(service.master$)).toBe(0.5);
      expect(internals(service).masterGain.gain.value).toBe(0.5);
    });

    it('should clamp master values below zero and above one', () => {
      service.master = -2;
      const lowMaster = latest(service.master$);
      const lowGain = internals(service).masterGain.gain.value;
      service.master = 3;
      const highMaster = latest(service.master$);
      const highGain = internals(service).masterGain.gain.value;

      expect(lowMaster).toBe(0);
      expect(lowGain).toBe(0);
      expect(highMaster).toBe(1);
      expect(highGain).toBe(1);
    });
  });

  describe('device enumeration', () => {
    it('should expose audio input and output devices', async () => {
      mediaDevices.enumerateDevices.mockResolvedValue([
        { kind: 'audioinput', deviceId: 'in-1', label: 'Microphone' },
        { kind: 'videoinput', deviceId: 'vid-1', label: 'Camera' },
        { kind: 'audiooutput', deviceId: 'out-1', label: 'Speakers' }
      ]);
      const setSinkId = defineSetSinkId(service);

      await internals(service).getIODevices();

      expect(service.inputDevices).toEqual([
        { id: 'in-1', label: 'Microphone' }
      ]);
      expect(service.outputDevices).toEqual([
        { id: 'out-1', label: 'Speakers' }
      ]);
      expect(setSinkId).toHaveBeenCalledWith('out-1');
      expect(latest(service.output$)).toBe('out-1');
    });

    it('should provide fallback labels for unlabeled devices', async () => {
      mediaDevices.enumerateDevices.mockResolvedValue([
        { kind: 'audioinput', deviceId: 'in-1', label: 'Labeled Mic' },
        { kind: 'audioinput', deviceId: 'in-2', label: '' },
        { kind: 'audiooutput', deviceId: 'out-1', label: '' },
        { kind: 'audiooutput', deviceId: 'out-2', label: 'Labeled Speakers' }
      ]);
      defineSetSinkId(service);

      await internals(service).getIODevices();

      expect(service.inputDevices).toEqual([
        { id: 'in-1', label: 'Labeled Mic' },
        { id: 'in-2', label: 'Microphone 1' }
      ]);
      expect(service.outputDevices).toEqual([
        { id: 'out-1', label: 'Speakers 1' },
        { id: 'out-2', label: 'Labeled Speakers' }
      ]);
    });

    it('should restore a previous input selected by label', async () => {
      localStorage.setItem('jsr_current_input', 'USB Microphone');
      mediaDevices.enumerateDevices.mockResolvedValue([
        { kind: 'audioinput', deviceId: 'in-2', label: 'USB Microphone' }
      ]);

      await internals(service).getIODevices();

      expect(latest(service.input$)).toBe('in-2');
    });

    it('should ignore a previous input label that is no longer available', async () => {
      localStorage.setItem('jsr_current_input', 'Missing Microphone');
      mediaDevices.enumerateDevices.mockResolvedValue([
        { kind: 'audioinput', deviceId: 'in-2', label: 'Built-in Microphone' }
      ]);

      await internals(service).getIODevices();

      expect(latest(service.input$)).toBeNull();
      expect(service.inputDevices).toEqual([
        { id: 'in-2', label: 'Built-in Microphone' }
      ]);
    });

    it('should restore a previous output selected by label', async () => {
      localStorage.setItem('jsr_current_output', 'Studio Monitors');
      mediaDevices.enumerateDevices.mockResolvedValue([
        { kind: 'audiooutput', deviceId: 'out-1', label: 'Speakers' },
        { kind: 'audiooutput', deviceId: 'out-2', label: 'Studio Monitors' }
      ]);
      const setSinkId = defineSetSinkId(service);

      await internals(service).getIODevices();

      expect(setSinkId).toHaveBeenCalledWith('out-2');
      expect(latest(service.output$)).toBe('out-2');
    });

    it('should fall back to the first output when the previous output is unavailable', async () => {
      localStorage.setItem('jsr_current_output', 'Unplugged Speakers');
      mediaDevices.enumerateDevices.mockResolvedValue([
        { kind: 'audiooutput', deviceId: 'out-1', label: 'Speakers A' },
        { kind: 'audiooutput', deviceId: 'out-2', label: 'Speakers B' }
      ]);
      const setSinkId = defineSetSinkId(service);

      await internals(service).getIODevices();

      expect(setSinkId).toHaveBeenCalledWith('out-1');
      expect(latest(service.output$)).toBe('out-1');
    });

    it('should skip output selection when no output devices exist', async () => {
      localStorage.setItem('jsr_current_output', 'Unplugged Speakers');
      mediaDevices.enumerateDevices.mockResolvedValue([
        { kind: 'audioinput', deviceId: 'in-1', label: 'Microphone' }
      ]);
      const setSinkId = defineSetSinkId(service);

      await internals(service).getIODevices();

      expect(setSinkId).not.toHaveBeenCalled();
      expect(latest(service.output$)).toBeNull();
    });

    it('should log an error when selecting the output device fails', async () => {
      const error = new Error('Sink selection failed');
      const consoleError = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      mediaDevices.enumerateDevices.mockResolvedValue([
        { kind: 'audiooutput', deviceId: 'out-1', label: 'Speakers' }
      ]);
      const setSinkId = defineSetSinkId(service);
      setSinkId.mockRejectedValue(error);

      await internals(service).getIODevices();

      expect(consoleError).toHaveBeenCalledWith(error);
      expect(latest(service.output$)).toBe('out-1');
    });
  });

  describe('device changes', () => {
    it('should refresh devices when the devicechange event fires', async () => {
      const handler = deviceChangeListeners[0];
      mediaDevices.enumerateDevices.mockClear();

      handler();
      await flushPromises();

      expect(mediaDevices.enumerateDevices).toHaveBeenCalledTimes(1);
    });

    it('should reset missing input and output selections', async () => {
      const getIODevices = jest.fn().mockResolvedValue(undefined);
      internals(service).getIODevices = getIODevices;
      internals(service).inputs = [{ id: 'in-1', label: 'Mic 1' }];
      internals(service).outputs = [{ id: 'out-1', label: 'Speakers 1' }];
      internals(service).inputSub$.next('Old Mic');
      internals(service).outputSub$.next('Old Speakers');
      const changeInputDevice = jest
        .spyOn(service, 'changeInputDevice')
        .mockResolvedValue(undefined);
      const changeOutputDevice = jest
        .spyOn(service, 'changeOutputDevice')
        .mockResolvedValue(undefined);

      await internals(service).handleDeviceChange();

      expect(getIODevices).toHaveBeenCalledTimes(1);
      expect(changeInputDevice).toHaveBeenCalledWith(null);
      expect(changeOutputDevice).toHaveBeenCalledWith('out-1');
    });

    it('should keep selections that still match available devices', async () => {
      const getIODevices = jest.fn().mockResolvedValue(undefined);
      internals(service).getIODevices = getIODevices;
      internals(service).inputs = [{ id: 'in-1', label: 'Mic 1' }];
      internals(service).outputs = [{ id: 'out-1', label: 'Speakers 1' }];
      internals(service).inputSub$.next('Mic 1');
      internals(service).outputSub$.next('Speakers 1');
      const changeInputDevice = jest
        .spyOn(service, 'changeInputDevice')
        .mockResolvedValue(undefined);
      const changeOutputDevice = jest
        .spyOn(service, 'changeOutputDevice')
        .mockResolvedValue(undefined);

      await internals(service).handleDeviceChange();

      expect(getIODevices).toHaveBeenCalledTimes(1);
      expect(changeInputDevice).not.toHaveBeenCalled();
      expect(changeOutputDevice).not.toHaveBeenCalled();
    });

    it('should do nothing when no input or output is selected', async () => {
      const getIODevices = jest.fn().mockResolvedValue(undefined);
      internals(service).getIODevices = getIODevices;
      internals(service).inputs = [{ id: 'in-1', label: 'Mic 1' }];
      internals(service).outputs = [{ id: 'out-1', label: 'Speakers 1' }];
      const changeInputDevice = jest
        .spyOn(service, 'changeInputDevice')
        .mockResolvedValue(undefined);
      const changeOutputDevice = jest
        .spyOn(service, 'changeOutputDevice')
        .mockResolvedValue(undefined);

      await internals(service).handleDeviceChange();

      expect(getIODevices).toHaveBeenCalledTimes(1);
      expect(changeInputDevice).not.toHaveBeenCalled();
      expect(changeOutputDevice).not.toHaveBeenCalled();
    });

    it('should reset the output to the first available device when none remain', async () => {
      const getIODevices = jest.fn().mockResolvedValue(undefined);
      internals(service).getIODevices = getIODevices;
      internals(service).outputs = [];
      internals(service).outputSub$.next('Old Speakers');
      const changeOutputDevice = jest
        .spyOn(service, 'changeOutputDevice')
        .mockResolvedValue(undefined);

      await internals(service).handleDeviceChange();

      expect(changeOutputDevice).toHaveBeenCalledWith(undefined);
    });
  });

  describe('plugLineIn', () => {
    it('should create a stream, wire the source and resume a suspended context', async () => {
      const mediaStream = {
        getAudioTracks: () => [{ label: 'Mic 1' }]
      };
      const play = jest.spyOn(internals(service).audioElement, 'play');
      internals(service).inputs = [{ id: 'in-1', label: 'Mic 1' }];
      internals(service).outputs = [{ id: 'out-1', label: 'Speakers 1' }];
      internals(service).inputSub$.next('in-1');
      internals(service).audioElement.sinkId = 'out-1';
      mediaDevices.getUserMedia.mockResolvedValue(mediaStream);

      await service.plugLineIn();

      expect(mediaDevices.getUserMedia).toHaveBeenCalledWith({
        audio: {
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false,
          latency: 0,
          deviceId: 'in-1'
        }
      });
      expect(internals(service).lineInSource.mediaStream).toBe(mediaStream);
      expect(internals(service).createNewStream).toBe(false);
      expect(internals(service).active).toBe(true);
      expect(internals(service).audioElement.srcObject).toBe(
        internals(service).destination.stream
      );
      expect(localStorage.getItem('jsr_current_input')).toBe('Mic 1');
      expect(localStorage.getItem('jsr_current_output')).toBe('Speakers 1');
      expect(latest(service.input$)).toBe('in-1');
      expect(latest(service.output$)).toBe('out-1');
      expect(service.context.state).toBe('running');
      expect(play).toHaveBeenCalledTimes(1);
      expect(internals(service).lineInSource.connections).toContain(
        internals(service).masterGain
      );
    });

    it('should request a stream without a device id when no input is selected', async () => {
      const mediaStream = {
        getAudioTracks: () => [{ label: 'Mic 1' }]
      };
      internals(service).inputs = [{ id: 'in-1', label: 'Mic 1' }];
      mediaDevices.getUserMedia.mockResolvedValue(mediaStream);

      await service.plugLineIn();

      expect(mediaDevices.getUserMedia).toHaveBeenCalledWith({
        audio: {
          echoCancellation: false,
          autoGainControl: false,
          noiseSuppression: false,
          latency: 0
        }
      });
      expect(latest(service.input$)).toBe('in-1');
    });

    it('should reuse the existing stream and source on subsequent calls', async () => {
      const mediaStream = {
        getAudioTracks: () => [{ label: 'Mic 1' }]
      };
      const play = jest.spyOn(internals(service).audioElement, 'play');
      internals(service).inputs = [{ id: 'in-1', label: 'Mic 1' }];
      mediaDevices.getUserMedia.mockResolvedValue(mediaStream);
      await service.plugLineIn();
      const source = internals(service).lineInSource;
      mediaDevices.getUserMedia.mockClear();
      play.mockClear();

      await service.plugLineIn();

      expect(mediaDevices.getUserMedia).not.toHaveBeenCalled();
      expect(internals(service).lineInSource).toBe(source);
      expect(play).not.toHaveBeenCalled();
      expect(internals(service).createNewStream).toBe(false);
      expect(service.context.state).toBe('running');
      expect(internals(service).active).toBe(true);
    });

    it('should log stream errors and still resume the context', async () => {
      const error = new Error('Permission denied');
      const consoleError = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      const play = jest.spyOn(internals(service).audioElement, 'play');
      mediaDevices.getUserMedia.mockRejectedValue(error);

      await service.plugLineIn();

      expect(consoleError).toHaveBeenCalledWith(error);
      expect(mediaDevices.getUserMedia).toHaveBeenCalledTimes(1);
      expect(internals(service).lineInSource).toBeUndefined();
      expect(internals(service).createNewStream).toBe(true);
      expect(internals(service).active).toBe(true);
      expect(service.context.state).toBe('running');
      expect(play).not.toHaveBeenCalled();
    });
  });

  describe('unplugLineIn', () => {
    it('should suspend a running context and pause the audio element', async () => {
      setContextState(service.context, 'running');
      internals(service).active = true;
      const suspend = jest.spyOn(service.context, 'suspend');
      const pause = jest.spyOn(internals(service).audioElement, 'pause');

      await service.unplugLineIn();

      expect(suspend).toHaveBeenCalledTimes(1);
      expect(service.context.state).toBe('suspended');
      expect(pause).toHaveBeenCalledTimes(1);
      expect(internals(service).active).toBe(false);
    });

    it('should pause without suspending an already suspended context', async () => {
      setContextState(service.context, 'suspended');
      internals(service).active = true;
      const suspend = jest.spyOn(service.context, 'suspend');
      const pause = jest.spyOn(internals(service).audioElement, 'pause');

      await service.unplugLineIn();

      expect(suspend).not.toHaveBeenCalled();
      expect(service.context.state).toBe('suspended');
      expect(pause).toHaveBeenCalledTimes(1);
      expect(internals(service).active).toBe(false);
    });
  });

  describe('effects', () => {
    it('should add an effect before the last effect by default', () => {
      const first = createEffectMock();
      const last = createEffectMock();
      const added = createEffectMock();
      internals(service).effects = [first, last];
      const disconnectAll = jest.spyOn(service, 'disconnectAll');
      const connectAll = jest.spyOn(service, 'connectAll');

      service.addEffect(asEffect(added));

      expect(internals(service).effects).toEqual([first, added, last]);
      expect(disconnectAll).toHaveBeenCalledTimes(1);
      expect(connectAll).toHaveBeenCalledTimes(1);
      expect(disconnectAll.mock.invocationCallOrder[0]).toBeLessThan(
        connectAll.mock.invocationCallOrder[0]
      );
    });

    it('should append an effect when post is true', () => {
      const first = createEffectMock();
      const last = createEffectMock();
      const added = createEffectMock();
      internals(service).effects = [first, last];
      jest.spyOn(service, 'disconnectAll');
      jest.spyOn(service, 'connectAll');

      service.addEffect(asEffect(added), true);

      expect(internals(service).effects).toEqual([first, last, added]);
    });

    it('should remove an effect and reconnect the chain', () => {
      const first = createEffectMock();
      const removed = createEffectMock();
      const last = createEffectMock();
      internals(service).effects = [first, removed, last];
      const disconnectAll = jest.spyOn(service, 'disconnectAll');
      const connectAll = jest.spyOn(service, 'connectAll');

      service.removeEffect(asEffect(removed));

      expect(internals(service).effects).toEqual([first, last]);
      expect(disconnectAll).toHaveBeenCalledTimes(1);
      expect(connectAll).toHaveBeenCalledTimes(1);
    });

    it('should move an effect and reconnect the chain', () => {
      const first = createEffectMock();
      const second = createEffectMock();
      const third = createEffectMock();
      internals(service).effects = [first, second, third];
      const disconnectAll = jest.spyOn(service, 'disconnectAll');
      const connectAll = jest.spyOn(service, 'connectAll');

      service.moveEffect(0, 2);

      expect(internals(service).effects).toEqual([second, third, first]);
      expect(disconnectAll).toHaveBeenCalledTimes(1);
      expect(connectAll).toHaveBeenCalledTimes(1);
    });
  });

  describe('connectAll', () => {
    it('should wire the line input through effects to the master gain', () => {
      const lineIn = createLineInMock();
      const first = createEffectMock();
      const second = createEffectMock();
      const last = createEffectMock();
      internals(service).lineInSource = lineIn;
      internals(service).effects = [first, second, last];

      service.connectAll();

      expect(lineIn.connect).toHaveBeenCalledWith(first.input);
      expect(first.connect).toHaveBeenCalledWith(asEffect(second));
      expect(second.connect).toHaveBeenCalledWith(asEffect(last));
      expect(last.output.connect).toHaveBeenCalledWith(
        internals(service).masterGain
      );
      expect(lineIn.connect).toHaveBeenCalledTimes(1);
    });

    it('should wire effects without a line input source', () => {
      const first = createEffectMock();
      const last = createEffectMock();
      internals(service).effects = [first, last];

      service.connectAll();

      expect(first.connect).toHaveBeenCalledWith(asEffect(last));
      expect(last.output.connect).toHaveBeenCalledWith(
        internals(service).masterGain
      );
    });

    it('should connect the line input directly to the master gain without effects', () => {
      const lineIn = createLineInMock();
      internals(service).lineInSource = lineIn;
      internals(service).effects = [];

      service.connectAll();

      expect(lineIn.connect).toHaveBeenCalledWith(
        internals(service).masterGain
      );
      expect(lineIn.connect).toHaveBeenCalledTimes(1);
    });

    it('should do nothing without effects or a line input source', () => {
      const connectionsBefore = [...internals(service).masterGain.connections];

      service.connectAll();

      expect(internals(service).masterGain.connections).toEqual(
        connectionsBefore
      );
    });
  });

  describe('disconnectAll', () => {
    it('should disconnect the line input and every effect', () => {
      const lineIn = createLineInMock();
      const first = createEffectMock();
      const second = createEffectMock();
      internals(service).lineInSource = lineIn;
      internals(service).effects = [first, second];

      service.disconnectAll();

      expect(lineIn.disconnect).toHaveBeenCalledTimes(1);
      expect(first.disconnect).toHaveBeenCalledTimes(1);
      expect(second.disconnect).toHaveBeenCalledTimes(1);
    });

    it('should disconnect every effect without a line input source', () => {
      const effect = createEffectMock();
      internals(service).effects = [effect];

      service.disconnectAll();

      expect(effect.disconnect).toHaveBeenCalledTimes(1);
      expect(internals(service).lineInSource).toBeUndefined();
    });
  });

  describe('addScript', () => {
    it('should insert an async script and resolve when it loads', async () => {
      const { scripts, insertBeforeSpy } = mockScriptLoads();

      await internals(service).addScript('https://example.com/script.js');

      expect(scripts).toHaveLength(1);
      expect(scripts[0].src).toBe('https://example.com/script.js');
      expect(scripts[0].async).toBe(true);
      expect(insertBeforeSpy).toHaveBeenCalledWith(
        scripts[0],
        document.head.firstChild
      );
    });

    it('should reject when the script fails to load', async () => {
      const { scripts } = mockScriptLoads(() => true);

      const promise = internals(service).addScript(
        'https://example.com/broken.js'
      );

      await expect(promise).rejects.toBeInstanceOf(Event);
      expect(scripts).toHaveLength(1);
      expect(scripts[0].src).toBe('https://example.com/broken.js');
    });
  });

  describe('addWapEffect', () => {
    it('should load the SDK, load the plugin and add the resulting effect', async () => {
      const { scripts } = mockScriptLoads();
      const pluginUI = document.createElement('div');
      const pluginNode = createEffectMock();
      const loadGui = jest.fn().mockResolvedValue(pluginUI);
      const load = jest.fn().mockResolvedValue(pluginNode);
      const pluginConstructor = registerPlugin(
        'OverdrivePlugin',
        loadGui,
        load
      );
      const consoleLog = jest
        .spyOn(console, 'log')
        .mockImplementation(() => undefined);
      const addEffect = jest.spyOn(service, 'addEffect');

      const result = await service.addWapEffect(
        'https://plugins.example.com/overdrive',
        'OverdrivePlugin'
      );

      expect(result.node).toBe(pluginNode);
      expect(result.pluginUI).toBe(pluginUI);
      expect(pluginConstructor).toHaveBeenCalledWith(
        service.context,
        'https://plugins.example.com/overdrive'
      );
      expect(loadGui).toHaveBeenCalledTimes(1);
      expect(load).toHaveBeenCalledTimes(1);
      expect(scripts.map(script => script.src)).toEqual([
        WAP_SDK_URL,
        'https://plugins.example.com/overdrive/main.js'
      ]);
      expect(scripts.every(script => script.async)).toBe(true);
      expect(addEffect).toHaveBeenCalledWith(asEffect(pluginNode));
      expect(consoleLog).toHaveBeenCalledWith(pluginUI);
      expect(consoleLog).toHaveBeenCalledWith(asEffect(pluginNode));
      expect(internals(service).isWapSdkLoaded).toBe(true);
      expect(internals(service).effects[0]).toBe(pluginNode);
    });

    it('should load the SDK only once across multiple plugins', async () => {
      const { scripts } = mockScriptLoads();
      const pluginUI = document.createElement('div');
      const pluginNode = createEffectMock();
      const loadGui = jest.fn().mockResolvedValue(pluginUI);
      const load = jest.fn().mockResolvedValue(pluginNode);
      const pluginConstructor = registerPlugin('SharedPlugin', loadGui, load);
      jest.spyOn(console, 'log').mockImplementation(() => undefined);

      await service.addWapEffect(
        'https://plugins.example.com/first',
        'SharedPlugin'
      );
      await service.addWapEffect(
        'https://plugins.example.com/second',
        'SharedPlugin'
      );

      expect(scripts.map(script => script.src)).toEqual([
        WAP_SDK_URL,
        'https://plugins.example.com/first/main.js',
        'https://plugins.example.com/second/main.js'
      ]);
      expect(pluginConstructor).toHaveBeenNthCalledWith(
        1,
        service.context,
        'https://plugins.example.com/first'
      );
      expect(pluginConstructor).toHaveBeenNthCalledWith(
        2,
        service.context,
        'https://plugins.example.com/second'
      );
      expect(loadGui).toHaveBeenCalledTimes(2);
      expect(load).toHaveBeenCalledTimes(2);
    });

    it('should reject without instantiating a plugin when the SDK fails to load', async () => {
      const { scripts } = mockScriptLoads(src => src === WAP_SDK_URL);
      const loadGui = jest.fn();
      const load = jest.fn();
      const pluginConstructor = registerPlugin(
        'BrokenSdkPlugin',
        loadGui,
        load
      );

      const promise = service.addWapEffect(
        'https://plugins.example.com/broken-sdk',
        'BrokenSdkPlugin'
      );

      await expect(promise).rejects.toBeInstanceOf(Event);
      expect(pluginConstructor).not.toHaveBeenCalled();
      expect(internals(service).isWapSdkLoaded).toBe(false);
      expect(scripts.map(script => script.src)).toEqual([WAP_SDK_URL]);
    });

    it('should reject without instantiating a plugin when the plugin script fails to load', async () => {
      const { scripts } = mockScriptLoads(src => src.endsWith('/main.js'));
      const loadGui = jest.fn();
      const load = jest.fn();
      const pluginConstructor = registerPlugin('BrokenPlugin', loadGui, load);

      const promise = service.addWapEffect(
        'https://plugins.example.com/broken',
        'BrokenPlugin'
      );

      await expect(promise).rejects.toBeInstanceOf(Event);
      expect(pluginConstructor).not.toHaveBeenCalled();
      expect(internals(service).isWapSdkLoaded).toBe(true);
      expect(scripts.map(script => script.src)).toEqual([
        WAP_SDK_URL,
        'https://plugins.example.com/broken/main.js'
      ]);
    });
  });

  describe('takeSnapshot', () => {
    it('should return undefined when there are no effects', () => {
      const result = service.takeSnapshot();

      expect(result).toBeUndefined();
    });

    it('should snapshot the cabinet volume and all pedals', () => {
      const first = createEffectMock({
        model: 'overdrive',
        params: { active: true }
      });
      const second = createEffectMock({
        model: 'delay',
        params: { active: false }
      });
      const cabinet = { model: 'cabinet', params: { active: true } };
      const last = createEffectMock(cabinet);
      internals(service).effects = [first, second, last];
      service.master = 0.25;

      const result = service.takeSnapshot();

      expect(result).toEqual({
        cabinet: {
          model: 'cabinet',
          params: { active: true, volume: 0.25 }
        },
        pedals: [
          { model: 'overdrive', params: { active: true } },
          { model: 'delay', params: { active: false } }
        ]
      });
      expect(result.cabinet).toBe(cabinet);
      expect(first.takeSnapshot).toHaveBeenCalledTimes(1);
      expect(second.takeSnapshot).toHaveBeenCalledTimes(1);
      expect(last.takeSnapshot).toHaveBeenCalledTimes(1);
    });
  });

  describe('ngOnDestroy', () => {
    it('should complete all public observables', () => {
      const completions = { master: false, input: false, output: false };
      service.master$.subscribe({
        complete: () => {
          completions.master = true;
        }
      });
      service.input$.subscribe({
        complete: () => {
          completions.input = true;
        }
      });
      service.output$.subscribe({
        complete: () => {
          completions.output = true;
        }
      });

      service.ngOnDestroy();

      expect(completions).toEqual({
        master: true,
        input: true,
        output: true
      });
    });
  });

  describe('changeInputDevice', () => {
    it('should do nothing when the requested input is already selected', async () => {
      internals(service).inputSub$.next('in-1');
      const plugLineIn = jest
        .spyOn(service, 'plugLineIn')
        .mockResolvedValue(undefined);
      const unplugLineIn = jest
        .spyOn(service, 'unplugLineIn')
        .mockResolvedValue(undefined);

      await service.changeInputDevice('in-1');

      expect(latest(service.input$)).toBe('in-1');
      expect(plugLineIn).not.toHaveBeenCalled();
      expect(unplugLineIn).not.toHaveBeenCalled();
    });

    it('should restart input while inactive by plugging and then unplugging', async () => {
      internals(service).active = false;
      const plugLineIn = jest
        .spyOn(service, 'plugLineIn')
        .mockResolvedValue(undefined);
      const unplugLineIn = jest
        .spyOn(service, 'unplugLineIn')
        .mockResolvedValue(undefined);

      await service.changeInputDevice('in-2');

      expect(latest(service.input$)).toBe('in-2');
      expect(internals(service).createNewStream).toBe(false);
      expect(plugLineIn).toHaveBeenCalledTimes(1);
      expect(unplugLineIn).toHaveBeenCalledTimes(1);
      expect(plugLineIn.mock.invocationCallOrder[0]).toBeLessThan(
        unplugLineIn.mock.invocationCallOrder[0]
      );
    });

    it('should restart input while active by unplugging and then plugging', async () => {
      internals(service).active = true;
      const plugLineIn = jest
        .spyOn(service, 'plugLineIn')
        .mockResolvedValue(undefined);
      const unplugLineIn = jest
        .spyOn(service, 'unplugLineIn')
        .mockResolvedValue(undefined);

      await service.changeInputDevice('in-2');

      expect(latest(service.input$)).toBe('in-2');
      expect(internals(service).createNewStream).toBe(true);
      expect(unplugLineIn).toHaveBeenCalledTimes(1);
      expect(plugLineIn).toHaveBeenCalledTimes(1);
      expect(unplugLineIn.mock.invocationCallOrder[0]).toBeLessThan(
        plugLineIn.mock.invocationCallOrder[0]
      );
    });
  });

  describe('changeOutputDevice', () => {
    it('should do nothing when the requested output is already selected', async () => {
      internals(service).outputSub$.next('out-1');
      const setSinkId = defineSetSinkId(service);
      const disconnectAll = jest.spyOn(service, 'disconnectAll');
      const connectAll = jest.spyOn(service, 'connectAll');

      await service.changeOutputDevice('out-1');

      expect(setSinkId).not.toHaveBeenCalled();
      expect(disconnectAll).not.toHaveBeenCalled();
      expect(connectAll).not.toHaveBeenCalled();
    });

    it('should change the sink, save the output and reconnect', async () => {
      const audioElement = internals(service).audioElement;
      const setSinkId = defineSetSinkId(service, deviceId => {
        audioElement.sinkId = deviceId;
        return Promise.resolve();
      });
      internals(service).outputs = [{ id: 'out-2', label: 'Speakers 2' }];
      const disconnectAll = jest.spyOn(service, 'disconnectAll');
      const connectAll = jest.spyOn(service, 'connectAll');

      await service.changeOutputDevice('out-2');

      expect(setSinkId).toHaveBeenCalledWith('out-2');
      expect(disconnectAll).toHaveBeenCalledTimes(1);
      expect(connectAll).toHaveBeenCalledTimes(1);
      expect(disconnectAll.mock.invocationCallOrder[0]).toBeLessThan(
        setSinkId.mock.invocationCallOrder[0]
      );
      expect(setSinkId.mock.invocationCallOrder[0]).toBeLessThan(
        connectAll.mock.invocationCallOrder[0]
      );
      expect(latest(service.output$)).toBe('out-2');
      expect(localStorage.getItem('jsr_current_output')).toBe('Speakers 2');
    });

    it('should log a sink error and still reconnect', async () => {
      const error = new Error('Sink failed');
      const consoleError = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      const setSinkId = defineSetSinkId(service);
      setSinkId.mockRejectedValue(error);
      const disconnectAll = jest.spyOn(service, 'disconnectAll');
      const connectAll = jest.spyOn(service, 'connectAll');

      await service.changeOutputDevice('out-2');

      expect(setSinkId).toHaveBeenCalledWith('out-2');
      expect(consoleError).toHaveBeenCalledWith(error);
      expect(disconnectAll).toHaveBeenCalledTimes(1);
      expect(connectAll).toHaveBeenCalledTimes(1);
      expect(latest(service.output$)).toBeNull();
      expect(localStorage.getItem('jsr_current_output')).toBeNull();
    });
  });

  describe('input and output persistence', () => {
    it('should save an input label and select the matching device id', () => {
      internals(service).inputs = [{ id: 'in-1', label: 'Mic 1' }];

      internals(service).saveInput('Mic 1');

      expect(latest(service.input$)).toBe('in-1');
      expect(localStorage.getItem('jsr_current_input')).toBe('Mic 1');
    });

    it('should save an input label even when no device matches', () => {
      internals(service).inputs = [];

      internals(service).saveInput('Unknown Mic');

      expect(latest(service.input$)).toBeUndefined();
      expect(localStorage.getItem('jsr_current_input')).toBe('Unknown Mic');
    });

    it('should save an output id and its matching label', () => {
      internals(service).outputs = [{ id: 'out-1', label: 'Speakers 1' }];
      internals(service).audioElement.sinkId = 'out-1';

      internals(service).saveOutput();

      expect(latest(service.output$)).toBe('out-1');
      expect(localStorage.getItem('jsr_current_output')).toBe('Speakers 1');
    });

    it('should save an output id with an empty label when no device matches', () => {
      internals(service).outputs = [];
      internals(service).audioElement.sinkId = 'unknown-output';

      internals(service).saveOutput();

      expect(latest(service.output$)).toBe('unknown-output');
      expect(localStorage.getItem('jsr_current_output')).toBe('');
    });

    it('should resolve device ids by label and return undefined for unknown labels', () => {
      internals(service).inputs = [{ id: 'in-1', label: 'Mic 1' }];
      internals(service).outputs = [{ id: 'out-1', label: 'Speakers 1' }];

      const inputId = internals(service).inputDeviceIdByLabel('Mic 1');
      const missingInputId = internals(service).inputDeviceIdByLabel('Missing');
      const outputId = internals(service).outputDeviceIdByLabel('Speakers 1');
      const missingOutputId =
        internals(service).outputDeviceIdByLabel('Missing');

      expect(inputId).toBe('in-1');
      expect(missingInputId).toBeUndefined();
      expect(outputId).toBe('out-1');
      expect(missingOutputId).toBeUndefined();
    });
  });
});
