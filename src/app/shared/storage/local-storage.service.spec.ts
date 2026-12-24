import { LocalStorageService } from './local-storage.service';

describe('LocalStorageService', () => {
  let service: LocalStorageService;

  beforeEach(() => {
    localStorage.clear();
    service = new LocalStorageService();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should store and read a string value', () => {
    service.setItem('string-key', 'plain value');

    const result = service.getItem('string-key');

    expect(result).toBe('plain value');
  });

  it('should serialize a non-string value when storing it', () => {
    service.setItem('object-key', { value: 1, nested: true });

    const stored = localStorage.getItem('object-key');
    const result = service.getItem('object-key');

    expect(stored).toBe('{"value":1,"nested":true}');
    expect(result).toBe('{"value":1,"nested":true}');
  });

  it('should serialize a number value when storing it', () => {
    service.setItem('number-key', 42);

    const result = localStorage.getItem('number-key');

    expect(result).toBe('42');
  });

  it('should return null for a missing key', () => {
    const result = service.getItem('missing-key');

    expect(result).toBeNull();
  });

  it('should remove a stored value', () => {
    service.setItem('removable-key', 'value');

    service.removeItem('removable-key');

    expect(service.getItem('removable-key')).toBeNull();
    expect(localStorage.getItem('removable-key')).toBeNull();
  });

  it('should overwrite an existing value', () => {
    service.setItem('existing-key', 'first');

    service.setItem('existing-key', 'second');

    expect(service.getItem('existing-key')).toBe('second');
  });
});
