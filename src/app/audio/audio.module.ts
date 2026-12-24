import { NgModule } from '@angular/core';
import { AudioContextManager } from './audio-context-manager.service';
import { ConvolverService } from './convolver.service';
import { PresetManagerService } from './preset-manager.service';

@NgModule({
  providers: [AudioContextManager, ConvolverService, PresetManagerService]
})
export class AudioModule {}
