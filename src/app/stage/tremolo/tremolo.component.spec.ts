import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { Tremolo } from '@audio/effects/tremolo';
import {
  createAudioContextManagerMock,
  getAddedEffect
} from '../../../testing/audio-context-manager.mock';
import { PedalHarness } from '../../../testing/harnesses/pedal.harness';
import { TremoloComponent } from './tremolo.component';

describe('TremoloComponent', () => {
  let component: TremoloComponent;
  let fixture: ComponentFixture<TremoloComponent>;
  let harness: PedalHarness;
  let manager: ReturnType<typeof createAudioContextManagerMock>;
  const getEffect = () => getAddedEffect<Tremolo>(manager);

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      imports: [TremoloComponent],
      providers: [{ provide: AudioContextManager, useValue: manager }]
    }).compileComponents();
  });

  beforeEach(async () => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const icon =
      TestBed.inject(DomSanitizer).bypassSecurityTrustHtml('<svg></svg>');
    iconRegistry.addSvgIconLiteral('delete', icon);
    iconRegistry.addSvgIconLiteral('arrow_forward', icon);
    fixture = TestBed.createComponent(TremoloComponent);
    component = fixture.componentInstance;
    component.info = {
      id: 'jtr-2',
      name: 'Tremolo',
      model: 'TR-2'
    };
    fixture.detectChanges();

    harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      PedalHarness
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should create with the pedal host class', async () => {
    expect(component).toBeTruthy();
    expect(await harness.hasPedalClass()).toBe(true);
  });

  it('should expose the default parameters', () => {
    const expectedParams = {
      rate: 4.2,
      depth: 50,
      level: 0.5,
      wave: 0.5,
      active: false,
      type: 'trapezoid'
    };

    expect(component.params).toEqual(expectedParams);
  });

  it('should create a tremolo effect with the component settings', () => {
    expect(getEffect()).toBeInstanceOf(Tremolo);
    expect(getEffect().takeSnapshot()).toEqual({
      model: 'jtr-2',
      params: {
        active: false,
        level: 0.5,
        rate: 4.2,
        depth: 50,
        wave: 0.5
      }
    });
  });

  it('should render the pedal info', async () => {
    expect(await harness.getText()).toContain('Tremolo');
    expect(await harness.getText()).toContain('TR-2');
  });

  it('should emit remove when the remove button is clicked', async () => {
    const removeHandler = jest.fn();
    component.remove.subscribe(removeHandler);

    await harness.clickRemove();

    expect(removeHandler).toHaveBeenCalledTimes(1);
  });

  it('should detach and dispose the effect on destroy', () => {
    const effect = getEffect();
    const disposeSpy = jest.spyOn(effect, 'dispose');

    fixture.destroy();

    expect(manager.removeEffect).toHaveBeenCalledWith(effect);
    expect(disposeSpy).toHaveBeenCalledTimes(1);
  });
});
