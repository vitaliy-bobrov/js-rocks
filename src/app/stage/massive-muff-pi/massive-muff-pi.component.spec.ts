import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { Muff } from '@audio/effects/muff';
import {
  createAudioContextManagerMock,
  getAddedEffect
} from '../../../testing/audio-context-manager.mock';
import { StompboxHarness } from '../../../testing/harnesses/stompbox.harness';
import { MassiveMuffPiComponent } from './massive-muff-pi.component';

describe('MassiveMuffPiComponent', () => {
  let component: MassiveMuffPiComponent;
  let fixture: ComponentFixture<MassiveMuffPiComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;
  const getEffect = () => getAddedEffect<Muff>(manager);

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      imports: [MassiveMuffPiComponent],
      providers: [{ provide: AudioContextManager, useValue: manager }]
    }).compileComponents();
  });

  beforeEach(() => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const icon =
      TestBed.inject(DomSanitizer).bypassSecurityTrustHtml('<svg></svg>');
    iconRegistry.addSvgIconLiteral('delete', icon);
    iconRegistry.addSvgIconLiteral('arrow_forward', icon);
    fixture = TestBed.createComponent(MassiveMuffPiComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    component.info = {
      id: 'js-bmf',
      name: 'Big Muff Pi',
      model: 'BMF'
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
      sustain: 0.5,
      tone: 0.5,
      active: false
    };

    expect(component.params).toEqual(expectedParams);
  });

  it('should create a muff effect with the component settings', () => {
    const tunings = (
      getEffect() as unknown as {
        tunings: {
          curveType: string;
          boost: number;
          preFilterRange: [number, number];
          toneRange: [number, number];
          postFilterRanges: [number, number, number, number];
        };
      }
    ).tunings;

    expect(getEffect()).toBeInstanceOf(Muff);
    expect(getEffect().takeSnapshot()).toEqual({
      model: 'js-bmf',
      params: {
        active: false,
        level: 0.5,
        sustain: 0.5,
        tone: 0.5
      }
    });
    expect(tunings).toEqual({
      curveType: 'arch',
      boost: 16.7,
      preFilterRange: [3.84, 1215.3],
      toneRange: [482.39, 1206.27],
      postFilterRanges: [55, 1780, 94, 1170]
    });
  });

  it('should render the pedal info', () => {
    expect(element.textContent).toContain('Big Muff Pi');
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
