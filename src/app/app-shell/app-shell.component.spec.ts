import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';

import { AppShellHarness } from '../../testing/harnesses/app-shell.harness';
import { AppShellComponent } from './app-shell.component';

describe('AppShellComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppShellComponent]
    }).compileComponents();
  });

  it('creates the component', () => {
    const fixture = TestBed.createComponent(AppShellComponent);

    fixture.detectChanges();

    expect(fixture.componentInstance).toBeInstanceOf(AppShellComponent);
  });

  it('keeps the shell template empty', async () => {
    const fixture = TestBed.createComponent(AppShellComponent);

    fixture.detectChanges();
    const harness = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      AppShellHarness
    );

    expect(await harness.getText()).toBe('');
  });
});
