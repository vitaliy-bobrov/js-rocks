import type { OnDestroy, OnInit } from '@angular/core';
import { Directive, EventEmitter, HostBinding, Output } from '@angular/core';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { Effect } from '@audio/effects/effect';
import type { Active } from '@audio/interfaces/active.interface';
import { Subject } from 'rxjs';
import type { PedalComponent, PedalDescriptor } from './pedal.interface';

@Directive()
export abstract class PedalBaseComponent<
  TParams extends Active,
  TEffect extends Effect<TParams>
> implements PedalComponent<TParams>, OnInit, OnDestroy
{
  @HostBinding('class.pedal')
  pedalClassName = true;

  @Output()
  remove = new EventEmitter<void>();

  destroy$ = new Subject<void>();

  effect: TEffect;
  params: TParams;
  info: PedalDescriptor;

  protected constructor(protected manager: AudioContextManager) {}

  ngOnInit(): void {
    this.effect = this.createEffect();
    this.manager.addEffect(this.effect);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.manager.removeEffect(this.effect);
    this.effect.dispose();
  }

  protected abstract createEffect(): TEffect;
}
