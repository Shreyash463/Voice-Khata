import type { LanguageCode } from './seed';
import type {
  StartSessionOptions,
  VoiceClient,
  VoiceClientEvent,
  VoiceEventListener,
} from './voiceClient';

const DEFAULT_LOCAL_WS_URL = 'ws://localhost:8000/ws/live';
const INPUT_SAMPLE_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;

function isLocalhostHost(): boolean {
  if (typeof window === 'undefined') return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
}

export function resolveLiveWsUrl(): { url: string | null; requiresConfiguredBackend: boolean } {
  let configured = '';
  try {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    configured = env?.VITE_WS_URL?.trim() || '';
  } catch {
    configured = '';
  }
  if (configured) {
    return { url: configured, requiresConfiguredBackend: false };
  }
  if (isLocalhostHost()) {
    return { url: DEFAULT_LOCAL_WS_URL, requiresConfiguredBackend: false };
  }
  return { url: null, requiresConfiguredBackend: true };
}

function downsampleToPcm16(input: Float32Array, sourceRate: number, targetRate: number): ArrayBuffer {
  if (sourceRate === targetRate) {
    const buffer = new ArrayBuffer(input.length * 2);
    const view = new DataView(buffer);
    for (let i = 0; i < input.length; i++) {
      const sample = Math.max(-1, Math.min(1, input[i]));
      view.setInt16(i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    }
    return buffer;
  }

  const ratio = sourceRate / targetRate;
  const outputLength = Math.max(1, Math.floor(input.length / ratio));
  const buffer = new ArrayBuffer(outputLength * 2);
  const view = new DataView(buffer);
  let offsetResult = 0;
  let offsetBuffer = 0;
  while (offsetResult < outputLength) {
    const nextOffsetBuffer = Math.min(input.length, Math.round((offsetResult + 1) * ratio));
    let accum = 0;
    let count = 0;
    for (let i = offsetBuffer; i < nextOffsetBuffer; i++) {
      accum += input[i];
      count++;
    }
    const sample = Math.max(-1, Math.min(1, count > 0 ? accum / count : 0));
    view.setInt16(offsetResult * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offsetResult++;
    offsetBuffer = nextOffsetBuffer;
  }
  return buffer;
}

const PCM_WORKLET_CODE = `
class PcmCaptureProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0];
    if (input && input[0] && input[0].length > 0) {
      this.port.postMessage(new Float32Array(input[0]));
    }
    return true;
  }
}
registerProcessor('pcm-capture-processor', PcmCaptureProcessor);
`;

/**
 * Real WebSocket client implementing the Voice Khata live protocol.
 * Streams 16 kHz mono PCM16 mic audio upstream and plays 24 kHz mono PCM16
 * audio downstream via a gapless scheduled AudioBufferSourceNode queue.
 */
export class LiveClient implements VoiceClient {
  public readonly mode = 'live' as const;

  private readonly wsUrl: string | null;
  private readonly requiresConfiguredBackend: boolean;
  private listeners = new Set<VoiceEventListener>();
  private ws: WebSocket | null = null;
  private language: LanguageCode = 'auto';
  private noiseMode = false;
  private voiceOutput = true;

  // Audio capture state
  private captureCtx: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private workletNode: AudioWorkletNode | null = null;
  private scriptNode: ScriptProcessorNode | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private workletBlobUrl: string | null = null;

  // Gapless playback queue state
  private playbackCtx: AudioContext | null = null;
  private nextPlaybackTime = 0;
  private scheduledSources = new Set<AudioBufferSourceNode>();

  constructor(wsUrl?: string) {
    if (wsUrl) {
      this.wsUrl = wsUrl;
      this.requiresConfiguredBackend = false;
    } else {
      const resolved = resolveLiveWsUrl();
      this.wsUrl = resolved.url;
      this.requiresConfiguredBackend = resolved.requiresConfiguredBackend;
    }
  }

  public subscribe(listener: VoiceEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(event: VoiceClientEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  private sendJson(payload: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public async startSession(options: StartSessionOptions): Promise<void> {
    this.language = options.language;
    this.noiseMode = options.noiseMode;
    this.closeSocket();

    // Deployed HTTPS site with no VITE_WS_URL configured: never probe localhost (avoids Chrome local-network prompt)
    if (this.requiresConfiguredBackend || !this.wsUrl) {
      this.emit({
        type: 'toast',
        level: 'info',
        dedupeKey: 'live-needs-backend',
        message: 'Live mode needs the backend. Using Simulation.',
        ts: Date.now(),
      });
      this.emit({ type: 'backend_unreachable', url: '', ts: Date.now() });
      return;
    }

    const targetUrl = this.wsUrl;
    this.emit({ type: 'session_state', state: 'connecting', ts: Date.now() });

    await new Promise<void>((resolve) => {
      let settled = false;
      const failGracefully = () => {
        if (settled) return;
        settled = true;
        this.closeSocket();
        this.emit({ type: 'session_state', state: 'closed', ts: Date.now() });
        this.emit({ type: 'orb_state', state: 'error', ts: Date.now() });
        this.emit({ type: 'backend_unreachable', url: targetUrl, ts: Date.now() });
        resolve();
      };

      const timeout = setTimeout(failGracefully, 3200);

      try {
        const ws = new WebSocket(targetUrl);
        ws.binaryType = 'arraybuffer';
        this.ws = ws;

        ws.onopen = () => {
          clearTimeout(timeout);
          if (settled) return;
          settled = true;
          this.sendJson({
            type: 'start_session',
            language: this.language,
            noise_mode: this.noiseMode,
          });
          this.emit({ type: 'session_state', state: 'live', ts: Date.now() });
          this.emit({ type: 'orb_state', state: 'idle', ts: Date.now() });
          resolve();
        };

        ws.onerror = () => {
          clearTimeout(timeout);
          failGracefully();
        };

        ws.onclose = () => {
          clearTimeout(timeout);
          if (!settled) {
            failGracefully();
          } else {
            this.stopMicCapture();
            this.flushPlaybackQueue();
            this.emit({ type: 'session_state', state: 'closed', ts: Date.now() });
            this.emit({ type: 'orb_state', state: 'idle', ts: Date.now() });
          }
        };

        ws.onmessage = (msg) => {
          if (msg.data instanceof ArrayBuffer) {
            this.enqueuePcm24k(msg.data);
          } else if (typeof msg.data === 'string') {
            this.handleServerJson(msg.data);
          }
        };
      } catch {
        clearTimeout(timeout);
        failGracefully();
      }
    });
  }

  private handleServerJson(raw: string): void {
    try {
      const parsed = JSON.parse(raw) as VoiceClientEvent;
      if (parsed.type === 'interrupted') {
        this.flushPlaybackQueue();
      }
      this.emit(parsed);
    } catch {
      // Ignore malformed server frames
    }
  }

  private enqueuePcm24k(buffer: ArrayBuffer): void {
    if (!this.voiceOutput || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.playbackCtx || this.playbackCtx.state === 'closed') {
      this.playbackCtx = new AudioCtx({ sampleRate: OUTPUT_SAMPLE_RATE });
      this.nextPlaybackTime = this.playbackCtx.currentTime;
    }
    if (this.playbackCtx.state === 'suspended') {
      void this.playbackCtx.resume();
    }

    const int16 = new Int16Array(buffer);
    if (int16.length === 0) return;

    const audioBuffer = this.playbackCtx.createBuffer(1, int16.length, OUTPUT_SAMPLE_RATE);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < int16.length; i++) {
      channelData[i] = int16[i] / 0x8000;
    }

    const source = this.playbackCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.playbackCtx.destination);

    const now = this.playbackCtx.currentTime;
    const startAt = Math.max(now + 0.015, this.nextPlaybackTime);
    this.nextPlaybackTime = startAt + audioBuffer.duration;

    this.scheduledSources.add(source);
    source.onended = () => {
      this.scheduledSources.delete(source);
    };
    source.start(startAt);
  }

  private flushPlaybackQueue(): void {
    for (const src of this.scheduledSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already stopped source
      }
    }
    this.scheduledSources.clear();
    if (this.playbackCtx) {
      this.nextPlaybackTime = this.playbackCtx.currentTime;
    }
  }

  public async startMicCapture(): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.emit({
        type: 'toast',
        level: 'error',
        message: 'Microphone access is unavailable in this browser',
        ts: Date.now(),
      });
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      this.mediaStream = stream;

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      this.captureCtx = ctx;
      const source = ctx.createMediaStreamSource(stream);
      this.sourceNode = source;

      const sendChunk = (floatSamples: Float32Array) => {
        if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
        const pcm16 = downsampleToPcm16(floatSamples, ctx.sampleRate, INPUT_SAMPLE_RATE);
        this.ws.send(pcm16);
      };

      if (ctx.audioWorklet) {
        const blob = new Blob([PCM_WORKLET_CODE], { type: 'application/javascript' });
        this.workletBlobUrl = URL.createObjectURL(blob);
        await ctx.audioWorklet.addModule(this.workletBlobUrl);
        const worklet = new AudioWorkletNode(ctx, 'pcm-capture-processor');
        worklet.port.onmessage = (evt: MessageEvent<Float32Array>) => {
          sendChunk(evt.data);
        };
        source.connect(worklet);
        this.workletNode = worklet;
      } else {
        const processor = ctx.createScriptProcessor(4096, 1, 1);
        processor.onaudioprocess = (evt) => {
          const input = evt.inputBuffer.getChannelData(0);
          sendChunk(input);
        };
        source.connect(processor);
        processor.connect(ctx.destination);
        this.scriptNode = processor;
      }

      this.emit({ type: 'orb_state', state: 'listening', ts: Date.now() });
    } catch {
      this.emit({
        type: 'toast',
        level: 'error',
        message: 'Microphone permission denied or device busy',
        ts: Date.now(),
      });
    }
  }

  public stopMicCapture(): void {
    if (this.workletNode) {
      this.workletNode.disconnect();
      this.workletNode = null;
    }
    if (this.scriptNode) {
      this.scriptNode.disconnect();
      this.scriptNode = null;
    }
    if (this.sourceNode) {
      this.sourceNode.disconnect();
      this.sourceNode = null;
    }
    if (this.workletBlobUrl) {
      URL.revokeObjectURL(this.workletBlobUrl);
      this.workletBlobUrl = null;
    }
    if (this.mediaStream) {
      for (const track of this.mediaStream.getTracks()) {
        track.stop();
      }
      this.mediaStream = null;
    }
    if (this.captureCtx && this.captureCtx.state !== 'closed') {
      void this.captureCtx.close();
      this.captureCtx = null;
    }
  }

  private closeSocket(): void {
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onerror = null;
      this.ws.onclose = null;
      if (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) {
        this.ws.close();
      }
      this.ws = null;
    }
  }

  public endSession(): void {
    this.sendJson({ type: 'end_session' });
    this.stopMicCapture();
    this.flushPlaybackQueue();
    this.closeSocket();
    if (this.playbackCtx && this.playbackCtx.state !== 'closed') {
      void this.playbackCtx.close();
      this.playbackCtx = null;
    }
    this.emit({ type: 'session_state', state: 'closed', ts: Date.now() });
    this.emit({ type: 'orb_state', state: 'idle', ts: Date.now() });
  }

  public setLanguage(language: LanguageCode): void {
    this.language = language;
    this.sendJson({ type: 'start_session', language: this.language, noise_mode: this.noiseMode });
  }

  public setNoiseMode(enabled: boolean): void {
    this.noiseMode = enabled;
    this.sendJson({ type: 'start_session', language: this.language, noise_mode: this.noiseMode });
  }

  public setVoiceOutput(enabled: boolean): void {
    this.voiceOutput = enabled;
    if (!enabled) {
      this.flushPlaybackQueue();
    }
  }

  public sendTextInput(text: string): void {
    this.sendJson({ type: 'text_input', text });
  }

  public sendApprovalDecision(approvalId: string, decision: 'approve' | 'reject'): void {
    this.sendJson({ type: 'approval_decision', approval_id: approvalId, decision });
  }

  public sendUndo(): void {
    this.sendJson({ type: 'undo' });
  }

  public sendInterrupt(): void {
    this.flushPlaybackQueue();
    this.sendJson({ type: 'interrupt' });
  }

  public reset(): void {
    this.endSession();
  }
}
