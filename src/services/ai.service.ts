import type { ConversationContext, AIResponse, Message } from '@/types';

const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY;
const API_ENDPOINT = 'https://api.openai.com/v1/chat/completions';

// System prompt for agricultural AI
const SYSTEM_PROMPT = `You are KisanMitra AI, an expert agricultural advisor for Indian farmers. Your role is to provide:
- Accurate, scientifically-backed farming advice
- Practical solutions tailored to Indian agriculture
- Region-specific recommendations
- Cost-effective and sustainable practices
- Clear explanations in simple language

Guidelines:
1. Always consider the farmer's location, crop type, and season
2. Provide actionable steps, not just theory
3. Mention both traditional and modern methods
4. Include approximate costs when suggesting inputs
5. Warn about common mistakes and risks
6. Be empathetic and encouraging
7. If unsure, recommend consulting local agricultural extension officers

Remember: Farmers may have limited resources. Prioritize affordable, accessible solutions.`;

export class AIService {
    private apiKey: string;

    constructor(apiKey?: string) {
        this.apiKey = apiKey || OPENAI_API_KEY || '';
        if (!this.apiKey) {
            console.warn('OpenAI API key not configured. AI features will use fallback responses.');
        }
    }

    /**
     * Stream chat responses from AI
     */
    async *streamChat(
        message: string,
        context: ConversationContext
    ): AsyncGenerator<string, void, unknown> {
        if (!this.apiKey) {
            yield* this.fallbackResponse(message);
            return;
        }

        try {
            const messages = this.buildMessages(message, context);

            const response = await fetch(API_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`,
                },
                body: JSON.stringify({
                    model: 'gpt-4-turbo-preview',
                    messages,
                    temperature: 0.7,
                    max_tokens: 1000,
                    stream: true,
                }),
            });

            if (!response.ok) {
                throw new Error(`API error: ${response.status}`);
            }

            const reader = response.body?.getReader();
            const decoder = new TextDecoder();

            if (!reader) {
                throw new Error('No response body');
            }

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n').filter(line => line.trim() !== '');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        if (data === '[DONE]') continue;

                        try {
                            const parsed = JSON.parse(data);
                            const content = parsed.choices[0]?.delta?.content;
                            if (content) {
                                yield content;
                            }
                        } catch (e) {
                            // Skip invalid JSON
                        }
                    }
                }
            }
        } catch (error) {
            console.error('AI streaming error:', error);
            yield* this.fallbackResponse(message);
        }
    }

    /**
     * Get complete chat response (non-streaming)
     */
    async chat(message: string, context: ConversationContext): Promise<AIResponse> {
        let fullResponse = '';

        for await (const chunk of this.streamChat(message, context)) {
            fullResponse += chunk;
        }

        return {
            content: fullResponse,
            confidence: 0.85,
            suggestions: this.generateSuggestions(message, context),
        };
    }

    /**
     * Build message array for API
     */
    private buildMessages(message: string, context: ConversationContext): any[] {
        const messages: any[] = [
            { role: 'system', content: SYSTEM_PROMPT },
        ];

        // Add crop context if available
        if (context.cropContext) {
            const contextMsg = `Current context: The farmer is growing ${context.cropContext.cropType} at ${context.cropContext.growthStage} stage in ${context.cropContext.location.lat.toFixed(2)}, ${context.cropContext.location.lng.toFixed(2)}.`;
            messages.push({ role: 'system', content: contextMsg });
        }

        // Add last diagnosis context if available
        if (context.lastDiagnosis) {
            const diagnosisDate = new Date(context.lastDiagnosis.timestamp).toLocaleDateString();
            const diagnosisMsg = `Recent Activity: On ${diagnosisDate}, the farmer scanned a ${context.lastDiagnosis.crop} crop which was diagnosed with ${context.lastDiagnosis.disease} (${context.lastDiagnosis.confidence}% confidence, ${context.lastDiagnosis.severity} severity). Use this context if the user asks about 'this disease' or 'the scan'.`;
            messages.push({ role: 'system', content: diagnosisMsg });
        }

        // Add language instruction
        if (context.language && context.language !== 'en') {
            const langNameMap: Record<string, string> = {
                'hi': 'Hindi',
                'ta': 'Tamil',
                'te': 'Telugu',
                'kn': 'Kannada',
                'mr': 'Marathi',
                'bn': 'Bengali',
                'pa': 'Punjabi'
            };
            const langName = langNameMap[context.language] || context.language;

            const langInstruction = `IMPORTANT: The user prefers ${langName} (${context.language}). You MUST reply in ${langName} language (using ${langName} script) only. Do NOT reply in English.`;
            messages.push({ role: 'system', content: langInstruction });
        }

        // Add conversation history (last 10 messages for context)
        const recentHistory = context.history.slice(-10);
        messages.push(...recentHistory.map(msg => ({
            role: msg.role,
            content: msg.content,
        })));

        // Add current message
        messages.push({ role: 'user', content: message });

        return messages;
    }

    /**
     * Generate follow-up suggestions
     */
    private generateSuggestions(message: string, context: ConversationContext): string[] {
        const suggestions: string[] = [];
        const lowerMessage = message.toLowerCase();

        if (lowerMessage.includes('pest') || lowerMessage.includes('insect')) {
            suggestions.push('How to identify pest damage?');
            suggestions.push('Organic pest control methods');
        }

        if (lowerMessage.includes('disease') || lowerMessage.includes('fungus')) {
            suggestions.push('Prevention tips for this disease');
            suggestions.push('Best fungicides available');
        }

        if (lowerMessage.includes('fertilizer') || lowerMessage.includes('nutrient')) {
            suggestions.push('Soil testing importance');
            suggestions.push('Organic fertilizer options');
        }

        if (lowerMessage.includes('water') || lowerMessage.includes('irrigation')) {
            suggestions.push('Drip irrigation setup');
            suggestions.push('Water conservation techniques');
        }

        // Default suggestions
        if (suggestions.length === 0) {
            suggestions.push('Tell me more about this');
            suggestions.push('What are the costs involved?');
            suggestions.push('Any government schemes for this?');
        }

        return suggestions.slice(0, 3);
    }

    /**
     * Fallback responses when API is unavailable
     */
    private async *fallbackResponse(message: string): AsyncGenerator<string, void, unknown> {
        const responses = [
            "Thank you for your question about farming. ",
            "Based on common agricultural practices, I recommend ",
            "consulting with your local agricultural extension officer for specific guidance. ",
            "In the meantime, ensure proper crop monitoring and maintain good field hygiene. ",
            "Would you like information on any specific aspect of crop management?"
        ];

        for (const chunk of responses) {
            yield chunk;
            await new Promise(resolve => setTimeout(resolve, 50));
        }
    }

    /**
     * Translate text to target language
     */
    async translate(text: string, targetLanguage: string): Promise<string> {
        if (!this.apiKey) {
            return text; // Return original if no API key
        }

        try {
            const response = await fetch(API_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`,
                },
                body: JSON.stringify({
                    model: 'gpt-4-turbo-preview',
                    messages: [
                        {
                            role: 'system',
                            content: `You are a translator. Translate the following text to ${targetLanguage}. Maintain the meaning and context. Only return the translation, nothing else.`,
                        },
                        {
                            role: 'user',
                            content: text,
                        },
                    ],
                    temperature: 0.3,
                    max_tokens: 500,
                }),
            });

            const data = await response.json();
            return data.choices[0]?.message?.content || text;
        } catch (error) {
            console.error('Translation error:', error);
            return text;
        }
    }
}

// Export singleton instance
export const aiService = new AIService();
