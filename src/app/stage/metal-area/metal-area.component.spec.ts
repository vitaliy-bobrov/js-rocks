import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { Distortion } from '@audio/effects/distortion';
import {
  createAudioContextManagerMock,
  getAddedEffect
} from '../../../testing/audio-context-manager.mock';
import { StompboxHarness } from '../../../testing/harnesses/stompbox.harness';
import { MetalAreaComponent } from './metal-area.component';

describe('MetalAreaComponent', () => {
  let component: MetalAreaComponent;
  let fixture: ComponentFixture<MetalAreaComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;
  const getEffect = () => getAddedEffect<Distortion>(manager);

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      imports: [MetalAreaComponent],
      providers: [{ provide: AudioContextManager, useValue: manager }]
    }).compileComponents();
  });

  beforeEach(() => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const icon =
      TestBed.inject(DomSanitizer).bypassSecurityTrustHtml('<svg></svg>');
    iconRegistry.addSvgIconLiteral('delete', icon);
    iconRegistry.addSvgIconLiteral('arrow_forward', icon);
    fixture = TestBed.createComponent(MetalAreaComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    component.info = {
      id: 'jmt-2',
      name: 'Metal Area',
      model: 'MT-2'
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
      distortion: 0.5,
      tone: 0.5,
      active: false
    };

    expect(component.params).toEqual(expectedParams);
  });

  it('should create a distortion effect with the component settings', () => {
    const tunings = (
      getEffect() as unknown as {
        tunings: {
          curveType: string;
          preFilterRange: [number, number];
          postFilter: number;
        };
      }
    ).tunings;

    expect(getEffect()).toBeInstanceOf(Distortion);
    expect(getEffect().takeSnapshot()).toEqual({
      model: 'jmt-2',
      params: {
        active: false,
        level: 0.5,
        distortion: 0.5,
        tone: 0.5
      }
    });
    expect(tunings).toMatchObject({
      curveType: 'sustained',
      preFilterRange: [250, 7000],
      postFilter: 5000
    });
  });

  it('should render the pedal info', () => {
    expect(element.textContent).toContain('Metal Area');
    expect(element.textContent).toContain('MT-2');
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
