import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { Tremolo } from '@audio/effects/tremolo';
import { createAudioContextManagerMock } from '../../../testing/audio-context-manager.mock';
import { PedalUiModule } from '../pedal-ui.module';
import { TremoloComponent } from './tremolo.component';

describe('TremoloComponent', () => {
  let component: TremoloComponent;
  let fixture: ComponentFixture<TremoloComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      declarations: [TremoloComponent],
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
    fixture = TestBed.createComponent(TremoloComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    component.info = {
      id: 'jtr-2',
      name: 'Tremolo',
      model: 'TR-2'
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
    expect(component.effect).toBeInstanceOf(Tremolo);
    expect(component.effect.takeSnapshot()).toEqual({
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

  it('should render the pedal info', () => {
    expect(element.textContent).toContain('Tremolo');
    expect(element.textContent).toContain('TR-2');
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
