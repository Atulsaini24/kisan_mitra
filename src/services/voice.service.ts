import type { VoiceConfig } from '@/types';

export class VoiceService {
    private recognition: any = null;
    private synthesis: SpeechSynthesis | null = null;
    private isListening: boolean = false;
    private currentAudio: HTMLAudioElement | null = null;
    private stopRequested: boolean = false;
    private currentSpeechSessionId: number = 0;

    constructor() {
        // Initialize Web Speech API
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.configureRecognition();
        }

        if ('speechSynthesis' in window) {
            this.synthesis = window.speechSynthesis;
        }
    }

    /**
     * Configure speech recognition
     */
    private configureRecognition() {
        if (!this.recognition) return;

        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.maxAlternatives = 1;
    }

    /**
     * Check if voice features are supported
     */
    isSupported(): boolean {
        return this.recognition !== null && this.synthesis !== null;
    }

    /**
     * Start listening for voice input
     */
    async startListening(
        language: string = 'en-IN',
        onResult: (transcript: string, isFinal: boolean) => void,
        onError?: (error: string) => void
    ): Promise<void> {
        if (!this.recognition) {
            onError?.('Speech recognition not supported in this browser');
            return;
        }

        if (this.isListening) {
            return;
        }

        // Set language
        this.recognition.lang = this.getLanguageCode(language);

        this.recognition.onresult = (event: any) => {
            const result = event.results[event.results.length - 1];
            const transcript = result[0].transcript;
            const isFinal = result.isFinal;

            onResult(transcript, isFinal);
        };

        this.recognition.onerror = (event: any) => {
            console.error('Speech recognition error:', event.error);
            this.isListening = false;
            onError?.(event.error);
        };

        this.recognition.onend = () => {
            this.isListening = false;
        };

        try {
            this.recognition.start();
            this.isListening = true;
        } catch (error) {
            console.error('Failed to start recognition:', error);
            onError?.('Failed to start voice recognition');
        }
    }

    /**
     * Stop listening
     */
    stopListening(): void {
        if (this.recognition && this.isListening) {
            this.recognition.stop();
            this.isListening = false;
        }
    }

    /**
     * Speak text using text-to-speech
     */
    async speak(
        text: string,
        config: VoiceConfig = { language: 'en-IN' }
    ): Promise<void> {
        // Stop any current speaking
        this.stopSpeaking();
        this.stopRequested = false;

        // Increment and track session ID
        const sessionId = ++this.currentSpeechSessionId;

        const languageCode = this.getLanguageCode(config.language);
        // Force Google TTS for Punjabi as system support is unreliable
        const isPunjabi = config.language === 'pa';
        const hasSystemVoice = !isPunjabi && this.hasVoiceForLanguage(config.language);

        console.log(`🔊 VoiceService: speaking "${text.substring(0, 30)}..." in ${config.language} (System Voice: ${hasSystemVoice})`);

        // 1. Try System Voice (Preferred for speed/offline, but NOT for Punjabi)
        if (this.synthesis && hasSystemVoice) {
            return new Promise((resolve, reject) => {
                const utterance = new SpeechSynthesisUtterance(text);
                const voices = this.synthesis!.getVoices();

                let selectedVoice = voices.find(voice =>
                    voice.lang.startsWith(languageCode) ||
                    voice.lang.startsWith(languageCode.split('-')[0])
                );

                if (selectedVoice) {
                    console.log(`🎙️ Using System Voice: ${selectedVoice.name}`);
                    utterance.voice = selectedVoice;
                }

                utterance.lang = languageCode;
                utterance.rate = config.speed || 1.0;
                utterance.pitch = 1.0;
                utterance.volume = 1.0;

                utterance.onend = () => {
                    console.log("✅ System Voice finished");
                    resolve();
                };
                utterance.onerror = (event) => {
                    console.error('❌ Speech synthesis error:', event);
                    // If system voice fails, try fallback
                    this.playGoogleTTS(text, languageCode.split('-')[0], sessionId).then(resolve).catch(reject);
                };

                this.synthesis!.speak(utterance);
            });
        }

        // 2. Fallback to Google TTS (Online)
        // This ensures Punjabi and other languages work even if not installed on device
        console.log(`🌐 Using Google TTS fallback for ${languageCode}`);
        // Ensure we pass the 2-letter code for Google (e.g. 'pa' not 'pa-IN')
        const shortLang = languageCode.split('-')[0];
        return this.playGoogleTTS(text, shortLang, sessionId);
    }

    private async playGoogleTTS(text: string, lang: string, sessionId: number): Promise<void> {
        // limit is roughly 200 chars for this free API
        const MAX_LENGTH = 180;

        // 1. Clean the text (Remove markdown, sanitize symbols)
        const cleanedText = this.cleanText(text, lang);

        // 2. Split text into chunks that respect sentence boundaries
        const chunks = this.chunkText(cleanedText, MAX_LENGTH);

        console.log(`🧵 Split text into ${chunks.length} chunks for ${lang} (Session: ${sessionId})`);

        for (const chunk of chunks) {
            // Stop if session is no longer current or stop was requested
            if (this.stopRequested || sessionId !== this.currentSpeechSessionId) {
                console.log(`🛑 Session ${sessionId} interrupted`);
                break;
            }
            await this.playAudioChunk(chunk, lang);
        }
    }

    private cleanText(text: string, lang: string): string {
        let clean = text
            // Remove Markdown
            .replace(/\*\*/g, '')
            .replace(/__/g, '')
            .replace(/#/g, '')
            .replace(/`/g, '')
            .replace(/\[|\]/g, '')
            .replace(/\(|\)/g, ', ') // Replace parens with comma-pause
            // Common symbols to words
            .replace(/%/g, ' percent')
            .replace(/\+/g, ' plus ');

        // Language specific symbol/number overrides
        if (lang === 'pa') {
            clean = clean.replace(/₹/g, ' ਰੁਪਏ '); // Rupees in Punjabi
            // Sometimes the API fails on digits in Punjabi context, let's map common ones if they are isolated
            // Only if they are not part of larger numbers
            clean = clean
                .replace(/(\d+)\s*%/g, '$1 percent')
                .replace(/(\d+)\s*kg/gi, '$1 kilogram')
                .replace(/(\d+)\s*ml/gi, '$1 milliliter');
        } else if (lang === 'hi') {
            clean = clean.replace(/₹/g, ' रुपये '); // Rupees in Hindi
        } else {
            clean = clean.replace(/₹/g, ' Rupees ');
        }

        return clean.trim();
    }

    private chunkText(text: string, maxLength: number): string[] {
        const chunks: string[] = [];
        // Support Punjabi '|' (Danda) and English delimiters
        const sentences = text.match(/[^.!?।]+[.!?।]+|[^.!?।]+$/g) || [text];

        let currentChunk = '';

        for (const sentence of sentences) {
            if ((currentChunk + sentence).length <= maxLength) {
                currentChunk += sentence;
            } else {
                if (currentChunk) chunks.push(currentChunk.trim());
                currentChunk = sentence;
            }
        }
        if (currentChunk) chunks.push(currentChunk.trim());

        return chunks;
    }

    /**
     * Unlock audio context (Call this inside a user click handler)
     */
    async unlock(): Promise<void> {
        console.log("🔓 Unlocking Audio Context...");
        if (this.synthesis) {
            // Prime synthesis
            const ut = new SpeechSynthesisUtterance("");
            this.synthesis.speak(ut);
        }

        // Prime HTML5 Audio
        try {
            const silentAudio = new Audio();
            // Tiny silent mp3 data URI
            silentAudio.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
            await silentAudio.play();
            console.log("✅ Audio Context Unlocked");
        } catch (e) {
            console.warn("⚠️ Audio unlock failed (may already be unlocked):", e);
        }
    }

    private playAudioChunk(text: string, lang: string): Promise<void> {
        return new Promise((resolve, reject) => {
            if (!text.trim()) {
                resolve();
                return;
            }

            console.log(`🔊 Playing TTS chunk (${lang}): "${text.substring(0, 20)}..."`);

            const encodedText = encodeURIComponent(text);

            // Use 127.0.0.1 to avoid localhost naming issues in some browsers
            const url = `http://127.0.0.1:8001/tts?text=${encodedText}&lang=${lang}`;

            const audio = new Audio();
            audio.crossOrigin = "anonymous"; // Enable CORS
            audio.src = url;

            // Safety timeout: if a chunk takes more than 15s, just skip to next
            const timeout = setTimeout(() => {
                console.warn("⚠️ Chunk playback timed out, skipping...");
                resolve();
            }, 15000);

            // Critical: Handle playback promises to catch "Autoplay prevented" errors
            audio.onended = () => {
                clearTimeout(timeout);
                console.log("✅ Chunk finished");
                resolve();
            };
            audio.onerror = (e) => {
                clearTimeout(timeout);
                console.error('❌ Google TTS Chunk error. Check if backend is running on port 8001:', e);
                // Try fallback to localhost if 127.0.0.1 fails
                if (url.includes('127.0.0.1')) {
                    const fallbackUrl = url.replace('127.0.0.1', 'localhost');
                    console.log('🔄 Trying localhost fallback...');
                    const fallbackAudio = new Audio(fallbackUrl);
                    fallbackAudio.onended = () => resolve();
                    fallbackAudio.onerror = () => resolve();
                    fallbackAudio.play().catch(() => resolve());
                } else {
                    resolve();
                }
            };

            this.currentAudio = audio;
            const playPromise = audio.play();
            if (playPromise !== undefined) {
                playPromise.catch((e) => {
                    console.error("❌ Audio Playback failed/blocked:", e.name, e.message);
                    if (e.name === 'NotAllowedError') {
                        console.error("🚨 AUTOPLAY BLOCKED! You MUST call voiceService.unlock() inside a user click handler (like the Mic button click).");
                    }
                    resolve();
                });
            }
        });
    }

    /**
     * Stop speaking
     */
    stopSpeaking(): void {
        this.stopRequested = true;

        if (this.synthesis) {
            this.synthesis.cancel();
        }

        if (this.currentAudio) {
            this.currentAudio.pause();
            this.currentAudio.src = "";
            this.currentAudio = null;
        }
    }

    /**
     * Get available voices
     */
    getAvailableVoices(): SpeechSynthesisVoice[] {
        if (!this.synthesis) return [];
        return this.synthesis.getVoices();
    }

    /**
     * Convert language code to speech API format
     */
    private getLanguageCode(language: string): string {
        const languageMap: Record<string, string> = {
            'en': 'en-IN',
            'hi': 'hi-IN',
            'ta': 'ta-IN',
            'te': 'te-IN',
            'kn': 'kn-IN',
            'mr': 'mr-IN',
            'bn': 'bn-IN',
            'pa': 'pa-IN',
        };

        return languageMap[language] || language;
    }

    /**
     * Request microphone permission
     */
    async requestPermission(): Promise<boolean> {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop());
            return true;
        } catch (error) {
            console.error('Microphone permission denied:', error);
            return false;
        }
    }

    /**
     * Check if currently listening
     */
    getIsListening(): boolean {
        return this.isListening;
    }

    /**
     * Check if a voice exists for the given language
     */
    hasVoiceForLanguage(language: string): boolean {
        if (!this.synthesis) return false;
        const voices = this.synthesis.getVoices();
        const languageCode = this.getLanguageCode(language);
        if (!languageCode) return false;

        const codePrefix = languageCode.split('-')[0];
        return voices.some(v => v.lang.startsWith(codePrefix));
    }
}

// Export singleton instance
export const voiceService = new VoiceService();
