import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { PortalOutletHarness } from '../../../testing/harnesses/portal-outlet.harness';
import { PageActionsComponent } from './page-actions.component';

describe('PageActionsComponent', () => {
  let component: PageActionsComponent;
  let fixture: ComponentFixture<PageActionsComponent>;
  let container: HTMLDivElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PageActionsComponent]
    }).compileComponents();
  });

  beforeEach(() => {
    container = document.createElement('div');
    container.id = 'page-actions-container';
    document.body.appendChild(container);
    fixture = TestBed.createComponent(PageActionsComponent);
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
