// wowguitar.com play-along studio: passes microphone samples to the page in 1024-frame blocks,
// with the audio-context time of each block's first sample. Nothing leaves the browser.
class StudioMic extends AudioWorkletProcessor {
  constructor() {
    super();
    this.block = new Float32Array(1024);
    this.n = 0;
    this.startFrame = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      if (this.n === 0) this.startFrame = currentFrame + i;
      this.block[this.n++] = ch[i];
      if (this.n === this.block.length) {
        this.port.postMessage({ samples: this.block, time: this.startFrame / sampleRate }, [this.block.buffer]);
        this.block = new Float32Array(1024);
        this.n = 0;
      }
    }
    return true;
  }
}
registerProcessor("studio-mic", StudioMic);
