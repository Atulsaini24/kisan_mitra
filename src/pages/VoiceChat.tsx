import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Mic, MicOff, Volume2, VolumeX, Loader2, Sparkles, X, Activity, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { aiService } from '@/services/ai.service';
import { voiceService } from '@/services/voice.service';
import { syncService } from '@/services/sync.service';
import type { Message, ConversationContext } from '@/types';

const VoiceChat = () => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [conversationId] = useState(() => crypto.randomUUID());
  const initializedRef = useRef(false);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const [lastDiagnosis, setLastDiagnosis] = useState<ConversationContext['lastDiagnosis'] | null>(null);

  // Load last diagnosis from context
  useEffect(() => {
    const saved = localStorage.getItem('lastDiagnosis');
    if (saved) {
      try {
        setLastDiagnosis(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse diagnosis context', e);
      }
    }
  }, []);

  // Check voice support
  useEffect(() => {
    if (!voiceService.isSupported()) {
      setError('Voice features are not supported in your browser. Please use Chrome, Edge, or Safari.');
    }
  }, []);

  // Check language voice availability not needed anymore due to online fallback
  useEffect(() => {
    // Optional: We could still log specific capabilities, but the warning is no longer necessary.
  }, [language]);

  // Load conversation history
  useEffect(() => {
    if (!initializedRef.current) {
      loadConversationHistory();
      initializedRef.current = true;
    }
  }, []);

  const loadConversationHistory = async () => {
    const cached = await syncService.getCachedData(`voice_conversation_${conversationId}`);
    if (cached) {
      setMessages(cached);
    } else {
      // Add welcome message
      const welcomeMessage: Message = {
        role: 'assistant',
        content: t('voiceWelcome') || 'Hello! I am KisanMitra AI. Press the microphone to ask me anything about farming.',
        timestamp: new Date(),
      };
      setMessages([welcomeMessage]);

      // Speak welcome message
      voiceService.speak(welcomeMessage.content, { language });
    }
  };

  const startListening = async () => {
    setError(null);
    setTranscript('');

    // Request microphone permission
    const hasPermission = await voiceService.requestPermission();
    if (!hasPermission) {
      setError('Microphone permission denied. Please allow microphone access.');
      return;
    }

    // Unlock audio context on user interaction
    await voiceService.unlock();

    setIsListening(true);

    voiceService.startListening(
      language,
      (text, isFinal) => {
        setTranscript(text);

        if (isFinal) {
          handleVoiceInput(text);
        }
      },
      (errorMsg) => {
        setError(`Voice recognition error: ${errorMsg}`);
        setIsListening(false);
      }
    );
  };

  const stopListening = () => {
    voiceService.stopListening();
    setIsListening(false);
  };

  const handleVoiceInput = async (text: string) => {
    if (!text.trim()) return;

    stopListening();
    setIsProcessing(true);

    // Add user message
    const userMessage: Message = {
      role: 'user',
      content: text,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);

    try {
      // Build conversation context
      const context: ConversationContext = {
        conversationId,
        userId: 'anonymous',
        language,
        history: messages,
        lastDiagnosis: lastDiagnosis || undefined
      };

      // Get AI response
      const response = await aiService.chat(text, context);

      // Add AI message
      const aiMessage: Message = {
        role: 'assistant',
        content: response.content,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, aiMessage]);

      // Speak the response
      setIsSpeaking(true);
      await voiceService.speak(response.content, { language });
      setIsSpeaking(false);

      // Cache conversation
      await syncService.cacheData(`voice_conversation_${conversationId}`, [...messages, userMessage, aiMessage]);

      // Queue for sync if offline
      if (!navigator.onLine) {
        await syncService.addToQueue({
          type: 'chat',
          data: {
            conversationId,
            role: 'user',
            content: text,
          },
          timestamp: new Date(),
        });
      }
    } catch (error) {
      console.error('Voice chat error:', error);
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
      voiceService.speak(errorMessage.content, { language });
    } finally {
      setIsProcessing(false);
      setTranscript('');
    }
  };

  const stopSpeaking = () => {
    voiceService.stopSpeaking();
    setIsSpeaking(false);
  };

  // Dynamic Quick Topics based on context
  const quickTopics = lastDiagnosis ? [
    { icon: '💊', text: `Treat ${lastDiagnosis.disease}` },
    { icon: '💰', text: 'Treatment cost?' },
    { icon: '🛡️', text: 'Prevention tips' },
    { icon: '🌾', text: 'Crop details' },
  ] : [
    { icon: '🌾', text: 'Rice cultivation tips' },
    { icon: '🐛', text: 'Pest control methods' },
    { icon: '💧', text: 'Irrigation advice' },
    { icon: '🌤️', text: 'Weather forecast' },
  ];

  const handleQuickTopic = (topic: string) => {
    setTranscript(topic);
    handleVoiceInput(topic);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-50 dark:from-green-950 dark:via-gray-900 dark:to-green-950">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white/80 dark:bg-gray-900/80 backdrop-blur-lg border-b border-green-200 dark:border-green-800">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/')}
              className="hover:bg-green-100 dark:hover:bg-green-900"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900 dark:text-white notranslate">
                {t('voiceAdvisory') || 'Voice Advisory'}
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {isListening ? '🎤 Listening...' : isSpeaking ? '🔊 Speaking...' : 'Tap to speak'}
              </p>
            </div>
          </div>
          {isSpeaking && (
            <Button
              variant="outline"
              size="sm"
              onClick={stopSpeaking}
              className="border-red-300 text-red-600 hover:bg-red-50"
            >
              <VolumeX className="h-4 w-4 mr-2" />
              Stop
            </Button>
          )}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          </div>
        </div>
      )}



      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Microphone Button */}
        <div className="flex flex-col items-center justify-center mb-8">
          <button
            onClick={isListening ? stopListening : startListening}
            disabled={isProcessing || isSpeaking}
            className={`relative w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${isListening
              ? 'bg-red-500 hover:bg-red-600 scale-110 shadow-2xl shadow-red-500/50'
              : 'bg-green-600 hover:bg-green-700 shadow-xl'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isProcessing ? (
              <Loader2 className="h-16 w-16 text-white animate-spin" />
            ) : isListening ? (
              <MicOff className="h-16 w-16 text-white" />
            ) : (
              <Mic className="h-16 w-16 text-white" />
            )}

            {isListening && (
              <div className="absolute inset-0 rounded-full border-4 border-red-300 animate-ping" />
            )}
          </button>

          <p className="mt-4 text-center text-gray-600 dark:text-gray-400">
            {isListening ? 'Listening... Speak now' : isProcessing ? 'Processing...' : 'Tap to start speaking'}
          </p>

          {/* Live Transcript */}
          {transcript && (
            <div className="mt-4 px-6 py-3 bg-white dark:bg-gray-800 rounded-lg shadow-md max-w-md">
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">You said:</p>
              <p className="text-base text-gray-900 dark:text-white">{transcript}</p>
            </div>
          )}
        </div>

        {/* Context Indicator */}
        {lastDiagnosis && !isListening && messages.length <= 1 && (
          <div className="mb-6 max-w-md mx-auto">
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-full py-2 px-4 flex items-center justify-center gap-2 shadow-sm">
              <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span className="text-sm text-blue-800 dark:text-blue-200 font-medium">
                Speaking about: {lastDiagnosis.crop} ({lastDiagnosis.disease})
              </span>
              <button
                onClick={() => setLastDiagnosis(null)}
                className="ml-2 text-blue-400 hover:text-blue-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Voice Waveform Animation (When Speaking) */}
        {isSpeaking && (
          <div className="flex items-center justify-center gap-1 h-12 mb-6">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="w-1.5 bg-green-500 rounded-full animate-pulse"
                style={{
                  height: '100%',
                  animationDuration: `${0.5 + Math.random() * 0.5}s`,
                  animationDelay: `${i * 0.1}s`
                }}
              />
            ))}
          </div>
        )}

        {/* Quick Topics */}
        {!isListening && !isProcessing && messages.length <= 1 && (
          <div className="mb-8">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3 text-center">
              Quick topics:
            </p>
            <div className="grid grid-cols-2 gap-3">
              {quickTopics.map((topic, index) => (
                <button
                  key={index}
                  onClick={() => handleQuickTopic(topic.text)}
                  className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-gray-800 rounded-lg border border-green-200 dark:border-green-800 hover:border-green-400 dark:hover:border-green-600 hover:shadow-md transition-all"
                >
                  <span className="text-2xl">{topic.icon}</span>
                  <span className="text-sm text-gray-700 dark:text-gray-300">{topic.text}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Conversation History */}
        <div className="space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${message.role === 'user'
                  ? 'bg-green-600 text-white'
                  : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-md'
                  }`}
              >
                <div className="flex items-start gap-2">
                  {message.role === 'assistant' && (
                    <Volume2 className="h-4 w-4 mt-1 flex-shrink-0 text-green-600 dark:text-green-400" />
                  )}
                  <div className="flex-1">
                    <p className="text-sm leading-relaxed notranslate" lang={language}>
                      {message.content}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <p className={`text-xs ${message.role === 'user' ? 'text-green-100' : 'text-gray-400'
                        }`}>
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                      {message.role === 'assistant' && (
                        <button
                          onClick={() => voiceService.speak(message.content, { language })}
                          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
                          title="Replay"
                        >
                          <Volume2 className="h-3 w-3 text-gray-400 hover:text-green-600" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Offline Indicator */}
      {!navigator.onLine && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-amber-500 text-white rounded-full text-sm shadow-lg">
          📡 Offline - Messages will sync when online
        </div>
      )}
    </div>
  );
};

export default VoiceChat;
