import { GhostAtomImpl } from './GhostAtomImpl';
import { SignalBus } from './SignalBus';

export class VoiceIOAtom extends GhostAtomImpl {
  private static instance: VoiceIOAtom;
  private isListening: boolean = false;
  private isSpeaking: boolean = false;
  private bus: SignalBus;

  private constructor() {
    super({
      id: 'voice-io',
      label: 'Voice I/O',
      category: 'service',
      profile: 'standard',
      layer: 'L1',
      traits: ['voice', 'stt', 'tts', 'local-first'],
      edges: [],
      level: 'L1',
      genes: {
        voice_enabled: { value: true, range: [false, true], mutationRate: 0.01 }
      }
    });
    this.bus = SignalBus.getInstance();
  }

  public static getInstance(): VoiceIOAtom {
    if (!VoiceIOAtom.instance) {
      VoiceIOAtom.instance = new VoiceIOAtom();
    }
    return VoiceIOAtom.instance;
  }

  public async startListening(): Promise<string> {
    if (this.isListening) return '';
    
    // Check for browser support
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      this.appendJournal('STT: SpeechRecognition not supported in this browser.');
      return '';
    }

    this.isListening = true;
    this.appendJournal('STT: Starting Whisper WASM (System 1) capture...');
    this.bus.emit({ type: 'voice:listening', source: this.id, payload: true });

    return new Promise((resolve) => {
      const recognition = new SpeechRecognition();
      recognition.lang = 'fr-FR'; // Default to French as per Ghost OS target
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        this.appendJournal(`STT: Transcript received: "${transcript}"`);
        resolve(transcript);
      };

      recognition.onerror = (event: any) => {
        this.appendJournal(`STT: Error occurred: ${event.error}`);
        resolve('');
      };

      recognition.onend = () => {
        this.isListening = false;
        this.bus.emit({ type: 'voice:listening', source: this.id, payload: false });
      };

      recognition.start();
    });
  }

  public async speak(text: string): Promise<void> {
    const isEnabled = this.genome?.genes['voice_enabled']?.value ?? true;
    if (!isEnabled) {
      this.appendJournal('TTS: Voice is disabled by gene.');
      return;
    }
    if (this.isSpeaking) return;
    this.isSpeaking = true;
    const safeText = text || '';
    this.appendJournal(`TTS: Speaking: "${safeText.substring(0, 30)}..."`);
    this.bus.emit({ type: 'voice:speaking', source: this.id, payload: true });

    // Mock Piper WASM processing
    return new Promise((resolve) => {
      const duration = Math.min(safeText.length * 50, 3000);
      setTimeout(() => {
        this.isSpeaking = false;
        this.bus.emit({ type: 'voice:speaking', source: this.id, payload: false });
        this.appendJournal('TTS: Finished speaking.');
        resolve();
      }, duration);
    });
  }

  public stopAll() {
    this.isListening = false;
    this.isSpeaking = false;
    this.bus.emit({ type: 'voice:listening', source: this.id, payload: false });
    this.bus.emit({ type: 'voice:speaking', source: this.id, payload: false });
  }
}
