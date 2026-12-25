import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { AudioBuffer, AudioContext } from 'standardized-audio-context';

@Injectable({
  providedIn: 'root'
})
export class ConvolverService {
  private http = inject(HttpClient);

  private irPath = 'assets/impulses';

  async loadIR(context: AudioContext, irFile: string): Promise<AudioBuffer> {
    const url = `${this.irPath}/${irFile}`;
    const res = await firstValueFrom(
      this.http.get(url, { responseType: 'arraybuffer' })
    );

    return new Promise<AudioBuffer>((resolve, reject) => {
      void context.decodeAudioData(res, resolve, reject);
    });
  }
}
