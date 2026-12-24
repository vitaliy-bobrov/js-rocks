import type { ComponentRef } from '@angular/core';
import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  NgModule,
  Output
} from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import type { PedalComponent } from '../pedal.interface';
import type {
  LoadablePedalLoader,
  LoadablePedalModule
} from './lazy-pedal.component';
import { LoadablePedalComponent, PEDAL_LOADERS } from './lazy-pedal.component';

@Component({
  selector: 'jsr-test-pedal',
  template: '<p>Test pedal</p>',
  changeDetection: ChangeDetectionStrategy.OnPush
})
class TestPedalComponent implements PedalComponent<unknown> {
  destroy$ = new Subject<void>();
  params: unknown = { active: false };
  info = { id: 'test' };

  @Output()
  remove = new EventEmitter<void>();
}

@NgModule({
  declarations: [TestPedalComponent],
  bootstrap: [TestPedalComponent]
})
class TestPedalModule {}

interface DeferredLoader {
  promise: Promise<LoadablePedalModule>;
  reject: (reason?: unknown) => void;
  resolve: (value: LoadablePedalModule) => void;
}

function createDeferredLoader(): DeferredLoader {
  let resolve: (value: LoadablePedalModule) => void = () => undefined;
  let reject: (reason?: unknown) => void = () => undefined;
  const promise = new Promise<LoadablePedalModule>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, reject, resolve };
}

function createModuleResult(): LoadablePedalModule {
  return { component: TestPedalComponent, module: TestPedalModule };
}

async function configureTestBed(
  loaders: Record<string, LoadablePedalLoader>
): Promise<void> {
  await TestBed.configureTestingModule({
    declarations: [LoadablePedalComponent],
    providers: [{ provide: PEDAL_LOADERS, useValue: loaders }]
  }).compileComponents();
}

function createFixture(
  model: string,
  show = true
): ComponentFixture<LoadablePedalComponent> {
  const fixture = TestBed.createComponent(LoadablePedalComponent);
  fixture.componentRef.setInput('model', model);
  fixture.componentRef.setInput('show', show);

  return fixture;
}

describe('LoadablePedalComponent', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('does not load until it is shown', async () => {
    const loader = jest.fn<Promise<LoadablePedalModule>, []>(() =>
      Promise.resolve(createModuleResult())
    );
    await configureTestBed({ test: loader });
    const fixture = createFixture('test', false);

    fixture.detectChanges();

    expect(loader).not.toHaveBeenCalled();

    fixture.componentRef.setInput('show', true);
    fixture.detectChanges();

    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('loads the pedal module and emits its component reference', async () => {
    const loader = jest.fn<Promise<LoadablePedalModule>, []>(() =>
      Promise.resolve(createModuleResult())
    );
    await configureTestBed({ test: loader });
    const fixture = createFixture('test');
    const emitted: ComponentRef<PedalComponent<unknown>>[] = [];
    fixture.componentInstance.init.subscribe(componentRef => {
      emitted.push(componentRef);
    });

    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();

    expect(emitted).toHaveLength(1);
    expect(emitted[0].instance).toBeInstanceOf(TestPedalComponent);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Test pedal'
    );
  });

  it('ignores an unknown pedal model', async () => {
    await configureTestBed({});
    const fixture = createFixture('unknown');
    const init = jest.fn();
    fixture.componentInstance.init.subscribe(init);

    fixture.detectChanges();
    await Promise.resolve();

    expect(init).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toBe('');
  });

  it('leaves the view empty when loading fails', async () => {
    const loader = jest.fn<Promise<LoadablePedalModule>, []>(() =>
      Promise.reject(new Error('load failed'))
    );
    await configureTestBed({ test: loader });
    const fixture = createFixture('test');
    const init = jest.fn();
    fixture.componentInstance.init.subscribe(init);

    fixture.detectChanges();
    await Promise.resolve();

    expect(init).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toBe('');
  });

  it('destroys the previous pedal and loads the new model', async () => {
    const first = createDeferredLoader();
    const second = createDeferredLoader();
    const loaders = {
      first: jest.fn<Promise<LoadablePedalModule>, []>(() => first.promise),
      second: jest.fn<Promise<LoadablePedalModule>, []>(() => second.promise)
    };
    await configureTestBed(loaders);
    const fixture = createFixture('first');
    const emitted: ComponentRef<PedalComponent<unknown>>[] = [];
    fixture.componentInstance.init.subscribe(componentRef => {
      emitted.push(componentRef);
    });

    fixture.detectChanges();
    first.resolve(createModuleResult());
    await Promise.resolve();
    fixture.detectChanges();
    const firstDestroy = jest.spyOn(emitted[0], 'destroy');

    fixture.componentRef.setInput('model', 'second');
    fixture.detectChanges();
    second.resolve(createModuleResult());
    await Promise.resolve();
    fixture.detectChanges();

    expect(firstDestroy).toHaveBeenCalledTimes(1);
    expect(loaders.second).toHaveBeenCalledTimes(1);
    expect(emitted).toHaveLength(2);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Test pedal'
    );
  });

  it('ignores a stale load that resolves after a newer model load', async () => {
    const first = createDeferredLoader();
    const second = createDeferredLoader();
    const loaders = {
      first: jest.fn<Promise<LoadablePedalModule>, []>(() => first.promise),
      second: jest.fn<Promise<LoadablePedalModule>, []>(() => second.promise)
    };
    await configureTestBed(loaders);
    const fixture = createFixture('first');
    const emitted: ComponentRef<PedalComponent<unknown>>[] = [];
    fixture.componentInstance.init.subscribe(componentRef => {
      emitted.push(componentRef);
    });

    fixture.detectChanges();
    fixture.componentRef.setInput('model', 'second');
    fixture.detectChanges();
    second.resolve(createModuleResult());
    await Promise.resolve();
    first.resolve(createModuleResult());
    await Promise.resolve();
    fixture.detectChanges();

    expect(emitted).toHaveLength(1);
    expect(loaders.second).toHaveBeenCalledTimes(1);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Test pedal'
    );
  });

  it('destroys the loaded pedal and module on destroy', async () => {
    const loader = jest.fn<Promise<LoadablePedalModule>, []>(() =>
      Promise.resolve(createModuleResult())
    );
    await configureTestBed({ test: loader });
    const fixture = createFixture('test');
    const emitted: ComponentRef<PedalComponent<unknown>>[] = [];
    fixture.componentInstance.init.subscribe(componentRef => {
      emitted.push(componentRef);
    });

    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    const internal = fixture.componentInstance as unknown as {
      componentRef: ComponentRef<PedalComponent<unknown>> | null;
      moduleRef: { destroy: () => void } | null;
    };
    const componentDestroy = jest.spyOn(emitted[0], 'destroy');
    const moduleDestroy = jest.spyOn(internal.moduleRef, 'destroy');

    fixture.destroy();

    expect(componentDestroy).toHaveBeenCalledTimes(1);
    expect(moduleDestroy).toHaveBeenCalledTimes(1);
    expect(internal.componentRef).toBeNull();
    expect(internal.moduleRef).toBeNull();
  });

  it('ignores a pending load that resolves after destroy', async () => {
    const deferred = createDeferredLoader();
    const loader = jest.fn<Promise<LoadablePedalModule>, []>(
      () => deferred.promise
    );
    await configureTestBed({ test: loader });
    const fixture = createFixture('test');
    const init = jest.fn();
    fixture.componentInstance.init.subscribe(init);

    fixture.detectChanges();
    fixture.destroy();
    deferred.resolve(createModuleResult());
    await Promise.resolve();

    expect(init).not.toHaveBeenCalled();
  });

  it('ignores a pending rejection that arrives after destroy', async () => {
    const deferred = createDeferredLoader();
    const loader = jest.fn<Promise<LoadablePedalModule>, []>(
      () => deferred.promise
    );
    await configureTestBed({ test: loader });
    const fixture = createFixture('test');

    fixture.detectChanges();
    fixture.destroy();
    deferred.reject(new Error('late failure'));
    await Promise.resolve();

    expect(fixture.componentInstance).toBeDefined();
  });
});
