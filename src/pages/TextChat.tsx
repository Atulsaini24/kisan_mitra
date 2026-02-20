import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, Mic, Loader2, Sparkles, FileText, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLanguage } from '@/contexts/LanguageContext';
import { aiService } from '@/services/ai.service';
import { syncService } from '@/services/sync.service';
import type { Message, ConversationContext } from '@/types';

const TextChat = () => {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [currentStreamingMessage, setCurrentStreamingMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [conversationId] = useState(() => crypto.randomUUID());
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

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, currentStreamingMessage]);

  // Load conversation history from IndexedDB
  useEffect(() => {
    loadConversationHistory();
  }, []);

  const loadConversationHistory = async () => {
    // Try to load from cache
    const cached = await syncService.getCachedData(`conversation_${conversationId}`);
    if (cached) {
      setMessages(cached);
    } else {
      // Add welcome message
      setMessages([
        {
          role: 'assistant',
          content: t('chatWelcome') || 'Hello! I am KisanMitra AI, your farming advisor. How can I help you today?',
          timestamp: new Date(),
        },
      ]);
    }
  };

  const handleSend = async () => {
    if (!inputText.trim() || isStreaming) return;

    const userMessage: Message = {
      role: 'user',
      content: inputText,
      timestamp: new Date(),
    };

    // Add user message
    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsStreaming(true);
    setCurrentStreamingMessage('');

    try {
      // Build conversation context
      const context: ConversationContext = {
        conversationId,
        userId: 'anonymous',
        language: language,
        history: messages,
        lastDiagnosis: lastDiagnosis || undefined
      };

      // Stream AI response
      let fullResponse = '';
      for await (const chunk of aiService.streamChat(inputText, context)) {
        fullResponse += chunk;
        setCurrentStreamingMessage(fullResponse);
      }

      // Add complete AI message
      const aiMessage: Message = {
        role: 'assistant',
        content: fullResponse,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, aiMessage]);
      setCurrentStreamingMessage('');

      // Cache conversation
      await syncService.cacheData(`conversation_${conversationId}`, [...messages, userMessage, aiMessage]);

      // Queue for sync if offline
      if (!navigator.onLine) {
        await syncService.addToQueue({
          type: 'chat',
          data: {
            conversationId,
            role: 'user',
            content: inputText,
          },
          timestamp: new Date(),
        });
      }
    } catch (error) {
      console.error('Chat error:', error);

      // Add error message
      const errorMessage: Message = {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again or check your internet connection.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestedQuestions = [
    'How to control pests in rice?',
    'Best time to plant tomatoes?',
    'Signs of nitrogen deficiency?',
    'Organic fertilizer options',
  ];

  const handleSuggestionClick = (question: string) => {
    setInputText(question);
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
              <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                {t('textChat') || 'Text Chat'}
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {navigator.onLine ? 'Online' : 'Offline - Messages queued'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Context Indicator */}
      {lastDiagnosis && messages.length === 0 && (
        <div className="max-w-4xl mx-auto px-4 mt-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-3 flex items-start gap-3">
            <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
                AI has context from your recent scan
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-300">
                Topic: {lastDiagnosis.crop} - {lastDiagnosis.disease} ({lastDiagnosis.confidence.toFixed(0)}%)
              </p>
            </div>
            <button
              onClick={() => setLastDiagnosis(null)}
              className="text-blue-500 hover:text-blue-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="max-w-4xl mx-auto px-4 py-6 pb-32">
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
                <div className="text-sm leading-relaxed whitespace-pre-wrap">
                  {message.content.split(/(\*\*.*?\*\*)/g).map((part, i) =>
                    part.startsWith('**') && part.endsWith('**') ? (
                      <strong key={i}>{part.slice(2, -2)}</strong>
                    ) : (
                      <span key={i}>{part}</span>
                    )
                  )}
                </div>
                <p className={`text-xs mt-1 ${message.role === 'user' ? 'text-green-100' : 'text-gray-400'
                  }`}>
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}

          {/* Streaming message */}
          {isStreaming && currentStreamingMessage && (
            <div className="flex justify-start">
              <div className="max-w-[80%] rounded-2xl px-4 py-3 bg-white dark:bg-gray-800 text-gray-900 dark:text-white shadow-md">
                <div className="text-sm leading-relaxed whitespace-pre-wrap">
                  {currentStreamingMessage.split(/(\*\*.*?\*\*)/g).map((part, i) =>
                    part.startsWith('**') && part.endsWith('**') ? (
                      <strong key={i}>{part.slice(2, -2)}</strong>
                    ) : (
                      <span key={i}>{part}</span>
                    )
                  )}
                </div>
                <div className="flex items-center gap-1 mt-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse delay-75" />
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse delay-150" />
                </div>
              </div>
            </div>
          )}

          {/* Typing indicator */}
          {isStreaming && !currentStreamingMessage && (
            <div className="flex justify-start">
              <div className="bg-white dark:bg-gray-800 rounded-2xl px-4 py-3 shadow-md">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75" />
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150" />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Questions */}
        {messages.length <= 1 && !isStreaming && (
          <div className="mt-6">
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
              Suggested questions:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {suggestedQuestions.map((question, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(question)}
                  className="text-left px-4 py-3 bg-white dark:bg-gray-800 rounded-lg border border-green-200 dark:border-green-800 hover:border-green-400 dark:hover:border-green-600 hover:shadow-md transition-all text-sm"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-gray-900/80 backdrop-blur-lg border-t border-green-200 dark:border-green-800">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-end gap-2">
            <div className="flex-1 relative">
              <Input
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={t('typeMessage') || 'Type your farming question...'}
                disabled={isStreaming}
                className="pr-12 py-6 text-base rounded-full border-green-300 dark:border-green-700 focus:border-green-500 dark:focus:border-green-500"
              />
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-2 top-1/2 -translate-y-1/2 hover:bg-green-100 dark:hover:bg-green-900"
                onClick={() => navigate('/voice')}
              >
                <Mic className="h-5 w-5 text-green-600 dark:text-green-400" />
              </Button>
            </div>
            <Button
              onClick={handleSend}
              disabled={!inputText.trim() || isStreaming}
              size="lg"
              className="rounded-full h-12 w-12 p-0 bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600"
            >
              {isStreaming ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </div>

          {!navigator.onLine && (
            <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 text-center">
              📡 Offline - Your messages will be sent when you're back online
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default TextChat;
