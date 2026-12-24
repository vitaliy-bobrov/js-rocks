import { PortalModule } from '@angular/cdk/portal';
import { Component } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed, waitForAsync } from '@angular/core/testing';

import { PortalOutletComponent } from './portal-outlet.component';

@Component({
  selector: 'jsr-portal-outlet-test-host',
  template: `
    <jsr-portal-outlet container="#portal-test-target">
      <span class="projected">Portal</span>
    </jsr-portal-outlet>
  `
})
class PortalOutletTestHostComponent {}

describe('PortalOutletComponent', () => {
  let component: PortalOutletComponent;
  let fixture: ComponentFixture<PortalOutletComponent>;
  let container: HTMLDivElement;

  beforeEach(waitForAsync(() => {
    void TestBed.configureTestingModule({
      declarations: [PortalOutletComponent, PortalOutletTestHostComponent],
      imports: [PortalModule]
    }).compileComponents();
  }));

  beforeEach(() => {
    container = document.createElement('div');
    container.id = 'portal-test-target';
    document.body.appendChild(container);
    fixture = TestBed.createComponent(PortalOutletComponent);
    component = fixture.componentInstance;
    component.container = '#portal-test-target';
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    container.remove();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should attach projected content to the target container', () => {
    const hostFixture = TestBed.createComponent(PortalOutletTestHostComponent);

    hostFixture.detectChanges();

    const projected = container.querySelector('.projected');
    expect(projected?.textContent).toBe('Portal');

    hostFixture.destroy();
    expect(container.querySelector('.projected')).toBeNull();
  });
});
