import type { AppleMatch } from '../types/game';

export type PreviewStatus = 'idle' | 'loading' | 'playing' | 'unavailable';

export interface PreviewState {
  trackId: string | null;
  status: PreviewStatus;
}

interface LookupResponse {
  results?: Array<{ trackId?: number; previewUrl?: string }>;
}

/**
 * Asks Apple for the current preview address of a track. Stored addresses can stop working,
 * the track id does not.
 */
async function lookupPreviewUrl(apple: AppleMatch): Promise<string | null> {
  try {
    const res = await fetch(
      `https://itunes.apple.com/lookup?id=${apple.trackId}&country=${apple.storefront}`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as LookupResponse;
    const hit = data.results?.find((r) => r.trackId === apple.trackId);
    return hit?.previewUrl ?? null;
  } catch {
    return null;
  }
}

/**
 * The Tokyo booth sends the same media element to either headphones or the
 * shop speaker. Early reflections come from the filtered speaker signal.
 */
class ShopMix {
  private readonly context: AudioContext;
  private readonly headphones: GainNode;
  private readonly speaker: GainNode;
  private readonly output: GainNode;
  private readonly music: GainNode;
  private voice: AudioBufferSourceNode | null = null;
  private voiceRequest = 0;

  constructor(context: AudioContext, source: MediaElementAudioSourceNode) {
    this.context = context;
    this.headphones = context.createGain();
    this.speaker = context.createGain();
    this.speaker.gain.value = 0;
    this.output = context.createGain();
    this.music = context.createGain();
    source.connect(this.headphones).connect(this.music);

    // Roll off the speaker's bass and top end, and narrow its stereo image.
    const cabinet = context.createBiquadFilter();
    cabinet.type = 'highpass';
    cabinet.frequency.value = 155;
    cabinet.Q.value = .707;
    const speakerTone = context.createBiquadFilter();
    speakerTone.type = 'lowpass';
    speakerTone.frequency.value = 4100;
    speakerTone.Q.value = .707;
    const room = context.createGain();
    room.channelCount = 1;
    room.channelCountMode = 'explicit';
    source.connect(cabinet).connect(speakerTone).connect(room);
    room.connect(this.speaker);
    for (const [seconds, level] of [[.023, .17], [.041, .105], [.071, .065]]) {
      const reflection = context.createDelay(.1);
      reflection.delayTime.value = seconds;
      const tap = context.createGain();
      tap.gain.value = level;
      room.connect(reflection).connect(tap).connect(this.speaker);
    }
    this.speaker.connect(this.music).connect(this.output).connect(context.destination);
  }

  setBroadcast(broadcast: boolean): void {
    const time = this.context.currentTime;
    for (const [node, level] of [
      [this.headphones, broadcast ? .12 : 1],
      [this.speaker, broadcast ? .71 : 0],
    ] as const) {
      // Start from the current curve so rapid taps can reverse smoothly.
      const gain = node.gain;
      if (typeof gain.cancelAndHoldAtTime === 'function') gain.cancelAndHoldAtTime(time);
      else {
        const current = gain.value;
        gain.cancelScheduledValues(time);
        gain.setValueAtTime(current, time);
      }
      gain.linearRampToValueAtTime(level, time + .22);
    }
    if (this.context.state !== 'running') void this.context.resume().catch(() => {});
  }

  async playDialogue(url: string): Promise<void> {
    this.stopDialogue();
    const request = this.voiceRequest;
    try {
      const response = await fetch(url);
      if (!response.ok) return;
      const clip = await this.context.decodeAudioData(await response.arrayBuffer());
      if (request !== this.voiceRequest) return;

      const voice = this.context.createBufferSource();
      voice.buffer = clip;
      voice.connect(this.output);
      voice.onended = () => {
        if (this.voice === voice) this.stopDialogue();
      };
      voice.start();
      this.voice = voice;
      this.fadeMusic(.32);
    } catch {
      // The speech bubble still carries the full recommendation.
    }
  }

  stopDialogue(): void {
    this.voiceRequest += 1;
    const voice = this.voice;
    this.voice = null;
    if (!voice) return;
    voice.onended = null;
    voice.stop();
    voice.disconnect();
    this.fadeMusic(1);
  }

  private fadeMusic(level: number): void {
    const now = this.context.currentTime;
    this.music.gain.cancelScheduledValues(now);
    this.music.gain.setTargetAtTime(level, now, .045);
  }

  setMuted(muted: boolean): void {
    this.output.gain.value = muted ? 0 : 1;
  }
}

/**
 * Streams one 30-second preview at a time through a single audio element.
 * Nothing is downloaded or kept; a refreshed address is remembered only until the page closes.
 */
export class PreviewPlayer {
  private audio: HTMLAudioElement | null = null;
  private shopMix: ShopMix | null = null;
  private state: PreviewState = { trackId: null, status: 'idle' };
  private listeners = new Set<() => void>();
  private refreshed = new Map<string, string>();
  private muted = false;
  // Guards against a slow request finishing after the player has moved on.
  private ticket = 0;

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getState = (): PreviewState => this.state;

  private set(next: PreviewState): void {
    if (next.trackId === this.state.trackId && next.status === this.state.status) return;
    this.state = next;
    this.listeners.forEach((fn) => fn());
  }

  private element(): HTMLAudioElement {
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = 'none';
      this.audio.muted = this.muted;
      this.audio.addEventListener('ended', () => this.set({ trackId: null, status: 'idle' }));
    }
    return this.audio;
  }

  /** Listen on the media clock so buffering or a failed preview cannot advance a shop cue. */
  watchAudibleTime(trackId: string, until: number, onTime: (seconds: number) => void): () => void {
    const audio = this.element();
    let pendingFrame = 0;
    const sample = () => {
      if (this.state.trackId !== trackId || this.state.status !== 'playing') return;
      if (!audio.paused && !audio.muted && audio.volume > 0 && audio.readyState >= 2) {
        const elapsed = audio.currentTime;
        onTime(elapsed);
        if (elapsed >= until) return;
      }
      // timeupdate can arrive almost a whole offbeat late. Read the media clock
      // at paint time and release the subscription after the last sprite cel.
      pendingFrame = requestAnimationFrame(sample);
    };
    sample();
    return () => cancelAnimationFrame(pendingFrame);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.audio) this.audio.muted = muted;
    this.shopMix?.setMuted(muted);
  }

  /** Call from a Tokyo shop gesture, before loading its first preview. */
  setShopBroadcast(broadcast: boolean): void {
    if (!this.shopMix && typeof AudioContext === 'function') {
      const audio = this.element();
      const context = new AudioContext();
      audio.crossOrigin = 'anonymous';
      this.shopMix = new ShopMix(context, context.createMediaElementSource(audio));
      this.shopMix.setMuted(this.muted);
    }
    this.shopMix?.setBroadcast(broadcast);
  }

  async playShopDialogue(url: string): Promise<void> {
    await this.shopMix?.playDialogue(url);
  }

  stopShopDialogue(): void {
    this.shopMix?.stopDialogue();
  }

  stop(): void {
    this.stopShopDialogue();
    this.ticket += 1;
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
    }
    this.set({ trackId: null, status: 'idle' });
  }

  toggle(trackId: string, apple: AppleMatch | undefined): void {
    if (this.state.trackId === trackId && this.state.status !== 'unavailable') {
      this.stop();
      return;
    }
    void this.play(trackId, apple);
  }

  /** Starts a card's preview without a press on the play button; a no-op while that card is already loading or playing. */
  start(trackId: string, apple: AppleMatch | undefined): void {
    if (this.state.trackId === trackId && this.state.status !== 'unavailable') return;
    void this.play(trackId, apple);
  }

  private async play(trackId: string, apple: AppleMatch | undefined): Promise<void> {
    this.stop();
    if (!apple) {
      this.set({ trackId, status: 'unavailable' });
      return;
    }
    const ticket = this.ticket;
    this.set({ trackId, status: 'loading' });

    const stored = this.refreshed.get(trackId) || apple.previewUrl;
    let outcome: 'playing' | 'failed' | 'blocked' | 'stale' = stored ? await this.tryUrl(stored, ticket) : 'failed';
    if (outcome === 'failed') {
      const fresh = await lookupPreviewUrl(apple);
      if (ticket !== this.ticket) return;
      if (fresh && fresh !== stored) {
        this.refreshed.set(trackId, fresh);
        outcome = await this.tryUrl(fresh, ticket);
      }
    }
    if (ticket !== this.ticket) return;

    if (outcome === 'playing') {
      this.set({ trackId, status: 'playing' });
    } else if (outcome === 'blocked') {
      // The browser wants a fresh click before it will play; the next press works.
      this.set({ trackId: null, status: 'idle' });
    } else {
      this.set({ trackId, status: 'unavailable' });
    }
  }

  private async tryUrl(url: string, ticket: number): Promise<'playing' | 'failed' | 'blocked' | 'stale'> {
    const audio = this.element();
    audio.src = url;
    try {
      await audio.play();
      return ticket === this.ticket ? 'playing' : 'stale';
    } catch (err) {
      if (ticket !== this.ticket) return 'stale';
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError') return 'blocked';
      if (name === 'AbortError') return 'stale';
      return 'failed';
    }
  }
}

export const previewPlayer = new PreviewPlayer();
