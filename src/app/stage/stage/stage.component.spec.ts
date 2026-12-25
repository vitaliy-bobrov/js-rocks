import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentRef, OutputEmitterRef } from '@angular/core';
import { Component, output } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatIconRegistry } from '@angular/material/icon';
import type { MatSelectChange } from '@angular/material/select';
import { MatSelectHarness } from '@angular/material/select/testing';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { ConvolverService } from '@audio/convolver.service';
import type { EffectInfo } from '@audio/effects/effect';
import type { Preset, PresetInfo } from '@audio/preset-manager.service';
import { PresetManagerService } from '@audio/preset-manager.service';
import type { Observable } from 'rxjs';
import { of, Subject } from 'rxjs';
import { createAudioContextManagerMock } from '../../../testing/audio-context-manager.mock';
import { StageHarness } from '../../../testing/harnesses/stage.harness';
import type { LoadablePedalLoader } from '../lazy-pedal/lazy-pedal.component';
import { PEDAL_LOADERS } from '../lazy-pedal/lazy-pedal.component';
import type { PedalComponent } from '../pedal.interface';
import { PresetNameDialogComponent } from '../preset-name-dialog/preset-name-dialog.component';
import { WapUrlDialogComponent } from '../wap-url-dialog/wap-url-dialog.component';
import { StageComponent } from './stage.component';

@Component({
  selector: 'jsr-stage-test-pedal',
  template:
    '<span data-pedal [attr.data-model]="info.id" [attr.data-url]="info.url" [attr.data-symbol]="info.symbol"></span>'
})
class StageTestPedalComponent implements PedalComponent<unknown> {
  params: unknown = { active: false };
  info = { id: '' };
  readonly remove = output();
}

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
  const testLoader: LoadablePedalLoader = () =>
    Promise.resolve(StageTestPedalComponent);
  const testLoaders: Record<string, LoadablePedalLoader> = {
    'jbd-2': testLoader,
    'jch-1': testLoader,
    a: testLoader,
    b: testLoader,
    c: testLoader,
    wap: testLoader
  };
  let dialog: { open: jest.Mock<DialogRefStub, [unknown, unknown]> };
  let fixture: ComponentFixture<StageComponent>;
  let harness: StageHarness;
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

  async function createComponent(): Promise<StageComponent> {
    fixture = TestBed.createComponent(StageComponent);
    fixture.detectChanges();
    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      StageHarness
    );

    return fixture.componentInstance;
  }

  async function settle(): Promise<void> {
    await fixture.whenStable();
    for (let index = 0; index < 3; index += 1) {
      await Promise.resolve();
      fixture.detectChanges();
    }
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
    for (const id of [
      'page-actions-container',
      'nav-configurations-container'
    ]) {
      const container = document.createElement('div');
      container.id = id;
      document.body.appendChild(container);
      appendedElements.push(container);
    }

    await TestBed.configureTestingModule({
      imports: [StageComponent],
      providers: [
        { provide: MatDialog, useValue: dialog },
        { provide: AudioContextManager, useValue: manager },
        { provide: PresetManagerService, useValue: presetsManager },
        {
          provide: ConvolverService,
          useValue: {
            loadIR: jest.fn().mockResolvedValue({})
          }
        }
      ]
    })
      .overrideComponent(StageComponent, {
        set: {
          providers: [{ provide: PEDAL_LOADERS, useValue: testLoaders }]
        }
      })
      .compileComponents();

    const iconRegistry = TestBed.inject(MatIconRegistry);
    const icon =
      TestBed.inject(DomSanitizer).bypassSecurityTrustHtml('<svg></svg>');
    for (const name of [
      'settings_input_svideo',
      'radio_button_checked',
      'radio_button_unchecked',
      'list',
      'blank',
      'save',
      'delete',
      'add',
      'more_vert'
    ]) {
      iconRegistry.addSvgIconLiteral(name, icon);
    }
  });

  afterEach(() => {
    for (const element of appendedElements) {
      element.remove();
    }
    appendedElements = [];
    jest.restoreAllMocks();
  });

  it('loads presets and the current configuration on init', async () => {
    const presets = [
      { id: 'preset-1', name: 'Clean' },
      { id: 'preset-2', name: 'Lead' }
    ];
    presetsManager.getPresetsInfo.mockReturnValue(presets);
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));

    await createComponent();

    expect(presetsManager.getPresetsInfo).toHaveBeenCalledTimes(1);
    expect(presetsManager.getCurrentPreset).toHaveBeenCalledTimes(1);
    expect(await harness.getCabinet()).toContain('JCM800');
  });

  it('exposes the manager devices', async () => {
    manager.activeInput.set('mic-1');
    manager.activeOutput.set('speaker-1');
    manager.inputDevices.set([{ id: 'mic-1', label: 'USB Mic' }]);
    manager.outputDevices.set([{ id: 'speaker-1', label: 'Main Output' }]);

    await createComponent();

    const selects =
      await TestbedHarnessEnvironment.documentRootLoader(
        fixture
      ).getAllHarnesses(MatSelectHarness);
    expect(selects).toHaveLength(2);
    expect(
      await Promise.all(selects.map(select => select.getValueText()))
    ).toEqual(['USB Mic', 'Main Output']);
  });

  it('changes the input device', async () => {
    const component = await createComponent();
    const event = { value: 'mic-2' } as unknown as MatSelectChange;

    component.handleInputDeviceChange(event);

    expect(manager.changeInputDevice).toHaveBeenCalledWith('mic-2');
  });

  it('passes a null input device through', async () => {
    const component = await createComponent();
    const event = { value: null } as unknown as MatSelectChange;

    component.handleInputDeviceChange(event);

    expect(manager.changeInputDevice).toHaveBeenCalledWith(null);
  });

  it('changes the output device', async () => {
    const component = await createComponent();
    const event = { value: 'speaker-2' } as unknown as MatSelectChange;

    component.handleOutputDeviceChange(event);

    expect(manager.changeOutputDevice).toHaveBeenCalledWith('speaker-2');
  });

  it('plugs the line in when toggled on', async () => {
    await createComponent();

    await harness.clickLineToggle();

    expect(await harness.isPlugged()).toBe('true');
    expect(manager.plugLineIn).toHaveBeenCalledTimes(1);
    expect(manager.unplugLineIn).not.toHaveBeenCalled();
  });

  it('unplugs the line in when toggled off', async () => {
    await createComponent();

    await harness.clickLineToggle();
    await harness.clickLineToggle();

    expect(await harness.isPlugged()).toBe('false');
    expect(manager.unplugLineIn).toHaveBeenCalledTimes(1);
    expect(manager.plugLineIn).toHaveBeenCalledTimes(1);
  });

  it('moves dropped pedals in config and manager', async () => {
    const component = await createComponent();
    component.addPedal('a');
    component.addPedal('b');
    component.addPedal('c');

    await settle();
    expect((await harness.getPedals()).map(pedal => pedal.model)).toEqual([
      'a',
      'b',
      'c'
    ]);

    component.dropPedal({ previousIndex: 1, currentIndex: 0 });
    await settle();

    expect((await harness.getPedals()).map(pedal => pedal.model)).toEqual([
      'b',
      'a',
      'c'
    ]);
    expect(manager.moveEffect).toHaveBeenCalledWith(1, 0);
  });

  it('ignores a drop that does not change the pedal order', async () => {
    const component = await createComponent();
    component.addPedal('a');
    component.addPedal('b');
    await settle();

    component.dropPedal({ previousIndex: 1, currentIndex: 1 });
    await settle();

    expect((await harness.getPedals()).map(pedal => pedal.model)).toEqual([
      'a',
      'b'
    ]);
    expect(manager.moveEffect).not.toHaveBeenCalled();
  });

  it('opens the preset dialog, restores focus, and saves a new preset', async () => {
    const component = await createComponent();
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
    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('generated-1');
  });

  it('handles a missing active element when opening the preset dialog', async () => {
    jest.spyOn(document, 'activeElement', 'get').mockReturnValue(null);
    const component = await createComponent();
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

  it('updates an existing preset when requesting a save', async () => {
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));
    const component = await createComponent();
    const snapshot = createPreset();
    manager.takeSnapshot.mockReturnValue(snapshot);

    component.requestSavePreset();

    expect(dialog.open).not.toHaveBeenCalled();
    expect(presetsManager.updatePreset).toHaveBeenCalledWith(snapshot);
    expect(snapshot.id).toBe('preset-1');
  });

  it('opens the naming dialog when requesting a save without a preset id', async () => {
    const component = await createComponent();
    const openSpy = jest
      .spyOn(component, 'openPresetNameDialog')
      .mockImplementation(() => undefined);

    component.requestSavePreset();

    expect(openSpy).toHaveBeenCalledTimes(1);
    expect(dialog.open).not.toHaveBeenCalled();
  });

  it('does nothing when saving without a name or preset id', async () => {
    const component = await createComponent();

    component.savePreset();

    expect(manager.takeSnapshot).not.toHaveBeenCalled();
    expect(presetsManager.addPreset).not.toHaveBeenCalled();
    expect(presetsManager.updatePreset).not.toHaveBeenCalled();
  });

  it('updates the selected preset when saving it', async () => {
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));
    const component = await createComponent();
    const snapshot = createPreset();
    manager.takeSnapshot.mockReturnValue(snapshot);

    component.savePreset();

    expect(snapshot.id).toBe('preset-1');
    expect(presetsManager.updatePreset).toHaveBeenCalledWith(snapshot);
    expect(presetsManager.addPreset).not.toHaveBeenCalled();
  });

  it('adds and selects a new preset when saving with a name', async () => {
    const component = await createComponent();
    const snapshot = createPreset();
    const newPresets = [{ id: 'generated-1', name: 'Lead' }];
    manager.takeSnapshot.mockReturnValue(snapshot);
    presetsManager.addPreset.mockReturnValue({
      presets: newPresets,
      id: 'generated-1'
    });

    component.savePreset('Lead');

    expect(presetsManager.addPreset).toHaveBeenCalledWith(snapshot, 'Lead');
    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('generated-1');
    expect(presetsManager.updatePreset).not.toHaveBeenCalled();
  });

  it('maps a newly saved preset to the first shortcut', async () => {
    const component = await createComponent();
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

  it('deletes the selected preset and reloads the configuration', async () => {
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));
    const component = await createComponent();
    const remainingPresets = [{ id: 'preset-2', name: 'Lead' }];
    const defaultPreset = createPreset();
    presetsManager.removePreset.mockReturnValue(remainingPresets);
    presetsManager.getCurrentPreset.mockReturnValue(defaultPreset);
    presetsManager.getCurrentPreset.mockClear();

    component.deletePreset();

    expect(presetsManager.removePreset).toHaveBeenCalledWith('preset-1');
    expect(await harness.getCabinet()).toContain('JCM800');
    expect(presetsManager.getCurrentPreset).toHaveBeenCalledTimes(1);
  });

  it('removes a deleted preset from the shortcut map', async () => {
    presetsManager.getPresetsInfo.mockReturnValue([
      { id: 'preset-1', name: 'Clean' },
      { id: 'preset-2', name: 'Lead' }
    ]);
    const component = await createComponent();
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

  it('clears the selected preset and reloads the default', async () => {
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));
    const component = await createComponent();
    const defaultPreset = createPreset();
    presetsManager.getCurrentPreset.mockReturnValue(defaultPreset);
    presetsManager.getCurrentPreset.mockClear();

    component.blankPreset();

    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('');
    expect(await harness.getCabinet()).toContain('JCM800');
    expect(presetsManager.getCurrentPreset).toHaveBeenCalledTimes(1);
  });

  it('activates a preset by id', async () => {
    const component = await createComponent();
    const activatedPreset = createPreset('preset-3');
    presetsManager.getCurrentPreset.mockReturnValue(activatedPreset);
    presetsManager.setCurrentPreset.mockClear();

    component.activatePreset('preset-3');

    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('preset-3');
    expect(await harness.getCabinet()).toContain('JCM800');
  });

  it('appends a pedal to the configuration', async () => {
    const component = await createComponent();

    const pedal = component.addPedal('jbd-2');
    await settle();

    expect(pedal).toEqual({ model: 'jbd-2', params: null });
    expect(await harness.getPedals()).toEqual([
      { model: 'jbd-2', url: null, symbol: null }
    ]);
  });

  it('adds a wap pedal and restores focus', async () => {
    const component = await createComponent();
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
    await settle();

    expect(dialog.open).toHaveBeenCalledWith(WapUrlDialogComponent, {
      width: '320px',
      data: { url: '' }
    });
    expect(blurSpy).toHaveBeenCalledTimes(1);
    expect(focusSpy).toHaveBeenCalledTimes(1);
    expect(await harness.getPedals()).toEqual([
      {
        model: 'wap',
        url: 'https://example.com/main.js',
        symbol: 'MyPlugin'
      }
    ]);
  });

  it('ignores a wap dialog without data', async () => {
    jest.spyOn(document, 'activeElement', 'get').mockReturnValue(null);
    const component = await createComponent();
    dialog.open.mockReturnValue({
      afterClosed: () => of(undefined)
    });

    component.requestWAP();
    await settle();

    expect(dialog.open).toHaveBeenCalledWith(WapUrlDialogComponent, {
      width: '320px',
      data: { url: '' }
    });
    expect(await harness.getPedals()).toEqual([]);
  });

  it('ignores a wap dialog without a symbol', async () => {
    const component = await createComponent();
    dialog.open.mockReturnValue({
      afterClosed: () => of({ url: 'https://example.com', symbol: '' })
    });

    component.requestWAP();
    await settle();

    expect(await harness.getPedals()).toEqual([]);
  });

  it('ignores a wap dialog without a url', async () => {
    const component = await createComponent();
    dialog.open.mockReturnValue({
      afterClosed: () => of({ url: '', symbol: 'MyPlugin' })
    });

    component.requestWAP();
    await settle();

    expect(await harness.getPedals()).toEqual([]);
  });

  it('initializes a known pedal descriptor and applies params', async () => {
    const component = await createComponent();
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

  it('initializes a wap pedal descriptor and keeps params when absent', async () => {
    const component = await createComponent();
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

  it('removes and destroys a pedal when it requests removal', async () => {
    const component = await createComponent();
    const fake = createFakePedal();
    const pedal = component.addPedal('jbd-2');
    component.addPedal('jch-1');
    await settle();
    component.initPedal(fake.componentRef, pedal);

    fake.remove.next();
    await settle();

    expect((await harness.getPedals()).map(pedal => pedal.model)).toEqual([
      'jch-1'
    ]);
    expect(fake.destroy).toHaveBeenCalledTimes(1);
  });

  it('stops listening for removal after the pedal is destroyed', async () => {
    const component = await createComponent();
    const fake = createFakePedal();
    const pedal = component.addPedal('jbd-2');
    await settle();
    component.initPedal(fake.componentRef, pedal);
    fake.destroyPedal();

    fake.remove.next();
    await settle();

    expect((await harness.getPedals()).map(pedal => pedal.model)).toEqual([
      'jbd-2'
    ]);
    expect(fake.destroy).not.toHaveBeenCalled();
  });

  it('activates a preset from a mapped shortcut key', async () => {
    presetsManager.getPresetsInfo.mockReturnValue([
      { id: 'preset-1', name: 'Clean' },
      { id: 'preset-2', name: 'Lead' }
    ]);
    const component = await createComponent();
    const activatedPreset = createPreset('preset-2');
    presetsManager.getCurrentPreset.mockReturnValue(activatedPreset);
    presetsManager.setCurrentPreset.mockClear();

    component.handlePresetShortcut(
      createKeyboardEvent('2', document.createElement('div'))
    );

    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('preset-2');
    expect(await harness.getCabinet()).toContain('JCM800');
  });

  it('activates the default preset from the zero shortcut', async () => {
    presetsManager.getPresetsInfo.mockReturnValue([
      { id: 'preset-1', name: 'Clean' }
    ]);
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));
    const component = await createComponent();
    const defaultPreset = createPreset();
    presetsManager.getCurrentPreset.mockReturnValue(defaultPreset);
    presetsManager.setCurrentPreset.mockClear();

    component.handlePresetShortcut(
      createKeyboardEvent('0', document.createElement('div'))
    );

    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('');
    expect(await harness.getCabinet()).toContain('JCM800');
  });

  it('ignores unmapped shortcut keys', async () => {
    presetsManager.getPresetsInfo.mockReturnValue([
      { id: 'preset-1', name: 'Clean' }
    ]);
    const component = await createComponent();
    presetsManager.getCurrentPreset.mockClear();
    presetsManager.setCurrentPreset.mockClear();

    component.handlePresetShortcut(
      createKeyboardEvent('9', document.createElement('div'))
    );

    expect(presetsManager.setCurrentPreset).not.toHaveBeenCalled();
    expect(presetsManager.getCurrentPreset).not.toHaveBeenCalled();
  });

  it('ignores mapped shortcuts while typing in an input', async () => {
    presetsManager.getPresetsInfo.mockReturnValue([
      { id: 'preset-1', name: 'Clean' }
    ]);
    const component = await createComponent();
    presetsManager.getCurrentPreset.mockClear();
    presetsManager.setCurrentPreset.mockClear();

    component.handlePresetShortcut(
      createKeyboardEvent('1', document.createElement('input'))
    );

    expect(presetsManager.setCurrentPreset).not.toHaveBeenCalled();
    expect(presetsManager.getCurrentPreset).not.toHaveBeenCalled();
  });

  it('saves the selected preset when destroyed', async () => {
    presetsManager.getCurrentPreset.mockReturnValue(createPreset('preset-1'));
    const component = await createComponent();

    component.ngOnDestroy();

    expect(presetsManager.setCurrentPreset).toHaveBeenCalledWith('preset-1');
  });
});
