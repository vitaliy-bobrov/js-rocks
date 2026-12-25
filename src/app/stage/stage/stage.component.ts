import { moveItemInArray } from '@angular/cdk/drag-drop';
import { DecimalPipe } from '@angular/common';
import type { ComponentRef, OnDestroy, OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal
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
import type { Preset, PresetInfo } from '@audio/preset-manager.service';
import { PresetManagerService } from '@audio/preset-manager.service';
import type { NgsgOrderChange } from 'ng-sortgrid';
import { NgsgModule } from 'ng-sortgrid';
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
  host: { '(window:keyup)': 'handlePresetShortcut($event)' },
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
    MatIconButton,
    MatMenuTrigger,
    MatBadge,
    NavConfigurationsComponent,
    MatFormField,
    MatLabel,
    MatSelect,
    MatOption,
    AmpComponent,
    LoadablePedalComponent,
    NgsgModule,
    MatMenuContent,
    DecimalPipe,
    PickByPropPipe
  ],
  providers: [{ provide: PEDAL_LOADERS, useValue: pedalLoaders }]
})
export class StageComponent implements OnInit, OnDestroy {
  dialog = inject(MatDialog);
  private manager = inject(AudioContextManager);
  private presetsManager = inject(PresetManagerService);

  /**
   * Whether the audio stream source is currently active.
   */
  protected readonly isLinePlugged = signal(false);

  /**
   * Current stage amp and pedals configurations.
   */
  protected readonly config = signal<Preset>(undefined);

  /**
   * Currently selected preset id, empty for default preset.
   */
  protected readonly selectedPresetId = signal('');

  /**
   * Previously saved user presets.
   */
  protected readonly presets = signal<PresetInfo[]>([]);

  protected readonly activeInputDevice = this.manager.activeInput;
  protected readonly activeOutputDevice = this.manager.activeOutput;
  protected readonly inputDevices = this.manager.inputDevices;
  protected readonly outputDevices = this.manager.outputDevices;

  /**
   * Effect types used to group pedals.
   */
  protected readonly effectTypes = [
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
  protected readonly availablePedals: PedalDescriptor[] = [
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

  ngOnInit(): void {
    this.presets.set(this.presetsManager.getPresetsInfo());
    this.afterConfigChange();
    this.updatePresetsKeyMap();
  }

  ngOnDestroy(): void {
    this.presetsManager.setCurrentPreset(this.selectedPresetId());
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
    this.isLinePlugged.update(isLinePlugged => !isLinePlugged);

    if (this.isLinePlugged()) {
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
    const pedals = [...this.config().pedals];
    moveItemInArray(pedals, previousIndex, currentIndex);
    this.config.update(config => ({ ...config, pedals }));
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
    if (this.selectedPresetId()) {
      this.savePreset();
    } else {
      this.openPresetNameDialog();
    }
  }

  /**
   * Saves preset to the storage.
   */
  savePreset(name?: string): void {
    if (!(name || this.selectedPresetId())) {
      return;
    }

    const preset = this.manager.takeSnapshot();

    if (this.selectedPresetId()) {
      preset.id = this.selectedPresetId();
      this.presetsManager.updatePreset(preset);
    } else {
      const result = this.presetsManager.addPreset(preset, name);
      this.presets.set(result.presets);
      this.selectedPresetId.set(result.id);
      this.presetsManager.setCurrentPreset(result.id);
      this.updatePresetsKeyMap();
    }
  }

  deletePreset(): void {
    this.presets.set(this.presetsManager.removePreset(this.selectedPresetId()));
    this.updatePresetsKeyMap();
    this.afterConfigChange();
  }

  blankPreset(): void {
    this.selectedPresetId.set('');
    this.presetsManager.setCurrentPreset('');
    this.afterConfigChange();
  }

  activatePreset(id: string): void {
    this.selectedPresetId.set(id);
    this.presetsManager.setCurrentPreset(id);
    this.afterConfigChange();
  }

  addPedal(id: string): EffectInfo {
    const pedalInfo: EffectInfo = {
      model: id,
      params: null
    };

    this.config.update(config => ({
      ...config,
      pedals: [...config.pedals, pedalInfo]
    }));

    return pedalInfo;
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

    this.config.update(config => ({
      ...config,
      pedals: [...config.pedals, pedalInfo]
    }));
  }

  initPedal(
    componentRef: ComponentRef<PedalComponent<unknown>>,
    pedal: EffectInfo
  ): void {
    const component = componentRef.instance;

    const removalSubscription = component.remove.subscribe(() =>
      this.removePedal(componentRef, pedal)
    );
    componentRef.onDestroy(() => removalSubscription.unsubscribe());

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
    this.config.update(config => ({
      ...config,
      pedals: config.pedals.filter(current => current !== pedal)
    }));
    componentRef.destroy();
  }

  private afterConfigChange(): void {
    const config = this.presetsManager.getCurrentPreset();
    this.config.set({ ...config, cabinet: { ...config.cabinet } });
    this.selectedPresetId.set(config.id);
  }

  private updatePresetsKeyMap(): void {
    this.presetKeyMap = { 0: '' };
    this.presets().forEach((preset, index) => {
      this.presetKeyMap[String(index + 1)] = preset.id;
    });
  }
}
