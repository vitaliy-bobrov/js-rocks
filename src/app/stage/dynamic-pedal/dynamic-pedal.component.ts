import type { OnDestroy, OnInit } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostBinding,
  inject,
  output
} from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { Effect } from '@audio/effects/effect';
import type { Active } from '@audio/interfaces/active.interface';
import type { PedalComponent, PedalDescriptor } from '../pedal.interface';

@Component({
  selector: 'jsr-dynamic-pedal',
  template: '',
  styleUrls: ['./dynamic-pedal.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DynamicPedalComponent
  implements OnInit, OnDestroy, PedalComponent<unknown>
{
  private manager = inject(AudioContextManager);
  private element = inject<ElementRef<HTMLElement>>(ElementRef);

  @HostBinding('class.pedal')
  pedalClassName = true;

  readonly remove = output();

  effect: Effect<Active>;

  params: unknown = {
    active: false
  };

  info: PedalDescriptor;

  ngOnInit() {
    // load WAP, load UI, add to manager, fullfil descriptor, assign params.

    void this.manager
      .addWapEffect(this.info.url, this.info.symbol)
      .then(data => {
        this.effect = data.node;
        this.element.nativeElement.appendChild(data.pluginUI);
      });
  }

  ngOnDestroy() {
    this.manager.removeEffect(this.effect);
  }
}
