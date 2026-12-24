import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { Tuner } from '@audio/effects/tuner/tuner';
import type { Note } from '@audio/effects/tuner/tuner.interface';
import { take } from 'rxjs/operators';
import { createAudioContextManagerMock } from '../../../testing/audio-context-manager.mock';
import { PedalUiModule } from '../pedal-ui.module';
import { SevenSegmentLcdModule } from '../seven-segment-lcd/seven-segment-lcd.component';
import { CentsPositionPipe } from './cents-position.pipe';
import { PitchClassNamePipe } from './pitch-class-name.pipe';
import { TunerComponent } from './tuner.component';

describe('TunerComponent', () => {
  let component: TunerComponent;
  let fixture: ComponentFixture<TunerComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      declarations: [TunerComponent, CentsPositionPipe, PitchClassNamePipe],
      imports: [PedalUiModule, SevenSegmentLcdModule],
      providers: [{ provide: AudioContextManager, useValue: manager }]
    }).compileComponents();
  });

  beforeEach(() => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const icon =
      TestBed.inject(DomSanitizer).bypassSecurityTrustHtml('<svg></svg>');
    iconRegistry.addSvgIconLiteral('delete', icon);
    iconRegistry.addSvgIconLiteral('arrow_forward', icon);
    fixture = TestBed.createComponent(TunerComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    component.info = {
      id: 'jtu-3',
      name: 'Tuner',
      model: 'TU-3'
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
    const expectedParams = { active: false };

    expect(component.params).toEqual(expectedParams);
  });

  it('should create a tuner effect with the component settings', () => {
    expect(component.effect).toBeInstanceOf(Tuner);
    expect(component.effect.takeSnapshot()).toEqual({
      model: 'jtu-3',
      params: {
        active: false
      }
    });
  });

  it('should start with an empty note', () => {
    let note: Note | null = null;

    component.effect.note$.pipe(take(1)).subscribe(value => {
      note = value;
    });

    expect(note).toEqual({
      symbol: '',
      frequency: null,
      octave: null,
      cents: null
    });
  });

  it('should render the pedal info', () => {
    expect(element.textContent).toContain('Tuner');
    expect(element.textContent).toContain('TU-3');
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
