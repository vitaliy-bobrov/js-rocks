import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { AudioContextManager } from '@audio/audio-context-manager.service';
import type { Effect } from '@audio/effects/effect';
import type { Active } from '@audio/interfaces/active.interface';
import { createAudioContextManagerMock } from '../../../testing/audio-context-manager.mock';
import { DynamicPedalComponent } from './dynamic-pedal.component';

describe('DynamicPedalComponent', () => {
  let component: DynamicPedalComponent;
  let fixture: ComponentFixture<DynamicPedalComponent>;
  let manager: ReturnType<typeof createAudioContextManagerMock>;

  beforeEach(async () => {
    manager = createAudioContextManagerMock();

    await TestBed.configureTestingModule({
      declarations: [DynamicPedalComponent],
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

    expect(manager.addWapEffect).toHaveBeenCalledWith(
      'https://example.com/wap',
      'WapPlugin'
    );
    expect(component.effect).toBe(effect);
    expect((fixture.nativeElement as HTMLElement).contains(pluginUI)).toBe(
      true
    );
    expect((fixture.nativeElement as HTMLElement).classList).toContain('pedal');
  });

  it('should remove the effect and complete the destroy subject on destroy', async () => {
    const effect = { toggleBypass: jest.fn() } as unknown as Effect<Active>;
    const pluginUI = document.createElement('div');
    manager.addWapEffect.mockResolvedValue({ node: effect, pluginUI });
    fixture.detectChanges();
    await Promise.resolve();
    const completed = jest.fn();
    component.destroy$.subscribe({ complete: completed });

    fixture.destroy();

    expect(manager.removeEffect).toHaveBeenCalledWith(effect);
    expect(completed).toHaveBeenCalledTimes(1);
  });
});
