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
import { StompboxHarness } from '../../../testing/harnesses/stompbox.harness';
import { SoftYellowTremoloComponent } from './soft-yellow-tremolo.component';

describe('SoftYellowTremoloComponent', () => {
  let component: SoftYellowTremoloComponent;
  let fixture: ComponentFixture<SoftYellowTremoloComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;
  const getEffect = () => getAddedEffect<Tremolo>(manager);

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      imports: [SoftYellowTremoloComponent],
      providers: [{ provide: AudioContextManager, useValue: manager }]
    }).compileComponents();
  });

  beforeEach(() => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const icon =
      TestBed.inject(DomSanitizer).bypassSecurityTrustHtml('<svg></svg>');
    iconRegistry.addSvgIconLiteral('delete', icon);
    iconRegistry.addSvgIconLiteral('arrow_forward', icon);
    fixture = TestBed.createComponent(SoftYellowTremoloComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    component.info = {
      id: 'soft-yellow-tremolo',
      brand: 'Doctor',
      name: 'Soft Yellow Tremolo',
      model: 'SYT'
    };
    fixture.detectChanges();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should create with the pedal host class', () => {
    expect(component).toBeTruthy();
    expect(element.classList).toContain('pedal');
  });

  it('should expose the default parameters', () => {
    const expectedParams = {
      level: 0.5,
      rate: 3,
      depth: 50,
      active: false,
      type: 'sine'
    };

    expect(component.params).toEqual(expectedParams);
  });

  it('should create a tremolo effect with the component settings', () => {
    expect(getEffect()).toBeInstanceOf(Tremolo);
    expect(getEffect().takeSnapshot()).toEqual({
      model: 'soft-yellow-tremolo',
      params: {
        active: false,
        level: 0.5,
        rate: 3,
        depth: 50,
        wave: 0
      }
    });
  });

  it('should render the pedal info', () => {
    expect(element.textContent).toContain('Doctor');
    expect(element.textContent).toContain('Soft Yellow Tremolo');
  });

  it('should emit remove when the remove button is clicked', async () => {
    const removeHandler = jest.fn();
    component.remove.subscribe(removeHandler);
    const harness =
      await TestbedHarnessEnvironment.loader(fixture).getHarness(
        StompboxHarness
      );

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
