import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { Chorus } from '@audio/effects/chorus';
import {
  createAudioContextManagerMock,
  getAddedEffect
} from '../../../testing/audio-context-manager.mock';
import { StompboxHarness } from '../../../testing/harnesses/stompbox.harness';
import { CoolChorusComponent } from './cool-chorus.component';

describe('CoolChorusComponent', () => {
  let component: CoolChorusComponent;
  let fixture: ComponentFixture<CoolChorusComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;
  const getEffect = () => getAddedEffect<Chorus>(manager);

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      imports: [CoolChorusComponent],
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
    const snapshot = getEffect().takeSnapshot();
    const type = (getEffect() as unknown as { type?: string }).type;

    expect(getEffect()).toBeInstanceOf(Chorus);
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
