import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { ProjectedContentHarness } from '../../../testing/harnesses/projected-content.harness';
import { PortalOutletComponent } from './portal-outlet.component';

@Component({
  selector: 'jsr-portal-outlet-test-host',
  template: `
    <jsr-portal-outlet container="#portal-test-target">
      <span class="projected">Portal</span>
    </jsr-portal-outlet>
  `,
  imports: [PortalOutletComponent]
})
class PortalOutletTestHostComponent {}

describe('PortalOutletComponent', () => {
  let component: PortalOutletComponent;
  let fixture: ComponentFixture<PortalOutletComponent>;
  let container: HTMLDivElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PortalOutletComponent, PortalOutletTestHostComponent]
    }).compileComponents();
  });

  beforeEach(() => {
    container = document.createElement('div');
    container.id = 'portal-test-target';
    document.body.appendChild(container);
    fixture = TestBed.createComponent(PortalOutletComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('container', '#portal-test-target');
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    container.remove();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should attach projected content to the target container', async () => {
    const hostFixture = TestBed.createComponent(PortalOutletTestHostComponent);
    const loader = TestbedHarnessEnvironment.documentRootLoader(fixture);

    hostFixture.detectChanges();

    const projected = await loader.getHarness(ProjectedContentHarness);
    expect(await projected.getText()).toBe('Portal');

    hostFixture.destroy();
    expect(await loader.getHarnessOrNull(ProjectedContentHarness)).toBeNull();
  });
});
