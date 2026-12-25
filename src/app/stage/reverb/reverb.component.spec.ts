import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { ConvolverService } from '@audio/convolver.service';
import { Reverb } from '@audio/effects/reverb';
import type { AudioContext } from 'standardized-audio-context';
import {
  createAudioContextManagerMock,
  getAddedEffect
} from '../../../testing/audio-context-manager.mock';
import { PedalHarness } from '../../../testing/harnesses/pedal.harness';
import { ReverbComponent } from './reverb.component';

describe('ReverbComponent', () => {
  let component: ReverbComponent;
  let fixture: ComponentFixture<ReverbComponent>;
  let harness: PedalHarness;
  let manager: ReturnType<typeof createAudioContextManagerMock>;
  const getEffect = () => getAddedEffect<Reverb>(manager);
  let loadIR: jest.Mock<Promise<AudioBuffer>, [AudioContext, string]>;

  beforeEach(async () => {
    manager = createAudioContextManagerMock();
    loadIR = jest
      .fn<Promise<AudioBuffer>, [AudioContext, string]>()
      .mockResolvedValue({} as AudioBuffer);

    await TestBed.configureTestingModule({
      imports: [ReverbComponent],
      providers: [
        { provide: AudioContextManager, useValue: manager },
        { provide: ConvolverService, useValue: { loadIR } }
      ]
    }).compileComponents();
  });

  beforeEach(() => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const icon =
      TestBed.inject(DomSanitizer).bypassSecurityTrustHtml('<svg></svg>');
    iconRegistry.addSvgIconLiteral('delete', icon);
    iconRegistry.addSvgIconLiteral('arrow_forward', icon);
    fixture = TestBed.createComponent(ReverbComponent);
    component = fixture.componentInstance;
    component.info = {
      id: 'jrv-6',
      name: 'Reverb',
      model: 'RV-6'
    };
  });

  async function createHarness(): Promise<PedalHarness> {
    return TestbedHarnessEnvironment.harnessForFixture(fixture, PedalHarness);
  }

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should create with the pedal host class', async () => {
    fixture.detectChanges();
    harness = await createHarness();

    expect(component).toBeTruthy();
    expect(await harness.hasPedalClass()).toBe(true);
  });

  it('should expose the default parameters', () => {
    fixture.detectChanges();
    const expectedParams = {
      level: 0.6,
      tone: 0.75,
      time: 5,
      active: false,
      type: 'Hall'
    };

    expect(component.params).toEqual(expectedParams);
  });

  it('should create a reverb effect for the configured type', () => {
    fixture.detectChanges();

    expect(getEffect()).toBeInstanceOf(Reverb);
    expect(loadIR).toHaveBeenCalledWith(manager.context, 'reverb/hall.wav');
    expect(getEffect().takeSnapshot()).toEqual({
      model: 'jrv-6',
      params: {
        active: false,
        tone: 0.75,
        time: 5,
        level: 0.6,
        type: 'Hall'
      }
    });
  });

  it('should switch to another reverb type', () => {
    fixture.detectChanges();
    const updateSpy = jest.spyOn(getEffect(), 'updateConvolver');
    const ir = Promise.resolve({} as AudioBuffer);
    loadIR.mockReturnValue(ir);

    component.switchType('reverb/plate.wav');

    expect(loadIR).toHaveBeenLastCalledWith(
      manager.context,
      'reverb/plate.wav'
    );
    expect(updateSpy).toHaveBeenCalledWith(ir, 5, 'Plate');
    expect(getEffect().takeSnapshot().params.type).toBe('Plate');
  });

  it('should fall back to the hall reverb for an unknown type value', () => {
    fixture.detectChanges();

    component.switchType('reverb/unknown.wav');

    expect(getEffect().takeSnapshot().params.type).toBe('Hall');
    expect(loadIR).toHaveBeenLastCalledWith(
      manager.context,
      'reverb/unknown.wav'
    );
  });

  it('should fall back to the hall reverb for an unknown type label', () => {
    component.params.type = 'Unknown';
    fixture.detectChanges();

    expect(loadIR).toHaveBeenCalledWith(manager.context, 'reverb/hall.wav');
  });

  it('should render the pedal info', async () => {
    fixture.detectChanges();
    harness = await createHarness();

    expect(await harness.getText()).toContain('Reverb');
    expect(await harness.getText()).toContain('RV-6');
  });

  it('should emit remove when the remove button is clicked', async () => {
    fixture.detectChanges();
    harness = await createHarness();
    const removeHandler = jest.fn();
    component.remove.subscribe(removeHandler);

    await harness.clickRemove();

    expect(removeHandler).toHaveBeenCalledTimes(1);
  });

  it('should detach and dispose the effect on destroy', () => {
    fixture.detectChanges();
    const effect = getEffect();
    const disposeSpy = jest.spyOn(effect, 'dispose');

    fixture.destroy();

    expect(manager.removeEffect).toHaveBeenCalledWith(effect);
    expect(disposeSpy).toHaveBeenCalledTimes(1);
  });
});
