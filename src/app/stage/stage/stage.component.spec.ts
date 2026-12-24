import type { ComponentRef } from '@angular/core';
import { ChangeDetectorRef, EventEmitter } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import type { MatSelectChange } from '@angular/material/select';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { EffectInfo } from '@audio/effects/effect';
import type { AudioIO } from '@audio/interfaces/audio-io.interface';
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
  | 'inputDevices'
  | 'outputDevices'
  | 'takeSnapshot'
  | 'changeInputDevice'
  | 'changeOutputDevice'
  | 'plugLineIn'
  | 'unplugLineIn'
  | 'moveEffect'
> & {
  inputDevices: AudioIO[];
  outputDevices: AudioIO[];
  takeSnapshot: jest.Mock<Preset, []>;
  changeInputDevice: jest.Mock<Promise<void>, [string | null]>;
  changeOutputDevice: jest.Mock<Promise<void>, [string]>;
  plugLineIn: jest.Mock<Promise<void>, []>;
  unplugLineIn: jest.Mock<Promise<void>, []>;
  moveEffect: jest.Mock<undefined, [number, number]>;
};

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
} {
  const component: PedalComponent<unknown> = {
    destroy$: new Subject<void>(),
    params: undefined,
    info: { id: '' },
    remove: new EventEmitter<void>()
  };
  const destroy = jest.fn<undefined, []>();
  const componentRef = {
    instance: component,
    destroy
  } as unknown as ComponentRef<PedalComponent<unknown>>;

  return { component, componentRef, destroy };
}

describe('StageComponent', () => {
  let dialog: { open: jest.Mock<DialogRefStub, [unknown, unknown]> };
  let cdRef: { markForCheck: jest.Mock<undefined, []> };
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
    const fixture = TestBed.createComponent(StageComponent);
    fixture.detectChanges();

    return fixture.componentInstance;
  }

  beforeEach(async () => {
    dialog = { open: jest.fn<DialogRefStub, [unknown, unknown]>() };
    cdRef = { markForCheck: jest.fn<undefined, []>() };
    manager = {
      ...createAudioContextManagerMock(),
      inputDevices: [],
      outputDevices: [],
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
      declarations: [StageComponent],
      providers: [
        { provide: MatDialog, useValue: dialog },
        { provide: ChangeDetectorRef, useValue: cdRef },
        { provide: AudioContextManager, useValue: manager },
        { provide: PresetManagerService, useValue: presetsManager }
      ]
    })
      .overrideComponent(StageComponent, {
        set: {
          template: '',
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

    const component = createComponent();

    expect(component.presets).toBe(presets);
    expect(component.selectedPresetId).toBe('preset-1');
    expect(component.config.cabinet).not.toBe(originalCabinet);
    expect(component.config.cabinet).toEqual(originalCabinet);
  });

  it('exposes the manager devices', () => {
    const component = createComponent();
    manager.inputDevices = [{ id: 'mic-1', label: 'USB Mic' }];
    manager.outputDevices = [{ id: 'speaker-1', label: 'Main Output' }];

    const inputs = component.inputDevices;
    const outputs = component.outputDevices;

    expect(inputs).toEqual([{ id: 'mic-1', label: 'USB Mic' }]);
    expect(outputs).toEqual([{ id: 'speaker-1', label: 'Main Output' }]);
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

    expect(component.isLinePlugged).toBe(true);
    expect(manager.plugLineIn).toHaveBeenCalledTimes(1);
    expect(manager.unplugLineIn).not.toHaveBeenCalled();
  });

  it('unplugs the line in when toggled off', () => {
    const component = createComponent();
    component.isLinePlugged = true;

    component.toggleLineConnection();

    expect(component.isLinePlugged).toBe(false);
    expect(manager.unplugLineIn).toHaveBeenCalledTimes(1);
    expect(manager.plugLineIn).not.toHaveBeenCalled();
  });

  it('moves dropped pedals in config and manager', () => {
    const component = createComponent();
    const pedalA: EffectInfo = { model: 'a', params: { active: true } };
    const pedalB: EffectInfo = { model: 'b', params: { active: true } };
    const pedalC: EffectInfo = { model: 'c', params: { active: true } };
    component.config.pedals = [pedalA, pedalB, pedalC];
    const event: NgsgOrderChange<EffectInfo> = {
      previousOrder: [pedalA, pedalB, pedalC],
      currentOrder: [pedalB, pedalA, pedalC]
    };

    component.dropPedal(event, pedalB);

    expect(component.config.pedals).toEqual([pedalB, pedalA, pedalC]);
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
    expect(component.presets).toBe(newPresets);
    expect(component.selectedPresetId).toBe('generated-1');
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
    expect(component.presets).toBe(newPresets);
    expect(component.selectedPresetId).toBe('generated-1');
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
    expect(component.presets).toBe(remainingPresets);
    expect(component.selectedPresetId).toBe('');
    expect(component.config).toBe(defaultPreset);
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

    expect(component.selectedPresetId).toBe('');
    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('');
    expect(component.config).toBe(defaultPreset);
    expect(presetsManager.getCurrentPreset).toHaveBeenCalledTimes(1);
  });

  it('activates a preset by id', () => {
    const component = createComponent();
    const activatedPreset = createPreset('preset-3');
    presetsManager.getCurrentPreset.mockReturnValue(activatedPreset);
    presetsManager.setCurrentPreset.mockClear();

    component.activatePreset('preset-3');

    expect(component.selectedPresetId).toBe('preset-3');
    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('preset-3');
    expect(component.config).toBe(activatedPreset);
  });

  it('appends a pedal to the configuration', () => {
    const component = createComponent();
    component.config.pedals = [];

    component.addPedal('jbd-2');

    expect(component.config.pedals).toEqual([{ model: 'jbd-2', params: null }]);
  });

  it('adds a wap pedal and restores focus', () => {
    const component = createComponent();
    const componentCdRef = (
      component as unknown as { cdRef: ChangeDetectorRef }
    ).cdRef;
    const markForCheckSpy = jest.spyOn(componentCdRef, 'markForCheck');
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
    expect(component.config.pedals).toEqual([
      {
        model: 'wap',
        params: null,
        url: 'https://example.com/main.js',
        symbol: 'MyPlugin'
      }
    ]);
    expect(markForCheckSpy).toHaveBeenCalledTimes(1);
  });

  it('ignores a wap dialog without data', () => {
    jest.spyOn(document, 'activeElement', 'get').mockReturnValue(null);
    const component = createComponent();
    const componentCdRef = (
      component as unknown as { cdRef: ChangeDetectorRef }
    ).cdRef;
    const markForCheckSpy = jest.spyOn(componentCdRef, 'markForCheck');
    dialog.open.mockReturnValue({
      afterClosed: () => of(undefined)
    });

    component.requestWAP();

    expect(dialog.open).toHaveBeenCalledWith(WapUrlDialogComponent, {
      width: '320px',
      data: { url: '' }
    });
    expect(component.config.pedals).toEqual([]);
    expect(markForCheckSpy).not.toHaveBeenCalled();
  });

  it('ignores a wap dialog without a symbol', () => {
    const component = createComponent();
    const componentCdRef = (
      component as unknown as { cdRef: ChangeDetectorRef }
    ).cdRef;
    const markForCheckSpy = jest.spyOn(componentCdRef, 'markForCheck');
    dialog.open.mockReturnValue({
      afterClosed: () => of({ url: 'https://example.com', symbol: '' })
    });

    component.requestWAP();

    expect(component.config.pedals).toEqual([]);
    expect(markForCheckSpy).not.toHaveBeenCalled();
  });

  it('ignores a wap dialog without a url', () => {
    const component = createComponent();
    dialog.open.mockReturnValue({
      afterClosed: () => of({ url: '', symbol: 'MyPlugin' })
    });

    component.requestWAP();

    expect(component.config.pedals).toEqual([]);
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
    const pedal: EffectInfo = {
      model: 'jbd-2',
      params: { active: true }
    };
    const otherPedal: EffectInfo = {
      model: 'jch-1',
      params: { active: false }
    };
    component.config.pedals = [pedal, otherPedal];
    component.initPedal(fake.componentRef, pedal);

    fake.component.remove.emit();

    expect(component.config.pedals).toEqual([otherPedal]);
    expect(fake.destroy).toHaveBeenCalledTimes(1);
  });

  it('stops listening for removal after the pedal is destroyed', () => {
    const component = createComponent();
    const fake = createFakePedal();
    const pedal: EffectInfo = {
      model: 'jbd-2',
      params: { active: true }
    };
    component.config.pedals = [pedal];
    component.initPedal(fake.componentRef, pedal);
    fake.component.destroy$.next();

    fake.component.remove.emit();

    expect(component.config.pedals).toEqual([pedal]);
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
    expect(component.selectedPresetId).toBe('preset-2');
    expect(component.config).toBe(activatedPreset);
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
    expect(component.selectedPresetId).toBe('');
    expect(component.config).toBe(defaultPreset);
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
