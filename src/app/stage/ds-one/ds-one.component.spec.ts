import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { Distortion } from '@audio/effects/distortion';
import { createAudioContextManagerMock } from '../../../testing/audio-context-manager.mock';
import { PedalUiModule } from '../pedal-ui.module';
import { DsOneComponent } from './ds-one.component';

describe('DsOneComponent', () => {
  let component: DsOneComponent;
  let fixture: ComponentFixture<DsOneComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      declarations: [DsOneComponent],
      imports: [PedalUiModule],
      providers: [{ provide: AudioContextManager, useValue: manager }]
    }).compileComponents();
  });

  beforeEach(() => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const icon =
      TestBed.inject(DomSanitizer).bypassSecurityTrustHtml('<svg></svg>');
    iconRegistry.addSvgIconLiteral('delete', icon);
    iconRegistry.addSvgIconLiteral('arrow_forward', icon);
    fixture = TestBed.createComponent(DsOneComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    component.info = {
      id: 'jds-1',
      name: 'DS-1',
      model: 'DS-1'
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
      component.effect as unknown as {
        tunings: {
          curveType: string;
          preFilterRange: [number, number];
          toneControlType: string;
          toneRange: [number, number];
          postFilter: number;
        };
      }
    ).tunings;

    expect(component.effect).toBeInstanceOf(Distortion);
    expect(component.effect.takeSnapshot()).toEqual({
      model: 'jds-1',
      params: {
        active: false,
        level: 0.5,
        distortion: 0.5,
        tone: 0.5
      }
    });
    expect(tunings).toEqual({
      curveType: 'sunshine',
      preFilterRange: [33, 5000],
      toneControlType: 'mixed',
      toneRange: [234, 1063],
      postFilter: 8000
    });
  });

  it('should render the pedal info', () => {
    expect(element.textContent).toContain('DS-1');
  });

  it('should emit remove when the remove button is clicked', () => {
    const removeHandler = jest.fn();
    component.remove.subscribe(removeHandler);
    const removeButton = element.querySelector<HTMLButtonElement>(
      'button[aria-label="Remove effect"]'
    );

    removeButton?.click();

    expect(removeHandler).toHaveBeenCalledTimes(1);
  });

  it('should detach and dispose the effect on destroy', () => {
    const effect = component.effect;
    const disposeSpy = jest.spyOn(effect, 'dispose');
    const completed = jest.fn();
    component.destroy$.subscribe({ complete: completed });

    fixture.destroy();

    expect(manager.removeEffect).toHaveBeenCalledWith(effect);
    expect(disposeSpy).toHaveBeenCalledTimes(1);
    expect(completed).toHaveBeenCalledTimes(1);
  });
});
