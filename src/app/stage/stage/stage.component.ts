import { moveItemInArray } from '@angular/cdk/drag-drop';
import { AsyncPipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import type { ComponentRef, OnDestroy, OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  HostListener
} from '@angular/core';
import { MatBadge } from '@angular/material/badge';
import { MatFabButton, MatIconButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatFormField, MatLabel } from '@angular/material/input';
import {
  MatMenu,
  MatMenuContent,
  MatMenuItem,
  MatMenuTrigger
} from '@angular/material/menu';
import type { MatSelectChange } from '@angular/material/select';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatTooltip } from '@angular/material/tooltip';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { EffectInfo } from '@audio/effects/effect';
import type { AudioIO } from '@audio/interfaces/audio-io.interface';
import type { Preset, PresetInfo } from '@audio/preset-manager.service';
import { PresetManagerService } from '@audio/preset-manager.service';
import type { NgsgOrderChange } from 'ng-sortgrid';
import { NgsgModule } from 'ng-sortgrid';
import { takeUntil } from 'rxjs/operators';
import { AmpComponent } from '../amp/amp.component';
import {
  LoadablePedalComponent,
  PEDAL_LOADERS
} from '../lazy-pedal/lazy-pedal.component';
import { NavConfigurationsComponent } from '../nav-configurations/nav-configurations.component';
import { PageActionsComponent } from '../page-actions/page-actions.component';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';
import { pedalLoaders } from '../pedal-loaders';
import { PresetNameDialogComponent } from '../preset-name-dialog/preset-name-dialog.component';
import type { WapData } from '../wap-url-dialog/wap-url-dialog.component';
import { WapUrlDialogComponent } from '../wap-url-dialog/wap-url-dialog.component';
import { PickByPropPipe } from './pick-by-prop.pipe';

@Component({
  selector: 'jsr-stage',
  templateUrl: './stage.component.html',
  styleUrls: ['./stage.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageActionsComponent,
    MatFabButton,
    MatTooltip,
    MatIcon,
    MatMenu,
    MatMenuItem,
    NgFor,
    MatIconButton,
    MatMenuTrigger,
    MatBadge,
    NgIf,
    NavConfigurationsComponent,
    MatFormField,
    MatLabel,
    MatSelect,
    MatOption,
    AmpComponent,
    LoadablePedalComponent,
    NgsgModule,
    MatMenuContent,
    AsyncPipe,
    DecimalPipe,
    PickByPropPipe
  ],
  providers: [{ provide: PEDAL_LOADERS, useValue: pedalLoaders }]
})
export class StageComponent implements OnInit, OnDestroy {
  /**
   * Whether the audio stream source is currently active.
   */
  isLinePlugged = false;

  /**
   * Current stage amp and pedals configurations.
   */
  config: Preset;

  /**
   * Currently selected preset id, empty for default preset.
   */
  selectedPresetId: string;

  /**
   * Previously saved user presets.
   */
  presets: PresetInfo[] = [];

  activeInputDevice$ = this.manager.input$;
  activeOutputDevice$ = this.manager.output$;

  get inputDevices(): AudioIO[] {
    return this.manager.inputDevices;
  }

  get outputDevices(): AudioIO[] {
    return this.manager.outputDevices;
  }

  /**
   * Effect types used to group pedals.
   */
  readonly effectTypes = [
    'Tuner',
    'Compressor',
    'Overdrive',
    'Distortion',
    'Fuzz',
    'Chorus',
    'Phaser',
    'Tremolo',
    'Delay',
    'Reverb'
  ];

  /**
   * All available pedals meta data.
   */
  readonly availablePedals: PedalDescriptor[] = [
    {
      id: 'jtu-3',
      type: 'Tuner',
      brand: 'JOSS',
      name: 'Tuner',
      model: 'JTU-3'
    },
    {
      id: 'jcp-1',
      type: 'Compressor',
      brand: 'JOSS',
      name: 'Lemon Squeeze',
      model: 'JCP-1'
    },
    {
      id: 'jbd-2',
      type: 'Overdrive',
      brand: 'JOSS',
      name: 'Blues Driver',
      model: 'JBD-2'
    },
    {
      id: 'jod-3',
      type: 'Overdrive',
      brand: 'JOSS',
      name: 'OverDrive',
      model: 'JOD-3'
    },
    {
      id: 'jds-1',
      type: 'Distortion',
      brand: 'JOSS',
      name: 'Classic Distortion',
      model: 'JDS-1'
    },
    {
      id: 'jmt-2',
      type: 'Distortion',
      brand: 'JOSS',
      name: 'Metal Area',
      model: 'JMT-2'
    },
    {
      id: 'js-bmf',
      type: 'Fuzz',
      brand: 'Ernesto-Saxophonist',
      name: 'Massive Muff π'
    },
    {
      id: 'jch-1',
      type: 'Chorus',
      brand: 'JOSS',
      name: 'Cool Chorus',
      model: 'JCH-1'
    },
    {
      id: 'js-phase-pi-by-2',
      type: 'Phaser',
      brand: 'TSX',
      name: 'phase π/2'
    },
    {
      id: 'jtr-2',
      type: 'Tremolo',
      brand: 'JOSS',
      name: 'Tremolo',
      model: 'JTR-2'
    },
    {
      id: 'soft-yellow-tremolo',
      type: 'Tremolo',
      brand: 'Crazy Doctor',
      name: 'Soft Yellow Tremolo'
    },
    {
      id: 'jdm-2',
      type: 'Delay',
      brand: 'JOSS',
      name: 'Delay',
      model: 'JDM-2'
    },
    {
      id: 'jrv-6',
      type: 'Reverb',
      brand: 'JOSS',
      name: 'Reverb',
      model: 'JRV-6'
    }
  ];
  private presetKeyMap: Record<string, string> = { 0: '' };

  constructor(
    public dialog: MatDialog,
    private cdRef: ChangeDetectorRef,
    private manager: AudioContextManager,
    private presetsManager: PresetManagerService
  ) {}

  ngOnInit(): void {
    this.presets = this.presetsManager.getPresetsInfo();
    this.afterConfigChange();
    this.updatePresetsKeyMap();
  }

  ngOnDestroy(): void {
    this.presetsManager.setCurrentPreset(this.selectedPresetId);
  }

  /**
   * Updates input audio device.
   */
  handleInputDeviceChange(event: MatSelectChange): void {
    void this.manager.changeInputDevice(event.value as string | null);
  }

  /**
   * Updates output audio device.
   */
  handleOutputDeviceChange(event: MatSelectChange): void {
    void this.manager.changeOutputDevice(event.value as string);
  }

  @HostListener('window:keyup', ['$event'])
  handlePresetShortcut(event: KeyboardEvent): void {
    const id = this.presetKeyMap[event.key];

    if (
      typeof id === 'undefined' ||
      (event.target as HTMLElement).nodeName.toLowerCase() === 'input'
    ) {
      return;
    }

    this.activatePreset(id);
  }

  /**
   * Updates connect button and audio stream states.
   */
  toggleLineConnection(): void {
    this.isLinePlugged = !this.isLinePlugged;

    if (this.isLinePlugged) {
      void this.manager.plugLineIn();
    } else {
      void this.manager.unplugLineIn();
    }
  }

  /**
   * Reordering pedals on DnD interactions.
   */
  dropPedal(event: NgsgOrderChange<EffectInfo>, pedal: EffectInfo): void {
    const previousIndex = event.previousOrder.indexOf(pedal);
    const currentIndex = event.currentOrder.indexOf(pedal);
    moveItemInArray(this.config.pedals, previousIndex, currentIndex);
    this.manager.moveEffect(previousIndex, currentIndex);
  }

  /**
   * Opens a dialog to define a new preset name.
   */
  openPresetNameDialog(): void {
    const trigger = this.blurActiveElement();
    const dialogRef = this.dialog.open(PresetNameDialogComponent, {
      width: '320px',
      data: { name: '' }
    });

    dialogRef.afterClosed().subscribe((name: string | undefined) => {
      trigger?.focus();
      this.savePreset(name);
    });
  }

  requestSavePreset(): void {
    if (this.selectedPresetId) {
      this.savePreset();
    } else {
      this.openPresetNameDialog();
    }
  }

  /**
   * Saves preset to the storage.
   */
  savePreset(name?: string): void {
    if (!(name || this.selectedPresetId)) {
      return;
    }

    const preset = this.manager.takeSnapshot();

    if (this.selectedPresetId) {
      preset.id = this.selectedPresetId;
      this.presetsManager.updatePreset(preset);
    } else {
      const result = this.presetsManager.addPreset(preset, name);
      this.presets = result.presets;
      this.selectedPresetId = result.id;
      this.presetsManager.setCurrentPreset(result.id);
      this.updatePresetsKeyMap();
    }
  }

  deletePreset(): void {
    this.presets = this.presetsManager.removePreset(this.selectedPresetId);
    this.updatePresetsKeyMap();
    this.afterConfigChange();
  }

  blankPreset(): void {
    this.selectedPresetId = '';
    this.presetsManager.setCurrentPreset('');
    this.afterConfigChange();
  }

  activatePreset(id: string): void {
    this.selectedPresetId = id;
    this.presetsManager.setCurrentPreset(id);
    this.afterConfigChange();
  }

  addPedal(id: string): void {
    const pedalInfo: EffectInfo = {
      model: id,
      params: null
    };

    this.config.pedals.push(pedalInfo);
  }

  requestWAP(): void {
    const trigger = this.blurActiveElement();
    const dialogRef = this.dialog.open(WapUrlDialogComponent, {
      width: '320px',
      data: { url: '' }
    });

    dialogRef.afterClosed().subscribe((data: WapData) => {
      trigger?.focus();
      this.addWapPedal(data);
    });
  }

  private blurActiveElement(): HTMLElement | null {
    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement) {
      activeElement.blur();
      return activeElement;
    }
    return null;
  }

  private addWapPedal(data: WapData): void {
    if (!(data?.url && data?.symbol)) {
      return;
    }

    const pedalInfo: EffectInfo = {
      model: 'wap',
      params: null,
      url: data.url,
      symbol: data.symbol
    };

    this.config.pedals.push(pedalInfo);
    this.cdRef.markForCheck();
  }

  initPedal(
    componentRef: ComponentRef<PedalComponent<unknown>>,
    pedal: EffectInfo
  ): void {
    const component = componentRef.instance;

    component.remove
      .pipe(takeUntil(component.destroy$))
      .subscribe(() => this.removePedal(componentRef, pedal));

    // If pedal with id doesn't exist this means we're adding WAP.
    component.info = this.availablePedals.find(
      descriptor => descriptor.id === pedal.model
    ) ?? {
      // TODO: handle unique id.
      id: pedal.model,
      url: pedal.url,
      symbol: pedal.symbol
    };

    if (pedal.params) {
      component.params = pedal.params;
    }
  }

  private removePedal(
    componentRef: ComponentRef<PedalComponent<unknown>>,
    pedal: EffectInfo
  ): void {
    this.config.pedals = this.config.pedals.filter(config => config !== pedal);
    componentRef.destroy();
  }

  private afterConfigChange(): void {
    this.config = this.presetsManager.getCurrentPreset();
    this.config.cabinet = { ...this.config.cabinet };
    this.selectedPresetId = this.config.id;
  }

  private updatePresetsKeyMap(): void {
    this.presetKeyMap = { 0: '' };
    this.presets.forEach((preset, index) => {
      this.presetKeyMap[String(index + 1)] = preset.id;
    });
  }
}
