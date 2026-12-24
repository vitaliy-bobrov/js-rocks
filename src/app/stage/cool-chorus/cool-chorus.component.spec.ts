import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { Chorus } from '@audio/effects/chorus';
import { createAudioContextManagerMock } from '../../../testing/audio-context-manager.mock';
import { PedalUiModule } from '../pedal-ui.module';
import { CoolChorusComponent } from './cool-chorus.component';

describe('CoolChorusComponent', () => {
  let component: CoolChorusComponent;
  let fixture: ComponentFixture<CoolChorusComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      declarations: [CoolChorusComponent],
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
    fixture = TestBed.createComponent(CoolChorusComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    component.info = {
      id: 'jch-1',
      name: 'Cool Chorus',
      model: 'CH-1'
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
      eq: 0.5,
      rate: 4,
      depth: 60,
      feedback: 0.4,
      delay: 0.0045,
      active: false
    };

    expect(component.params).toEqual(expectedParams);
  });

  it('should create a chorus effect with the component settings', () => {
    const snapshot = component.effect.takeSnapshot();
    const type = (component.effect as unknown as { type?: string }).type;

    expect(component.effect).toBeInstanceOf(Chorus);
    expect(snapshot.model).toBe('jch-1');
    expect(snapshot.params).toMatchObject({
      active: false,
      level: 0.5,
      eq: 0.5,
      rate: 4,
      depth: 60,
      feedback: 0.4
    });
    expect(snapshot.params.delay).toBeCloseTo(0.000404, 6);
    expect(type).toBe('sine');
  });

  it('should render the pedal info', () => {
    expect(element.textContent).toContain('Cool Chorus');
    expect(element.textContent).toContain('CH-1');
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
