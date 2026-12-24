import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { Phaser } from '@audio/effects/phaser';
import { createAudioContextManagerMock } from '../../../testing/audio-context-manager.mock';
import { PedalUiModule } from '../pedal-ui.module';
import { PhasePiByTwoComponent } from './phase-pi-by-two.component';

describe('PhasePiByTwoComponent', () => {
  let component: PhasePiByTwoComponent;
  let fixture: ComponentFixture<PhasePiByTwoComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      declarations: [PhasePiByTwoComponent],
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
    fixture = TestBed.createComponent(PhasePiByTwoComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    component.info = {
      id: 'js-phase-pi-by-2',
      brand: 'MXR',
      name: 'Phase 90',
      model: 'Phase 90'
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
      depth: 1,
      rate: 1.9,
      active: false
    };

    expect(component.params).toEqual(expectedParams);
  });

  it('should create a phaser effect with the component settings', () => {
    const filters = (component.effect as unknown as { filters: unknown[] })
      .filters;

    expect(component.effect).toBeInstanceOf(Phaser);
    expect(component.effect.takeSnapshot()).toEqual({
      model: 'js-phase-pi-by-2',
      params: {
        active: false,
        level: 0.5,
        rate: 1.9,
        depth: 1
      }
    });
    expect(filters).toHaveLength(4);
  });

  it('should render the pedal info', () => {
    expect(element.textContent).toContain('MXR');
    expect(element.textContent).toContain('Phase 90');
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
