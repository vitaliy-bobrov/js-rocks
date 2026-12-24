import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';

import { PortalOutletModule } from '../portal-outlet/portal-outlet.component';
import { NavConfigurationsComponent } from './nav-configurations.component';

describe('NavConfigurationsComponent', () => {
  let component: NavConfigurationsComponent;
  let fixture: ComponentFixture<NavConfigurationsComponent>;
  let container: HTMLDivElement;

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      declarations: [NavConfigurationsComponent],
      imports: [PortalOutletModule]
    }).compileComponents();
  }));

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

  it('should render a portal outlet', () => {
    const outlet = (fixture.nativeElement as HTMLElement).querySelector(
      'jsr-portal-outlet'
    );

    expect(outlet).not.toBeNull();
  });
});
