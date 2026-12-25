import type { OnDestroy, OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked
} from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltip } from '@angular/material/tooltip';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import { ConvolverService } from '@audio/convolver.service';
import { Cabinet, CabinetInfo } from '@audio/effects/cabinet';
import { KnobComponent } from '../knob/knob.component';
import { LedComponent } from '../led/led.component';

interface CabinetModel {
  brand: string;
  model: string;
  path: string;
  volume: number;
  maxVolume: number;
  theme?: string;
  logo?: string;
  logoViewBox?: string;
}

@Component({
  selector: 'jsr-amp',
  templateUrl: './amp.component.html',
  styleUrls: ['./amp.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatIconButton,
    MatTooltip,
    MatMenuTrigger,
    MatIcon,
    MatMenu,
    MatMenuItem,
    KnobComponent,
    LedComponent
  ]
})
export class AmpComponent implements OnInit, OnDestroy {
  private manager = inject(AudioContextManager);
  private convolverService = inject(ConvolverService);

  protected effect: Cabinet;
  protected readonly masterVolume = this.manager.masterVolume;

  protected readonly cabinets: CabinetModel[] = [
    {
      brand: 'Captain',
      model: 'JCM800', // Marshall JCM800
      path: 'cabinet/captain_1960.wav',
      volume: 3,
      maxVolume: 5,
      theme: 'marshall',
      logo: '/assets/svg/brands/captain.svg#logo',
      logoViewBox: '0 0 220 85'
    },
    {
      brand: 'Friender',
      model: 'Winner', // Fender Champion
      path: 'cabinet/friender_winner.wav',
      volume: 5,
      maxVolume: 9,
      theme: 'champion',
      logo: '/assets/svg/brands/friender.svg#logo',
      logoViewBox: '0 0 377 91'
    },
    {
      brand: 'Friender',
      model: 'Bassman', // Fender Bassman
      path: 'cabinet/friender_bassman.wav',
      volume: 16,
      maxVolume: 31,
      theme: 'bassman',
      logo: '/assets/svg/brands/friender.svg#logo',
      logoViewBox: '0 0 377 91'
    },
    {
      brand: 'FOX',
      model: 'AC30', // Vox AC30
      path: 'cabinet/fox_ac30.wav',
      volume: 9,
      maxVolume: 17
    },
    {
      brand: 'Franklin',
      model: 'Stein', // Framus
      path: 'cabinet/franklinstein.wav',
      volume: 15,
      maxVolume: 29
    },
    {
      brand: 'Mega',
      model: 'Woody', // Mesa Boogie
      path: 'cabinet/mega_storm.wav',
      volume: 6,
      maxVolume: 11
    },
    {
      brand: 'Yellow',
      model: 'Submarine', // Orange
      path: 'cabinet/yellow.wav',
      volume: 24,
      maxVolume: 47
    },
    {
      brand: 'Eagle',
      model: 'Pro', // ENGL Pro
      path: 'cabinet/eagle_pro.wav',
      volume: 6,
      maxVolume: 11
    },
    {
      brand: 'Sandman',
      model: '2204',
      path: 'cabinet/sandman_2204.wav',
      volume: 7,
      maxVolume: 13
    }
  ];
  defaultCabinet = this.cabinets[0];
  protected readonly selectedModel = signal(this.defaultCabinet);
  protected readonly classes = computed(() => {
    const theme = `theme-${this.selectedModel().theme}`;

    return {
      inputs: `inputs ${theme}`,
      plate: `plate ${theme}`,
      master: `master ${theme}`,
      gain: `gain ${theme}`,
      bass: `bass ${theme}`,
      mid: `mid ${theme}`,
      treble: `treble ${theme}`
    };
  });

  protected readonly config = input.required<CabinetInfo>();
  private appliedConfig: CabinetInfo | undefined;

  constructor() {
    effect(() => {
      const config = this.config();

      if (!this.effect || config === this.appliedConfig) {
        return;
      }

      untracked(() => {
        this.appliedConfig = config;
        this.setupConfig(config);
      });
    });
  }

  ngOnInit() {
    const selectedModel = this.selectedModel();
    const buffer = this.convolverService.loadIR(
      this.manager.context,
      selectedModel.path
    );
    this.effect = new Cabinet(
      this.manager.context,
      selectedModel.model,
      buffer,
      selectedModel.volume,
      selectedModel.maxVolume
    );
    this.manager.addEffect(this.effect, true);

    const config = this.config();
    this.appliedConfig = config;
    this.setupConfig(config);
  }

  ngOnDestroy() {
    this.manager.removeEffect(this.effect);
    this.effect.dispose();
  }

  updateMasterVolume(value: number) {
    this.manager.master = value;
  }

  selectCabinet(cabinet: CabinetModel) {
    this.selectedModel.set(cabinet);
    const convolver = this.convolverService.loadIR(
      this.manager.context,
      cabinet.path
    );
    this.effect.updateConvolver(
      convolver,
      cabinet.volume,
      cabinet.maxVolume,
      cabinet.model
    );
  }

  private setupConfig(config: CabinetInfo) {
    const selectedModel =
      this.cabinets.find(cabinet => cabinet.model === config.model) ||
      this.defaultCabinet;
    this.selectedModel.set(selectedModel);

    this.effect.bass = config.params.bass;
    this.effect.mid = config.params.mid;
    this.effect.treble = config.params.treble;
    this.effect.gain = config.params.gain || selectedModel.volume;

    this.updateMasterVolume(config.params.volume);

    if (typeof config.params.active !== 'undefined') {
      this.effect.active = config.params.active;
    }

    this.selectCabinet(selectedModel);
  }
}
