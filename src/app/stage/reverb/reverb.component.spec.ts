import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { ConvolverService } from '@audio/convolver.service';
import { Reverb } from '@audio/effects/reverb';
import type { Observable } from 'rxjs';
import { of } from 'rxjs';
import type { AudioContext } from 'standardized-audio-context';
import { createAudioContextManagerMock } from '../../../testing/audio-context-manager.mock';
import { PedalUiModule } from '../pedal-ui.module';
import { SlideSwitchModule } from '../slide-switch/slide-switch.component';
import { ReverbComponent } from './reverb.component';

describe('ReverbComponent', () => {
  let component: ReverbComponent;
  let fixture: ComponentFixture<ReverbComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;
  let loadIR: jest.Mock<Observable<AudioBuffer>, [AudioContext, string]>;

  beforeEach(async () => {
    manager = createAudioContextManagerMock();
    loadIR = jest
      .fn<Observable<AudioBuffer>, [AudioContext, string]>()
      .mockReturnValue(of({} as AudioBuffer));

    await TestBed.configureTestingModule({
      declarations: [ReverbComponent],
      imports: [PedalUiModule, SlideSwitchModule],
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
    element = fixture.nativeElement as HTMLElement;
    component.info = {
      id: 'jrv-6',
      name: 'Reverb',
      model: 'RV-6'
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should create with the pedal host class', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(element.classList).toContain('pedal');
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

    expect(component.effect).toBeInstanceOf(Reverb);
    expect(component.selectedType).toBe(component.types[2]);
    expect(component.selectedType.label).toBe('Hall');
    expect(loadIR).toHaveBeenCalledWith(manager.context, 'reverb/hall.wav');
    expect(component.effect.takeSnapshot()).toEqual({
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
    const updateSpy = jest.spyOn(component.effect, 'updateConvolver');
    const ir$ = of({} as AudioBuffer);
    loadIR.mockReturnValue(ir$);

    component.switchType('reverb/plate.wav');

    expect(component.selectedType).toBe(component.types[1]);
    expect(component.selectedType.label).toBe('Plate');
    expect(loadIR).toHaveBeenLastCalledWith(
      manager.context,
      'reverb/plate.wav'
    );
    expect(updateSpy).toHaveBeenCalledWith(ir$, 5, 'Plate');
  });

  it('should fall back to the hall reverb for an unknown type value', () => {
    fixture.detectChanges();

    component.switchType('reverb/unknown.wav');

    expect(component.selectedType).toBe(component.types[2]);
    expect(component.selectedType.label).toBe('Hall');
    expect(loadIR).toHaveBeenLastCalledWith(
      manager.context,
      'reverb/unknown.wav'
    );
  });

  it('should fall back to the hall reverb for an unknown type label', () => {
    component.params.type = 'Unknown';
    fixture.detectChanges();

    expect(component.selectedType).toBe(component.types[2]);
    expect(loadIR).toHaveBeenCalledWith(manager.context, 'reverb/hall.wav');
  });

  it('should render the pedal info', () => {
    fixture.detectChanges();

    expect(element.textContent).toContain('Reverb');
    expect(element.textContent).toContain('RV-6');
  });

  it('should emit remove when the remove button is clicked', () => {
    fixture.detectChanges();
    const removeHandler = jest.fn();
    component.remove.subscribe(removeHandler);
    const removeButton = element.querySelector<HTMLButtonElement>(
      'button[aria-label="Remove effect"]'
    );

    removeButton?.click();

    expect(removeHandler).toHaveBeenCalledTimes(1);
  });

  it('should detach and dispose the effect on destroy', () => {
    fixture.detectChanges();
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
