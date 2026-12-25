import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LocalStorageService } from '@shared/storage/local-storage.service';

import type { Preset } from './preset-manager.service';
import { PresetManagerService } from './preset-manager.service';

const expectedDefaultPreset: Preset = {
  id: '',
  cabinet: {
    model: 'Captain 1960',
    params: {
      volume: 1,
      bass: 0,
      mid: 0,
      treble: 0,
      gain: 4,
      active: true
    }
  },
  pedals: []
};

describe('PresetManagerService', () => {
  let open: jest.Mock;
  let service: PresetManagerService;

  beforeEach(() => {
    localStorage.clear();
    open = jest.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: MatSnackBar, useValue: { open } },
        { provide: LocalStorageService, useClass: LocalStorageService }
      ]
    });
    service = TestBed.inject(PresetManagerService);
  });

  afterEach(() => {
    localStorage.clear();
    jest.restoreAllMocks();
  });

  it('should generate a unique preset id with the expected prefix and length', () => {
    const first = service.generatePresetId();
    const second = service.generatePresetId();

    expect(first).toMatch(/^jsr-preset-[A-Za-z0-9_-]{10}$/);
    expect(second).toMatch(/^jsr-preset-[A-Za-z0-9_-]{10}$/);
    expect(first).not.toBe(second);
  });

  it('should return an empty list when no presets are stored', () => {
    const result = service.getPresetsInfo();

    expect(result).toEqual([]);
  });

  it('should return parsed presets info from storage', () => {
    const stored = [
      { id: 'jsr-preset-one', name: 'One' },
      { id: 'jsr-preset-two', name: 'Two' }
    ];
    localStorage.setItem('jsr_presets', JSON.stringify(stored));

    const result = service.getPresetsInfo();

    expect(result).toEqual(stored);
  });

  it('should store presets info as JSON', () => {
    const presets = [{ id: 'jsr-preset-one', name: 'One' }];

    service.setPresetsInfo(presets);

    expect(localStorage.getItem('jsr_presets')).toBe(JSON.stringify(presets));
  });

  it('should return a deep copy of the default preset when no current preset is selected', () => {
    const result = service.getCurrentPreset();

    expect(result).toEqual(expectedDefaultPreset);
    expect(result).not.toBe(PresetManagerService.defaultPreset);
    expect(result.cabinet).not.toBe(PresetManagerService.defaultPreset.cabinet);
  });

  it('should return a deep copy of the default preset when the selected preset is missing', () => {
    localStorage.setItem('jsr_current_preset', 'jsr-preset-missing');

    const result = service.getCurrentPreset();

    expect(result).toEqual(expectedDefaultPreset);
  });

  it('should return the selected preset from storage', () => {
    const preset: Preset = {
      id: 'jsr-preset-one',
      cabinet: {
        model: 'Custom Cabinet',
        params: {
          volume: 0.5,
          bass: 2,
          mid: -1,
          treble: 3,
          gain: 5,
          active: false
        }
      },
      pedals: [{ model: 'distortion', params: { active: true } }]
    };
    localStorage.setItem('jsr_current_preset', 'jsr-preset-one');
    localStorage.setItem('jsr-preset-one', JSON.stringify(preset));

    const result = service.getCurrentPreset();

    expect(result).toEqual(preset);
  });

  it('should store the current preset id', () => {
    service.setCurrentPreset('jsr-preset-one');

    expect(localStorage.getItem('jsr_current_preset')).toBe('jsr-preset-one');
  });

  it('should add a new preset and store its metadata and content', () => {
    jest.spyOn(service, 'generatePresetId').mockReturnValue('jsr-preset-new');
    const preset: Preset = {
      cabinet: expectedDefaultPreset.cabinet,
      pedals: []
    };

    const result = service.addPreset(preset, 'New Preset');

    expect(preset.id).toBe('jsr-preset-new');
    expect(result.id).toBe('jsr-preset-new');
    expect(result.presets).toEqual([
      { id: 'jsr-preset-new', name: 'New Preset' }
    ]);
    expect(localStorage.getItem('jsr_presets')).toBe(
      JSON.stringify([{ id: 'jsr-preset-new', name: 'New Preset' }])
    );
    expect(localStorage.getItem('jsr-preset-new')).toBe(
      JSON.stringify({ ...preset, id: 'jsr-preset-new' })
    );
    expect(open).toHaveBeenCalledWith('Preset updated successfully!');
    expect(open).toHaveBeenCalledWith('New preset added successfully!');
  });

  it('should append a new preset to existing preset metadata', () => {
    localStorage.setItem(
      'jsr_presets',
      JSON.stringify([{ id: 'jsr-preset-old', name: 'Old Preset' }])
    );
    jest.spyOn(service, 'generatePresetId').mockReturnValue('jsr-preset-new');
    const preset: Preset = {
      cabinet: expectedDefaultPreset.cabinet,
      pedals: []
    };

    const result = service.addPreset(preset, 'New Preset');

    expect(result.presets).toEqual([
      { id: 'jsr-preset-old', name: 'Old Preset' },
      { id: 'jsr-preset-new', name: 'New Preset' }
    ]);
  });

  it('should regenerate the id when a generated preset id already exists', () => {
    localStorage.setItem(
      'jsr_presets',
      JSON.stringify([{ id: 'jsr-preset-duplicate', name: 'Existing' }])
    );
    const generatePresetId = jest
      .spyOn(service, 'generatePresetId')
      .mockReturnValueOnce('jsr-preset-duplicate')
      .mockReturnValueOnce('jsr-preset-fresh');
    const preset: Preset = {
      cabinet: expectedDefaultPreset.cabinet,
      pedals: []
    };

    service.addPreset(preset, 'Colliding Preset');

    expect(generatePresetId).toHaveBeenCalledTimes(2);
  });

  it('should update a preset and notify the user', () => {
    const preset: Preset = {
      id: 'jsr-preset-one',
      cabinet: expectedDefaultPreset.cabinet,
      pedals: []
    };

    service.updatePreset(preset);

    expect(localStorage.getItem('jsr-preset-one')).toBe(JSON.stringify(preset));
    expect(open).toHaveBeenCalledWith('Preset updated successfully!');
  });

  it('should remove a preset, clear the selection and notify the user', () => {
    const preset: Preset = {
      id: 'jsr-preset-one',
      cabinet: expectedDefaultPreset.cabinet,
      pedals: []
    };
    const presets = [
      { id: 'jsr-preset-one', name: 'One' },
      { id: 'jsr-preset-two', name: 'Two' }
    ];
    localStorage.setItem('jsr_presets', JSON.stringify(presets));
    localStorage.setItem('jsr-preset-one', JSON.stringify(preset));
    localStorage.setItem('jsr_current_preset', 'jsr-preset-one');

    const result = service.removePreset('jsr-preset-one');

    expect(result).toEqual([{ id: 'jsr-preset-two', name: 'Two' }]);
    expect(localStorage.getItem('jsr_presets')).toBe(
      JSON.stringify([{ id: 'jsr-preset-two', name: 'Two' }])
    );
    expect(localStorage.getItem('jsr-preset-one')).toBeNull();
    expect(localStorage.getItem('jsr_current_preset')).toBe('');
    expect(open).toHaveBeenCalledWith('Preset deleted successfully!');
  });

  it('should leave other presets untouched when removing a missing preset', () => {
    const presets = [{ id: 'jsr-preset-one', name: 'One' }];
    localStorage.setItem('jsr_presets', JSON.stringify(presets));

    const result = service.removePreset('jsr-preset-unknown');

    expect(result).toEqual(presets);
    expect(localStorage.getItem('jsr_presets')).toBe(JSON.stringify(presets));
  });
});
