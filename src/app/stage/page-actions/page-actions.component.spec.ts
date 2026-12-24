import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';

import { PortalOutletModule } from '../portal-outlet/portal-outlet.component';
import { PageActionsComponent } from './page-actions.component';

describe('PageActionsComponent', () => {
  let component: PageActionsComponent;
  let fixture: ComponentFixture<PageActionsComponent>;
  let container: HTMLDivElement;

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      declarations: [PageActionsComponent],
      imports: [PortalOutletModule]
    }).compileComponents();
  }));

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

  it('should render a portal outlet', () => {
    const outlet = (fixture.nativeElement as HTMLElement).querySelector(
      'jsr-portal-outlet'
    );

    expect(outlet).not.toBeNull();
  });
});
