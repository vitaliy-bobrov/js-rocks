import type { OnDestroy } from '@angular/core';
import { DOCUMENT, Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SwUpdate } from '@angular/service-worker';
import type { Subscription } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SwUpdateService implements OnDestroy {
  private swUpdate = inject(SwUpdate);
  private snackBar = inject(MatSnackBar);
  private document = inject<Document>(DOCUMENT);

  private versionSubscription: Subscription | undefined;
  private actionSubscription: Subscription | undefined;

  subscribeForUpdates() {
    this.versionSubscription?.unsubscribe();
    this.versionSubscription = this.swUpdate.versionUpdates.subscribe(event => {
      if (event.type !== 'VERSION_READY') {
        return;
      }

      const snackBarRef = this.snackBar.open(
        'Newer version of the app is available.',
        'Refresh'
      );

      this.actionSubscription?.unsubscribe();
      this.actionSubscription = snackBarRef
        .onAction()
        .subscribe(() => this.activateUpdate());
    });
  }

  ngOnDestroy() {
    this.versionSubscription?.unsubscribe();
    this.actionSubscription?.unsubscribe();
  }

  private activateUpdate() {
    void this.swUpdate
      .activateUpdate()
      .then(() => this.document.defaultView.window.location.reload());
  }
}
