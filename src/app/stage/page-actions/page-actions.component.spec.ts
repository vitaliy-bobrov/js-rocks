import { PortalModule } from '@angular/cdk/portal';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';

import { PageActionsComponent } from './page-actions.component';

xdescribe('PageActionsComponent', () => {
  let component: PageActionsComponent;
  let fixture: ComponentFixture<PageActionsComponent>;

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      declarations: [PageActionsComponent]
    })
      .configureTestingModule({ imports: [PortalModule] })
      .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(PageActionsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
