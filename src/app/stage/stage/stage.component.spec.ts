import type { ComponentRef, OutputEmitterRef } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import type { MatSelectChange } from '@angular/material/select';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { EffectInfo } from '@audio/effects/effect';
import type { Preset, PresetInfo } from '@audio/preset-manager.service';
import { PresetManagerService } from '@audio/preset-manager.service';
import type { NgsgOrderChange } from 'ng-sortgrid';
import type { Observable } from 'rxjs';
import { of, Subject } from 'rxjs';
import { createAudioContextManagerMock } from '../../../testing/audio-context-manager.mock';
import type { PedalComponent } from '../pedal.interface';
import { PresetNameDialogComponent } from '../preset-name-dialog/preset-name-dialog.component';
import { WapUrlDialogComponent } from '../wap-url-dialog/wap-url-dialog.component';
import { StageComponent } from './stage.component';

interface DialogRefStub {
  afterClosed: () => Observable<unknown>;
}

type AudioContextManagerMock = Omit<
  ReturnType<typeof createAudioContextManagerMock>,
  | 'takeSnapshot'
  | 'changeInputDevice'
  | 'changeOutputDevice'
  | 'plugLineIn'
  | 'unplugLineIn'
  | 'moveEffect'
> & {
  takeSnapshot: jest.Mock<Preset, []>;
  changeInputDevice: jest.Mock<Promise<void>, [string | null]>;
  changeOutputDevice: jest.Mock<Promise<void>, [string]>;
  plugLineIn: jest.Mock<Promise<void>, []>;
  unplugLineIn: jest.Mock<Promise<void>, []>;
  moveEffect: jest.Mock<undefined, [number, number]>;
};

interface RenderedPedal {
  model: string | null;
  url: string | null;
  symbol: string | null;
}

function createPreset(id = ''): Preset {
  return {
    id,
    cabinet: {
      model: 'Captain 1960',
      params: {
        active: true,
        bass: 0,
        mid: 0,
        treble: 0,
        gain: 4
      }
    },
    pedals: []
  };
}

function createKeyboardEvent(key: string, target: HTMLElement): KeyboardEvent {
  return { key, target } as unknown as KeyboardEvent;
}

function createFakePedal(): {
  component: PedalComponent<unknown>;
  componentRef: ComponentRef<PedalComponent<unknown>>;
  destroy: jest.Mock<undefined, []>;
  remove: Subject<void>;
  destroyPedal: () => void;
} {
  const remove = new Subject<void>();
  const component: PedalComponent<unknown> = {
    params: undefined,
    info: { id: '' },
    remove: remove as unknown as OutputEmitterRef<void>
  };
  const destroy = jest.fn<undefined, []>();
  let onDestroy: (() => void) | undefined;
  const componentRef = {
    instance: component,
    destroy,
    onDestroy: (callback: () => void) => {
      onDestroy = callback;
    }
  } as unknown as ComponentRef<PedalComponent<unknown>>;

  return {
    component,
    componentRef,
    destroy,
    remove,
    destroyPedal: () => onDestroy?.()
  };
}

describe('StageComponent', () => {
  let dialog: { open: jest.Mock<DialogRefStub, [unknown, unknown]> };
  let fixture: ComponentFixture<StageComponent>;
  let manager: AudioContextManagerMock;
  let presetsManager: {
    getPresetsInfo: jest.Mock<PresetInfo[], []>;
    getCurrentPreset: jest.Mock<Preset, []>;
    setCurrentPreset: jest.Mock<undefined, [string]>;
    addPreset: jest.Mock<
      { presets: PresetInfo[]; id: string },
      [Preset, string]
    >;
    updatePreset: jest.Mock<undefined, [Preset]>;
    removePreset: jest.Mock<PresetInfo[], [string]>;
  };
  let appendedElements: HTMLElement[] = [];

  function createComponent(): StageComponent {
    fixture = TestBed.createComponent(StageComponent);
    fixture.detectChanges();

    return fixture.componentInstance;
  }

  function text(selector: string): string {
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    return element.querySelector(selector)?.textContent?.trim() ?? '';
  }

  function renderedPedals(): RenderedPedal[] {
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;

    return Array.from(
      element.querySelectorAll<HTMLElement>('[data-pedals] i')
    ).map(pedal => ({
      model: pedal.getAttribute('data-model'),
      url: pedal.getAttribute('data-url'),
      symbol: pedal.getAttribute('data-symbol')
    }));
  }

  beforeEach(async () => {
    dialog = { open: jest.fn<DialogRefStub, [unknown, unknown]>() };
    manager = {
      ...createAudioContextManagerMock(),
      takeSnapshot: jest.fn<Preset, []>(),
      changeInputDevice: jest.fn<Promise<void>, [string | null]>(),
      changeOutputDevice: jest.fn<Promise<void>, [string]>(),
      plugLineIn: jest.fn<Promise<void>, []>(),
      unplugLineIn: jest.fn<Promise<void>, []>(),
      moveEffect: jest.fn<undefined, [number, number]>()
    };
    presetsManager = {
      getPresetsInfo: jest.fn<PresetInfo[], []>(),
      getCurrentPreset: jest.fn<Preset, []>(),
      setCurrentPreset: jest.fn<undefined, [string]>(),
      addPreset: jest.fn<
        { presets: PresetInfo[]; id: string },
        [Preset, string]
      >(),
      updatePreset: jest.fn<undefined, [Preset]>(),
      removePreset: jest.fn<PresetInfo[], [string]>()
    };
    presetsManager.getPresetsInfo.mockReturnValue([]);
    presetsManager.getCurrentPreset.mockReturnValue(createPreset());

    await TestBed.configureTestingModule({
      imports: [StageComponent],
      providers: [
        { provide: MatDialog, useValue: dialog },
        { provide: AudioContextManager, useValue: manager },
        { provide: PresetManagerService, useValue: presetsManager }
      ]
    })
      .overrideComponent(StageComponent, {
        set: {
          template: `
            <span data-presets>@for (preset of presets(); track preset.id) {{{ preset.id }},}</span>
            <span data-selected-preset>{{ selectedPresetId() }}</span>
            <span data-cabinet>{{ config()?.cabinet?.model }}</span>
            <span data-plugged>{{ isLinePlugged() }}</span>
            <span data-input-devices>@for (device of inputDevices(); track device.id) {{{ device.id }},}</span>
            <span data-output-devices>@for (device of outputDevices(); track device.id) {{{ device.id }},}</span>
            <span data-pedals>@for (pedal of config()?.pedals; track pedal) {<i [attr.data-model]="pedal.model" [attr.data-url]="pedal.url" [attr.data-symbol]="pedal.symbol"></i>}</span>
          `,
          templateUrl: null,
          styles: [],
          styleUrls: []
        }
      })
      .compileComponents();
  });

  afterEach(() => {
    for (const element of appendedElements) {
      element.remove();
    }
    appendedElements = [];
    jest.restoreAllMocks();
  });

  it('loads presets and clones the current cabinet on init', () => {
    const presets = [
      { id: 'preset-1', name: 'Clean' },
      { id: 'preset-2', name: 'Lead' }
    ];
    const currentPreset = createPreset('preset-1');
    const originalCabinet = currentPreset.cabinet;
    presetsManager.getPresetsInfo.mockReturnValue(presets);
    presetsManager.getCurrentPreset.mockReturnValue(currentPreset);

    createComponent();

    expect(text('[data-presets]')).toBe('preset-1,preset-2,');
    expect(text('[data-selected-preset]')).toBe('preset-1');
    expect(text('[data-cabinet]')).toBe('Captain 1960');

    originalCabinet.model = 'Mutated';
    expect(text('[data-cabinet]')).toBe('Captain 1960');
  });

  it('exposes the manager devices', () => {
    manager.inputDevices.set([{ id: 'mic-1', label: 'USB Mic' }]);
    manager.outputDevices.set([{ id: 'speaker-1', label: 'Main Output' }]);

    createComponent();

    expect(text('[data-input-devices]')).toBe('mic-1,');
    expect(text('[data-output-devices]')).toBe('speaker-1,');
  });

  it('changes the input device', () => {
    const component = createComponent();
    const event = { value: 'mic-2' } as unknown as MatSelectChange;

    component.handleInputDeviceChange(event);

    expect(manager.changeInputDevice).toHaveBeenCalledWith('mic-2');
  });

  it('passes a null input device through', () => {
    const component = createComponent();
    const event = { value: null } as unknown as MatSelectChange;

    component.handleInputDeviceChange(event);

    expect(manager.changeInputDevice).toHaveBeenCalledWith(null);
  });

  it('changes the output device', () => {
    const component = createComponent();
    const event = { value: 'speaker-2' } as unknown as MatSelectChange;

    component.handleOutputDeviceChange(event);

    expect(manager.changeOutputDevice).toHaveBeenCalledWith('speaker-2');
  });

  it('plugs the line in when toggled on', () => {
    const component = createComponent();

    component.toggleLineConnection();

    expect(text('[data-plugged]')).toBe('true');
    expect(manager.plugLineIn).toHaveBeenCalledTimes(1);
    expect(manager.unplugLineIn).not.toHaveBeenCalled();
  });

  it('unplugs the line in when toggled off', () => {
    const component = createComponent();
    component.toggleLineConnection();

    component.toggleLineConnection();

    expect(text('[data-plugged]')).toBe('false');
    expect(manager.unplugLineIn).toHaveBeenCalledTimes(1);
    expect(manager.plugLineIn).toHaveBeenCalledTimes(1);
  });

  it('moves dropped pedals in config and manager', () => {
    const component = createComponent();
    const pedalA = component.addPedal('a');
    const pedalB = component.addPedal('b');
    const pedalC = component.addPedal('c');
    const event: NgsgOrderChange<EffectInfo> = {
      previousOrder: [pedalA, pedalB, pedalC],
      currentOrder: [pedalB, pedalA, pedalC]
    };

    component.dropPedal(event, pedalB);

    expect(renderedPedals().map(pedal => pedal.model)).toEqual(['b', 'a', 'c']);
    expect(manager.moveEffect).toHaveBeenCalledWith(1, 0);
  });

  it('opens the preset dialog, restores focus, and saves a new preset', () => {
    const component = createComponent();
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    appendedElements.push(trigger);
    trigger.focus();
    const blurSpy = jest.spyOn(trigger, 'blur');
    const focusSpy = jest.spyOn(trigger, 'focus');
    const snapshot = createPreset();
    const newPresets = [{ id: 'generated-1', name: 'Clean Tone' }];
    manager.takeSnapshot.mockReturnValue(snapshot);
    presetsManager.addPreset.mockReturnValue({
      presets: newPresets,
      id: 'generated-1'
    });
    dialog.open.mockReturnValue({
      afterClosed: () => of('Clean Tone')
    });

    component.openPresetNameDialog();

    expect(dialog.open).toHaveBeenCalledWith(PresetNameDialogComponent, {
      width: '320px',
      data: { name: '' }
    });
    expect(blurSpy).toHaveBeenCalledTimes(1);
    expect(focusSpy).toHaveBeenCalledTimes(1);
    expect(presetsManager.addPreset).toHaveBeenCalledWith(
      snapshot,
      'Clean Tone'
    );
    expect(text('[data-presets]')).toBe('generated-1,');
    expect(text('[data-selected-preset]')).toBe('generated-1');
    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('generated-1');
  });

  it('handles a missing active element when opening the preset dialog', () => {
    jest.spyOn(document, 'activeElement', 'get').mockReturnValue(null);
    const component = createComponent();
    dialog.open.mockReturnValue({
      afterClosed: () => of(undefined)
    });

    component.openPresetNameDialog();

    expect(dialog.open).toHaveBeenCalledWith(PresetNameDialogComponent, {
      width: '320px',
      data: { name: '' }
    });
    expect(manager.takeSnapshot).not.toHaveBeenCalled();
    expect(presetsManager.addPreset).not.toHaveBeenCalled();
    expect(presetsManager.updatePreset).not.toHaveBeenCalled();
  });

  it('updates an existing preset when requesting a save', () => {
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));
    const component = createComponent();
    const snapshot = createPreset();
    manager.takeSnapshot.mockReturnValue(snapshot);

    component.requestSavePreset();

    expect(dialog.open).not.toHaveBeenCalled();
    expect(presetsManager.updatePreset).toHaveBeenCalledWith(snapshot);
    expect(snapshot.id).toBe('preset-1');
  });

  it('opens the naming dialog when requesting a save without a preset id', () => {
    const component = createComponent();
    const openSpy = jest
      .spyOn(component, 'openPresetNameDialog')
      .mockImplementation(() => undefined);

    component.requestSavePreset();

    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(dialog.open).not.toHaveBeenCalled();
  });

  it('does nothing when saving without a name or preset id', () => {
    const component = createComponent();

    component.savePreset();

    expect(manager.takeSnapshot).not.toHaveBeenCalled();
    expect(presetsManager.addPreset).not.toHaveBeenCalled();
    expect(presetsManager.updatePreset).not.toHaveBeenCalled();
  });

  it('updates the selected preset when saving it', () => {
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));
    const component = createComponent();
    const snapshot = createPreset();
    manager.takeSnapshot.mockReturnValue(snapshot);

    component.savePreset();

    expect(snapshot.id).toBe('preset-1');
    expect(presetsManager.updatePreset).toHaveBeenCalledWith(snapshot);
    expect(presetsManager.addPreset).not.toHaveBeenCalled();
  });

  it('adds and selects a new preset when saving with a name', () => {
    const component = createComponent();
    const snapshot = createPreset();
    const newPresets = [{ id: 'generated-1', name: 'Lead' }];
    manager.takeSnapshot.mockReturnValue(snapshot);
    presetsManager.addPreset.mockReturnValue({
      presets: newPresets,
      id: 'generated-1'
    });

    component.savePreset('Lead');

    expect(presetsManager.addPreset).toHaveBeenCalledWith(snapshot, 'Lead');
    expect(text('[data-presets]')).toBe('generated-1,');
    expect(text('[data-selected-preset]')).toBe('generated-1');
    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('generated-1');
    expect(presetsManager.updatePreset).not.toHaveBeenCalled();
  });

  it('maps a newly saved preset to the first shortcut', () => {
    const component = createComponent();
    const snapshot = createPreset();
    manager.takeSnapshot.mockReturnValue(snapshot);
    presetsManager.addPreset.mockReturnValue({
      presets: [{ id: 'generated-1', name: 'Lead' }],
      id: 'generated-1'
    });
    component.savePreset('Lead');
    presetsManager.setCurrentPreset.mockClear();
    presetsManager.getCurrentPreset.mockReturnValue(
      createPreset('generated-1')
    );

    component.handlePresetShortcut(
      createKeyboardEvent('1', document.createElement('div'))
    );

    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('generated-1');
  });

  it('deletes the selected preset and reloads the configuration', () => {
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));
    const component = createComponent();
    const remainingPresets = [{ id: 'preset-2', name: 'Lead' }];
    const defaultPreset = createPreset();
    presetsManager.removePreset.mockReturnValue(remainingPresets);
    presetsManager.getCurrentPreset.mockReturnValue(defaultPreset);
    presetsManager.getCurrentPreset.mockClear();

    component.deletePreset();

    expect(presetsManager.removePreset).toHaveBeenCalledWith('preset-1');
    expect(text('[data-presets]')).toBe('preset-2,');
    expect(text('[data-selected-preset]')).toBe('');
    expect(text('[data-cabinet]')).toBe('Captain 1960');
    expect(presetsManager.getCurrentPreset).toHaveBeenCalledTimes(1);
  });

  it('removes a deleted preset from the shortcut map', () => {
    presetsManager.getPresetsInfo.mockReturnValue([
      { id: 'preset-1', name: 'Clean' },
      { id: 'preset-2', name: 'Lead' }
    ]);
    const component = createComponent();
    presetsManager.removePreset.mockReturnValue([
      { id: 'preset-2', name: 'Lead' }
    ]);
    component.deletePreset();
    presetsManager.setCurrentPreset.mockClear();
    presetsManager.getCurrentPreset.mockClear();

    component.handlePresetShortcut(
      createKeyboardEvent('2', document.createElement('div'))
    );

    expect(presetsManager.setCurrentPreset).not.toHaveBeenCalled();
    expect(presetsManager.getCurrentPreset).not.toHaveBeenCalled();
  });

  it('clears the selected preset and reloads the default', () => {
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));
    const component = createComponent();
    const defaultPreset = createPreset();
    presetsManager.getCurrentPreset.mockReturnValue(defaultPreset);
    presetsManager.getCurrentPreset.mockClear();

    component.blankPreset();

    expect(text('[data-selected-preset]')).toBe('');
    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('');
    expect(text('[data-cabinet]')).toBe('Captain 1960');
    expect(presetsManager.getCurrentPreset).toHaveBeenCalledTimes(1);
  });

  it('activates a preset by id', () => {
    const component = createComponent();
    const activatedPreset = createPreset('preset-3');
    presetsManager.getCurrentPreset.mockReturnValue(activatedPreset);
    presetsManager.setCurrentPreset.mockClear();

    component.activatePreset('preset-3');

    expect(text('[data-selected-preset]')).toBe('preset-3');
    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('preset-3');
    expect(text('[data-cabinet]')).toBe('Captain 1960');
  });

  it('appends a pedal to the configuration', () => {
    const component = createComponent();

    const pedal = component.addPedal('jbd-2');

    expect(pedal).toEqual({ model: 'jbd-2', params: null });
    expect(renderedPedals()).toEqual([
      { model: 'jbd-2', url: null, symbol: null }
    ]);
  });

  it('adds a wap pedal and restores focus', () => {
    const component = createComponent();
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    appendedElements.push(trigger);
    trigger.focus();
    const blurSpy = jest.spyOn(trigger, 'blur');
    const focusSpy = jest.spyOn(trigger, 'focus');
    dialog.open.mockReturnValue({
      afterClosed: () =>
        of({
          url: 'https://example.com/main.js',
          symbol: 'MyPlugin'
        })
    });

    component.requestWAP();

    expect(dialog.open).toHaveBeenCalledWith(WapUrlDialogComponent, {
      width: '320px',
      data: { url: '' }
    });
    expect(blurSpy).toHaveBeenCalledTimes(1);
    expect(focusSpy).toHaveBeenCalledTimes(1);
    expect(renderedPedals()).toEqual([
      {
        model: 'wap',
        url: 'https://example.com/main.js',
        symbol: 'MyPlugin'
      }
    ]);
  });

  it('ignores a wap dialog without data', () => {
    jest.spyOn(document, 'activeElement', 'get').mockReturnValue(null);
    const component = createComponent();
    dialog.open.mockReturnValue({
      afterClosed: () => of(undefined)
    });

    component.requestWAP();

    expect(dialog.open).toHaveBeenCalledWith(WapUrlDialogComponent, {
      width: '320px',
      data: { url: '' }
    });
    expect(renderedPedals()).toEqual([]);
  });

  it('ignores a wap dialog without a symbol', () => {
    const component = createComponent();
    dialog.open.mockReturnValue({
      afterClosed: () => of({ url: 'https://example.com', symbol: '' })
    });

    component.requestWAP();

    expect(renderedPedals()).toEqual([]);
  });

  it('ignores a wap dialog without a url', () => {
    const component = createComponent();
    dialog.open.mockReturnValue({
      afterClosed: () => of({ url: '', symbol: 'MyPlugin' })
    });

    component.requestWAP();

    expect(renderedPedals()).toEqual([]);
  });

  it('initializes a known pedal descriptor and applies params', () => {
    const component = createComponent();
    const fake = createFakePedal();
    const pedal: EffectInfo = {
      model: 'jbd-2',
      params: { active: true }
    };

    component.initPedal(fake.componentRef, pedal);

    expect(fake.component.info).toEqual({
      id: 'jbd-2',
      type: 'Overdrive',
      brand: 'JOSS',
      name: 'Blues Driver',
      model: 'JBD-2'
    });
    expect(fake.component.params).toBe(pedal.params);
  });

  it('initializes a wap pedal descriptor and keeps params when absent', () => {
    const component = createComponent();
    const fake = createFakePedal();
    const initialParams = { active: false };
    fake.component.params = initialParams;
    const pedal: EffectInfo = {
      model: 'custom-plugin',
      params: null,
      url: 'https://example.com/plugin',
      symbol: 'CustomPlugin'
    };

    component.initPedal(fake.componentRef, pedal);

    expect(fake.component.info).toEqual({
      id: 'custom-plugin',
      url: 'https://example.com/plugin',
      symbol: 'CustomPlugin'
    });
    expect(fake.component.params).toBe(initialParams);
  });

  it('removes and destroys a pedal when it requests removal', () => {
    const component = createComponent();
    const fake = createFakePedal();
    const pedal = component.addPedal('jbd-2');
    component.addPedal('jch-1');
    component.initPedal(fake.componentRef, pedal);

    fake.remove.next();

    expect(renderedPedals().map(pedal => pedal.model)).toEqual(['jch-1']);
    expect(fake.destroy).toHaveBeenCalledTimes(1);
  });

  it('stops listening for removal after the pedal is destroyed', () => {
    const component = createComponent();
    const fake = createFakePedal();
    const pedal = component.addPedal('jbd-2');
    component.initPedal(fake.componentRef, pedal);
    fake.destroyPedal();

    fake.remove.next();

    expect(renderedPedals().map(pedal => pedal.model)).toEqual(['jbd-2']);
    expect(fake.destroy).not.toHaveBeenCalled();
  });

  it('activates a preset from a mapped shortcut key', () => {
    presetsManager.getPresetsInfo.mockReturnValue([
      { id: 'preset-1', name: 'Clean' },
      { id: 'preset-2', name: 'Lead' }
    ]);
    const component = createComponent();
    const activatedPreset = createPreset('preset-2');
    presetsManager.getCurrentPreset.mockReturnValue(activatedPreset);
    presetsManager.setCurrentPreset.mockClear();

    component.handlePresetShortcut(
      createKeyboardEvent('2', document.createElement('div'))
    );

    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('preset-2');
    expect(text('[data-selected-preset]')).toBe('preset-2');
    expect(text('[data-cabinet]')).toBe('Captain 1960');
  });

  it('activates the default preset from the zero shortcut', () => {
    presetsManager.getPresetsInfo.mockReturnValue([
      { id: 'preset-1', name: 'Clean' }
    ]);
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));
    const component = createComponent();
    const defaultPreset = createPreset();
    presetsManager.getCurrentPreset.mockReturnValue(defaultPreset);
    presetsManager.setCurrentPreset.mockClear();

    component.handlePresetShortcut(
      createKeyboardEvent('0', document.createElement('div'))
    );

    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('');
    expect(text('[data-selected-preset]')).toBe('');
    expect(text('[data-cabinet]')).toBe('Captain 1960');
  });

  it('ignores unmapped shortcut keys', () => {
    presetsManager.getPresetsInfo.mockReturnValue([
      { id: 'preset-1', name: 'Clean' }
    ]);
    const component = createComponent();
    presetsManager.getCurrentPreset.mockClear();
    presetsManager.setCurrentPreset.mockClear();

    component.handlePresetShortcut(
      createKeyboardEvent('9', document.createElement('div'))
    );

    expect(presetsManager.setCurrentPreset).not.toHaveBeenCalled();
    expect(presetsManager.getCurrentPreset).not.toHaveBeenCalled();
  });

  it('ignores mapped shortcuts while typing in an input', () => {
    presetsManager.getPresetsInfo.mockReturnValue([
      { id: 'preset-1', name: 'Clean' }
    ]);
    const component = createComponent();
    presetsManager.getCurrentPreset.mockClear();
    presetsManager.setCurrentPreset.mockClear();

    component.handlePresetShortcut(
      createKeyboardEvent('1', document.createElement('input'))
    );

    expect(presetsManager.setCurrentPreset).not.toHaveBeenCalled();
    expect(presetsManager.getCurrentPreset).not.toHaveBeenCalled();
  });

  it('saves the selected preset when destroyed', () => {
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));
    const component = createComponent();

    component.ngOnDestroy();

    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('preset-1');
  });
});
