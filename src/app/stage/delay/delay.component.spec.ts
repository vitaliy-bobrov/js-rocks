import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { Delay } from '@audio/effects/delay';
import { createAudioContextManagerMock } from '../../../testing/audio-context-manager.mock';
import { PedalUiModule } from '../pedal-ui.module';
import { DelayComponent } from './delay.component';

describe('DelayComponent', () => {
  let component: DelayComponent;
  let fixture: ComponentFixture<DelayComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      declarations: [DelayComponent],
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
    fixture = TestBed.createComponent(DelayComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    component.info = {
      id: 'jdm-2',
      name: 'Delay',
      model: 'DM-2'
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
      time: 160,
      feedback: 45,
      active: false
    };

    expect(component.params).toEqual(expectedParams);
  });

  it('should create a delay effect with the component settings', () => {
    const preDelayLP = (
      component.effect as unknown as {
        preDelayLP: { frequency: { value: number } };
      }
    ).preDelayLP;

    expect(component.effect).toBeInstanceOf(Delay);
    expect(component.effect.takeSnapshot()).toEqual({
      model: 'jdm-2',
      params: {
        active: false,
        level: 0.5,
        time: 160,
        feedback: 45
      }
    });
    expect(preDelayLP.frequency.value).toBe(2200);
  });

  it('should render the pedal info', () => {
    expect(element.textContent).toContain('Delay');
    expect(element.textContent).toContain('DM-2');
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
