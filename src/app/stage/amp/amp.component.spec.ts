import { SimpleChange } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule, MatIconRegistry } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DomSanitizer } from '@angular/platform-browser';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { ConvolverService } from '@audio/convolver.service';
import type { CabinetInfo } from '@audio/effects/cabinet';
import { Cabinet } from '@audio/effects/cabinet';
import type { Observable } from 'rxjs';
import { of } from 'rxjs';
import type { AudioContext } from 'standardized-audio-context';
import { createAudioContextManagerMock } from '../../../testing/audio-context-manager.mock';
import { PedalUiModule } from '../pedal-ui.module';
import { AmpComponent } from './amp.component';

describe('AmpComponent', () => {
  let component: AmpComponent;
  let fixture: ComponentFixture<AmpComponent>;
  let element: HTMLElement;
  let manager: ReturnType<typeof createAudioContextManagerMock>;
  let loadIR: jest.Mock<Observable<AudioBuffer>, [AudioContext, string]>;

  beforeEach(async () => {
    manager = createAudioContextManagerMock();
    loadIR = jest
      .fn<Observable<AudioBuffer>, [AudioContext, string]>()
      .mockReturnValue(of({} as AudioBuffer));

    await TestBed.configureTestingModule({
      declarations: [AmpComponent],
      imports: [
        PedalUiModule,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatTooltipModule
      ],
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
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should create', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('should create a cabinet effect for the default cabinet', () => {
    fixture.detectChanges();

    expect(component.effect).toBeInstanceOf(Cabinet);
    expect(component.selectedModel).toBe(component.defaultCabinet);
    expect(loadIR).toHaveBeenCalledWith(
      manager.context,
      'cabinet/captain_1960.wav'
    );
    expect(manager.addEffect).toHaveBeenCalledWith(component.effect, true);
  });

  it('should apply the config when it is provided on init', () => {
    component.config = {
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

    fixture.detectChanges();

    expect(component.selectedModel).toBe(component.cabinets[2]);
    expect(component.selectedModel.model).toBe('Bassman');
    expect(component.effect.takeSnapshot().params).toMatchObject({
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
    component.config = {
      model: 'Unknown',
      params: { bass: 0, mid: 0, treble: 0, gain: 0, volume: 0.4 }
    } as unknown as CabinetInfo;

    fixture.detectChanges();

    expect(component.selectedModel).toBe(component.defaultCabinet);
    expect(component.effect.takeSnapshot().params).toMatchObject({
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
    const updateSpy = jest.spyOn(component.effect, 'updateConvolver');
    const ir$ = of({} as AudioBuffer);
    loadIR.mockReturnValue(ir$);
    const cabinet = component.cabinets[2];

    component.selectCabinet(cabinet);

    expect(component.selectedModel).toBe(cabinet);
    expect(loadIR).toHaveBeenLastCalledWith(manager.context, cabinet.path);
    expect(updateSpy).toHaveBeenCalledWith(
      ir$,
      cabinet.volume,
      cabinet.maxVolume,
      cabinet.model
    );
  });

  it('should ignore the initial config change', () => {
    fixture.detectChanges();
    const selectSpy = jest.spyOn(component, 'selectCabinet');
    const config = {
      model: 'AC30',
      params: {
        active: false,
        bass: 1,
        mid: 1,
        treble: 1,
        gain: 1,
        volume: 0.5
      }
    };
    component.config = config;

    component.ngOnChanges({
      config: new SimpleChange(undefined, config, true)
    });

    expect(selectSpy).not.toHaveBeenCalled();
    expect(component.selectedModel).toBe(component.defaultCabinet);
  });

  it('should ignore changes that do not include config', () => {
    fixture.detectChanges();
    const selectSpy = jest.spyOn(component, 'selectCabinet');

    component.ngOnChanges({});

    expect(selectSpy).not.toHaveBeenCalled();
  });

  it('should apply config updates after the first change', () => {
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
    component.config = config;

    component.ngOnChanges({
      config: new SimpleChange(undefined, config, false)
    });

    expect(selectSpy).toHaveBeenCalledWith(component.cabinets[3]);
    expect(component.selectedModel).toBe(component.cabinets[3]);
    expect(manager.master).toBe(0.6);
    expect(loadIR).toHaveBeenLastCalledWith(
      manager.context,
      'cabinet/fox_ac30.wav'
    );
  });

  it('should apply the configured gain when setting up the config', () => {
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
    component.config = config;

    component.ngOnChanges({
      config: new SimpleChange(undefined, config, false)
    });

    expect(selectSpy).toHaveBeenCalledWith(component.cabinets[2]);
    expect(component.effect.takeSnapshot().params).toMatchObject({
      active: true,
      bass: 2,
      mid: 3,
      treble: -2,
      gain: 4
    });
  });

  it('should remove and dispose the cabinet effect on destroy', () => {
    fixture.detectChanges();
    const effect = component.effect;
    const disposeSpy = jest.spyOn(effect, 'dispose');

    fixture.destroy();

    expect(manager.removeEffect).toHaveBeenCalledWith(effect);
    expect(disposeSpy).toHaveBeenCalledTimes(1);
  });

  it('should render the selected cabinet', () => {
    fixture.detectChanges();
    component.selectCabinet(component.cabinets[4]);
    fixture.detectChanges();

    expect(element.textContent).toContain('Franklin');
    expect(element.textContent).toContain('Stein');
  });
});
