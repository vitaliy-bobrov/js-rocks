import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatIconRegistry } from '@angular/material/icon';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { ConvolverService } from '@audio/convolver.service';
import { Cabinet } from '@audio/effects/cabinet';
import type { AudioContext } from 'standardized-audio-context';
import {
  createAudioContextManagerMock,
  getAddedEffect
} from '../../../testing/audio-context-manager.mock';
import { AmpComponent } from './amp.component';

describe('AmpComponent', () => {
  let component: AmpComponent;
  let fixture: ComponentFixture<AmpComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;
  const getEffect = () => getAddedEffect<Cabinet>(manager);
  let loadIR: jest.Mock<Promise<AudioBuffer>, [AudioContext, string]>;

  beforeEach(async () => {
    manager = createAudioContextManagerMock();
    loadIR = jest
      .fn<Promise<AudioBuffer>, [AudioContext, string]>()
      .mockResolvedValue({} as AudioBuffer);

    await TestBed.configureTestingModule({
      imports: [AmpComponent],
      providers: [
        { provide: AudioContextManager, useValue: manager },
        { provide: ConvolverService, useValue: { loadIR } }
      ]
    }).compileComponents();
  });

  beforeEach(() => {
    const iconRegistry = TestBed.inject(MatIconRegistry);
    const sanitizer = TestBed.inject(DomSanitizer);
    const icon = sanitizer.bypassSecurityTrustHtml('<svg></svg>');
    iconRegistry.addSvgIconLiteral('more_vert', icon);
    iconRegistry.addSvgIconLiteral('radio_button_checked', icon);
    iconRegistry.addSvgIconLiteral('radio_button_unchecked', icon);
    fixture = TestBed.createComponent(AmpComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('config', {
      model: 'Captain 1960',
      params: {
        active: true,
        bass: 0,
        mid: 0,
        treble: 0,
        gain: 4,
        volume: 1
      }
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  function renderedClasses(): string {
    fixture.detectChanges();

    return element.querySelector<HTMLElement>('.inputs')?.className ?? '';
  }

  it('should create', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('should create a cabinet effect for the default cabinet', () => {
    fixture.detectChanges();
    const effect = getEffect();

    expect(effect).toBeInstanceOf(Cabinet);
    expect(loadIR).toHaveBeenCalledWith(
      manager.context,
      'cabinet/captain_1960.wav'
    );
    expect(manager.addEffect).toHaveBeenCalledWith(effect, true);
    expect(element.textContent).toContain('JCM800');
    expect(renderedClasses()).toContain('inputs');
    expect(renderedClasses()).toContain('theme-marshall');
  });

  it('should apply the config when it is provided on init', () => {
    fixture.componentRef.setInput('config', {
      model: 'Bassman',
      params: {
        active: true,
        bass: 2,
        mid: 3,
        treble: -2,
        gain: 4,
        volume: 0.7
      }
    });

    fixture.detectChanges();
    const effect = getEffect();

    expect(element.textContent).toContain('Bassman');
    expect(renderedClasses()).toContain('theme-bassman');
    expect(effect.takeSnapshot().params).toMatchObject({
      active: true,
      bass: 2,
      mid: 3,
      treble: -2
    });
    expect(manager.master).toBe(0.7);
    expect(loadIR).toHaveBeenLastCalledWith(
      manager.context,
      'cabinet/friender_bassman.wav'
    );
  });

  it('should fall back to the default cabinet and volume for unknown config values', () => {
    fixture.componentRef.setInput('config', {
      model: 'Unknown',
      params: { bass: 0, mid: 0, treble: 0, gain: 0, volume: 0.4 }
    });

    fixture.detectChanges();
    const effect = getEffect();

    expect(element.textContent).toContain('JCM800');
    expect(renderedClasses()).toContain('inputs');
    expect(renderedClasses()).toContain('theme-marshall');
    expect(effect.takeSnapshot().params).toMatchObject({
      active: false,
      bass: 0,
      mid: 0,
      treble: 0,
      gain: 3
    });
    expect(manager.master).toBe(0.4);
  });

  it('should update the manager master volume', () => {
    fixture.detectChanges();

    component.updateMasterVolume(0.25);

    expect(manager.master).toBe(0.25);
  });

  it('should switch the cabinet and update the convolver', () => {
    fixture.detectChanges();
    const effect = getEffect();
    const updateSpy = jest.spyOn(effect, 'updateConvolver');
    const ir = Promise.resolve({} as AudioBuffer);
    loadIR.mockReturnValue(ir);
    const cabinet = {
      brand: 'FOX',
      model: 'AC30',
      path: 'cabinet/fox_ac30.wav',
      volume: 9,
      maxVolume: 17
    };

    component.selectCabinet(cabinet);

    expect(loadIR).toHaveBeenLastCalledWith(manager.context, cabinet.path);
    expect(updateSpy).toHaveBeenCalledWith(
      ir,
      cabinet.volume,
      cabinet.maxVolume,
      cabinet.model
    );

    fixture.detectChanges();

    expect(element.textContent).toContain('AC30');
  });

  it('should apply config updates after the first change', async () => {
    fixture.detectChanges();
    const selectSpy = jest.spyOn(component, 'selectCabinet');
    const config = {
      model: 'AC30',
      params: {
        active: false,
        bass: 1,
        mid: 2,
        treble: 3,
        gain: 2,
        volume: 0.6
      }
    };

    fixture.componentRef.setInput('config', config);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(selectSpy).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'AC30' })
    );
    expect(manager.master).toBe(0.6);
    expect(loadIR).toHaveBeenLastCalledWith(
      manager.context,
      'cabinet/fox_ac30.wav'
    );

    fixture.detectChanges();

    expect(element.textContent).toContain('AC30');
  });

  it('should apply the configured gain when setting up the config', async () => {
    fixture.detectChanges();
    const selectSpy = jest
      .spyOn(component, 'selectCabinet')
      .mockImplementation(() => undefined);
    const config = {
      model: 'Bassman',
      params: {
        active: true,
        bass: 2,
        mid: 3,
        treble: -2,
        gain: 4,
        volume: 0.7
      }
    };

    fixture.componentRef.setInput('config', config);
    fixture.detectChanges();
    await fixture.whenStable();
    const effect = getEffect();

    expect(selectSpy).toHaveBeenCalledWith(
      expect.objectContaining({ model: 'Bassman' })
    );
    expect(effect.takeSnapshot().params).toMatchObject({
      active: true,
      bass: 2,
      mid: 3,
      treble: -2,
      gain: 4
    });
  });

  it('should remove and dispose the cabinet effect on destroy', () => {
    fixture.detectChanges();
    const effect = getEffect();
    const disposeSpy = jest.spyOn(effect, 'dispose');

    fixture.destroy();

    expect(manager.removeEffect).toHaveBeenCalledWith(effect);
    expect(disposeSpy).toHaveBeenCalledTimes(1);
  });

  it('should render the selected cabinet', () => {
    fixture.detectChanges();

    component.selectCabinet({
      brand: 'Franklin',
      model: 'Stein',
      path: 'cabinet/franklinstein.wav',
      volume: 15,
      maxVolume: 29
    });

    fixture.detectChanges();

    expect(element.textContent).toContain('Franklin');
    expect(element.textContent).toContain('Stein');
  });
});
