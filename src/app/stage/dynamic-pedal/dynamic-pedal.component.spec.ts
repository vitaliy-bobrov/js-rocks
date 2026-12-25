import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { Effect } from '@audio/effects/effect';
import type { Active } from '@audio/interfaces/active.interface';
import { createAudioContextManagerMock } from '../../../testing/audio-context-manager.mock';
import { PedalHarness } from '../../../testing/harnesses/pedal.harness';
import { DynamicPedalComponent } from './dynamic-pedal.component';

describe('DynamicPedalComponent', () => {
  let component: DynamicPedalComponent;
  let fixture: ComponentFixture<DynamicPedalComponent>;
  let manager: ReturnType<typeof createAudioContextManagerMock>;

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      imports: [DynamicPedalComponent],
      providers: [{ provide: AudioContextManager, useValue: manager }]
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(DynamicPedalComponent);
    component = fixture.componentInstance;
    component.info = {
      id: 'wap-1',
      url: 'https://example.com/wap',
      symbol: 'WapPlugin'
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should default to inactive parameters', () => {
    const expectedParams = { active: false };

    expect(component.params).toEqual(expectedParams);
  });

  it('should load the wap effect and append its plugin ui', async () => {
    const effect = { toggleBypass: jest.fn() } as unknown as Effect<Active>;
    const pluginUI = document.createElement('div');
    manager.addWapEffect.mockResolvedValue({ node: effect, pluginUI });

    fixture.detectChanges();
    await Promise.resolve();
    const harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      PedalHarness
    );

    expect(manager.addWapEffect).toHaveBeenCalledWith(
      'https://example.com/wap',
      'WapPlugin'
    );
    expect(await harness.getChildElementCount()).toBe(1);
    expect(await harness.hasPedalClass()).toBe(true);
  });

  it('should remove the effect on destroy', async () => {
    const effect = { toggleBypass: jest.fn() } as unknown as Effect<Active>;
    const pluginUI = document.createElement('div');
    manager.addWapEffect.mockResolvedValue({ node: effect, pluginUI });
    fixture.detectChanges();
    await Promise.resolve();

    fixture.destroy();

    expect(manager.removeEffect).toHaveBeenCalledWith(effect);
  });
});
