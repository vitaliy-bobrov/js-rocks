import { TestBed } from '@angular/core/testing';

import { AppShellComponent } from './app-shell.component';

describe('AppShellComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AppShellComponent]
    }).compileComponents();
  });

  it('creates the component', () => {
    const fixture = TestBed.createComponent(AppShellComponent);

    fixture.detectChanges();

    expect(fixture.componentInstance).toBeInstanceOf(AppShellComponent);
  });

  it('keeps the shell template empty', () => {
    const fixture = TestBed.createComponent(AppShellComponent);

    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toBe('');
  });
});
