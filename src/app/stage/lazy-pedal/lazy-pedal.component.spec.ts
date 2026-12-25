import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentRef, Type } from '@angular/core';
import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { LazyPedalHarness } from '../../../testing/harnesses/lazy-pedal.harness';
import type { PedalComponent } from '../pedal.interface';
import type { LoadablePedalLoader } from './lazy-pedal.component';
import { LoadablePedalComponent, PEDAL_LOADERS } from './lazy-pedal.component';

@Component({
  selector: 'jsr-test-pedal',
  template: '<p>Test pedal</p>',
  changeDetection: ChangeDetectionStrategy.OnPush
})
class TestPedalComponent implements PedalComponent<unknown> {
  params: unknown = { active: false };
  info = { id: 'test' };

  readonly remove = output();
}

type PedalComponentType = Type<PedalComponent<unknown>>;

interface DeferredLoader {
  promise: Promise<PedalComponentType>;
  reject: (reason?: unknown) => void;
  resolve: (value: PedalComponentType) => void;
}

function createDeferredLoader(): DeferredLoader {
  let resolve: (value: PedalComponentType) => void = () => undefined;
  let reject: (reason?: unknown) => void = () => undefined;
  const promise = new Promise<PedalComponentType>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, reject, resolve };
}

async function configureTestBed(
  loaders: Record<string, LoadablePedalLoader>
): Promise<void> {
  await TestBed.configureTestingModule({
    imports: [LoadablePedalComponent],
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
    const loader = jest.fn<Promise<PedalComponentType>, []>(() =>
      Promise.resolve(TestPedalComponent)
    );
    await configureTestBed({ test: loader });
    const fixture = createFixture('test', false);

    fixture.detectChanges();

    expect(loader).not.toHaveBeenCalled();

    fixture.componentRef.setInput('show', true);
    fixture.detectChanges();

    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('loads the pedal component and emits its component reference', async () => {
    const loader = jest.fn<Promise<PedalComponentType>, []>(() =>
      Promise.resolve(TestPedalComponent)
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
    const harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      LazyPedalHarness
    );
    expect(await harness.getText()).toContain('Test pedal');
  });

  it('ignores an unknown pedal model', async () => {
    await configureTestBed({});
    const fixture = createFixture('unknown');
    const init = jest.fn();
    fixture.componentInstance.init.subscribe(init);

    fixture.detectChanges();
    await Promise.resolve();

    expect(init).not.toHaveBeenCalled();
    const harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      LazyPedalHarness
    );
    expect(await harness.getText()).toBe('');
  });

  it('leaves the view empty when loading fails', async () => {
    const loader = jest.fn<Promise<PedalComponentType>, []>(() =>
      Promise.reject(new Error('load failed'))
    );
    await configureTestBed({ test: loader });
    const fixture = createFixture('test');
    const init = jest.fn();
    fixture.componentInstance.init.subscribe(init);

    fixture.detectChanges();
    await Promise.resolve();

    expect(init).not.toHaveBeenCalled();
    const harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      LazyPedalHarness
    );
    expect(await harness.getText()).toBe('');
  });

  it('destroys the previous pedal and loads the new model', async () => {
    const first = createDeferredLoader();
    const second = createDeferredLoader();
    const loaders = {
      first: jest.fn<Promise<PedalComponentType>, []>(() => first.promise),
      second: jest.fn<Promise<PedalComponentType>, []>(() => second.promise)
    };
    await configureTestBed(loaders);
    const fixture = createFixture('first');
    const emitted: ComponentRef<PedalComponent<unknown>>[] = [];
    fixture.componentInstance.init.subscribe(componentRef => {
      emitted.push(componentRef);
    });

    fixture.detectChanges();
    first.resolve(TestPedalComponent);
    await Promise.resolve();
    fixture.detectChanges();
    const firstDestroy = jest.spyOn(emitted[0], 'destroy');

    fixture.componentRef.setInput('model', 'second');
    fixture.detectChanges();
    second.resolve(TestPedalComponent);
    await Promise.resolve();
    fixture.detectChanges();

    expect(firstDestroy).toHaveBeenCalledTimes(1);
    expect(loaders.second).toHaveBeenCalledTimes(1);
    expect(emitted).toHaveLength(2);
    const harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      LazyPedalHarness
    );
    expect(await harness.getText()).toContain('Test pedal');
  });

  it('ignores a stale load that resolves after a newer model load', async () => {
    const first = createDeferredLoader();
    const second = createDeferredLoader();
    const loaders = {
      first: jest.fn<Promise<PedalComponentType>, []>(() => first.promise),
      second: jest.fn<Promise<PedalComponentType>, []>(() => second.promise)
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
    second.resolve(TestPedalComponent);
    await Promise.resolve();
    first.resolve(TestPedalComponent);
    await Promise.resolve();
    fixture.detectChanges();

    expect(emitted).toHaveLength(1);
    expect(loaders.second).toHaveBeenCalledTimes(1);
    const harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      LazyPedalHarness
    );
    expect(await harness.getText()).toContain('Test pedal');
  });

  it('destroys the loaded pedal on destroy', async () => {
    const loader = jest.fn<Promise<PedalComponentType>, []>(() =>
      Promise.resolve(TestPedalComponent)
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
    const componentDestroy = jest.spyOn(emitted[0], 'destroy');

    fixture.destroy();

    expect(componentDestroy).toHaveBeenCalledTimes(1);
  });

  it('ignores a pending load that resolves after destroy', async () => {
    const deferred = createDeferredLoader();
    const loader = jest.fn<Promise<PedalComponentType>, []>(
      () => deferred.promise
    );
    await configureTestBed({ test: loader });
    const fixture = createFixture('test');
    const init = jest.fn();
    fixture.componentInstance.init.subscribe(init);

    fixture.detectChanges();
    fixture.destroy();
    deferred.resolve(TestPedalComponent);
    await Promise.resolve();

    expect(init).not.toHaveBeenCalled();
  });

  it('ignores a pending rejection that arrives after destroy', async () => {
    const deferred = createDeferredLoader();
    const loader = jest.fn<Promise<PedalComponentType>, []>(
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
