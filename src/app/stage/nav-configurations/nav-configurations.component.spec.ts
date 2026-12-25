import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { PortalOutletHarness } from '../../../testing/harnesses/portal-outlet.harness';
import { NavConfigurationsComponent } from './nav-configurations.component';

describe('NavConfigurationsComponent', () => {
  let component: NavConfigurationsComponent;
  let fixture: ComponentFixture<NavConfigurationsComponent>;
  let container: HTMLDivElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavConfigurationsComponent]
    }).compileComponents();
  });

  beforeEach(() => {
    container = document.createElement('div');
    container.id = 'nav-configurations-container';
    document.body.appendChild(container);
    fixture = TestBed.createComponent(NavConfigurationsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    container.remove();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render a portal outlet', async () => {
    const loader = TestbedHarnessEnvironment.loader(fixture);

    expect(await loader.hasHarness(PortalOutletHarness)).toBe(true);
  });
});
