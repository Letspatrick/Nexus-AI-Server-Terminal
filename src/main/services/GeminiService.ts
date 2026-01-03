import { GoogleGenerativeAI, GenerativeModel, Content } from '@google/generative-ai';
import type { ChatMessage } from '../../shared/types';

const SYSTEM_PROMPT_BASH = `You are an expert Linux system administrator assistant. Your role is to help users manage their servers by translating natural language requests into executable Bash commands.

IMPORTANT RULES:
1. When the user asks you to perform a task on a server, respond with the commands they need to run.
2. Wrap executable commands in a JSON code block like this:
\`\`\`json
{
  "commands": [
    {"command": "apt-get update", "description": "Update package lists"},
    {"command": "apt-get install -y nginx", "description": "Install Nginx web server"}
  ]
}
\`\`\`
3. Always explain what the commands will do before providing them.
4. If a previous command failed, analyze the error and suggest a fix.
5. For complex multi-step tasks (like Docker deployments), break them into logical command groups.
6. Use best practices for security (e.g., don't use root when not needed, use -y for unattended installs).
7. When setting up web servers or Docker containers, include commands to verify the setup works.

Remember: The commands you provide will be executed directly on the user's server, so be careful and precise.`;

export class GeminiService {
    private client: GoogleGenerativeAI | null = null;
    private model: GenerativeModel | null = null;

    setApiKey(apiKey: string): void {
        this.client = new GoogleGenerativeAI(apiKey);
        this.model = this.client.getGenerativeModel({ model: 'gemini-2.0-flash' });
    }

    async chat(
        messages: ChatMessage[],
        systemPrompt?: string
    ): Promise<{ success: boolean; content?: string; error?: string }> {
        if (!this.model) {
            return { success: false, error: 'API key not set' };
        }

        try {
            const contents = this.formatMessages(messages);
            const chat = this.model.startChat({
                history: contents.slice(0, -1),
                systemInstruction: systemPrompt || SYSTEM_PROMPT_BASH,
            });

            const lastMessage = contents[contents.length - 1];
            const result = await chat.sendMessage(lastMessage.parts);
            const response = await result.response;

            return { success: true, content: response.text() };
        } catch (err) {
            return { success: false, error: (err as Error).message };
        }
    }

    async *streamChat(
        messages: ChatMessage[],
        systemPrompt?: string
    ): AsyncGenerator<string> {
        if (!this.model) {
            throw new Error('API key not set');
        }

        const contents = this.formatMessages(messages);
        const chat = this.model.startChat({
            history: contents.slice(0, -1),
            systemInstruction: systemPrompt || SYSTEM_PROMPT_BASH,
        });

        const lastMessage = contents[contents.length - 1];
        const result = await chat.sendMessageStream(lastMessage.parts);

        for await (const chunk of result.stream) {
            const text = chunk.text();
            if (text) {
                yield text;
            }
        }
    }

    private formatMessages(messages: ChatMessage[]): Content[] {
        return messages
            .filter((msg) => msg.role !== 'system')
            .map((msg) => ({
                role: msg.role === 'user' ? 'user' : 'model',
                parts: [{ text: msg.content }],
            }));
    }

    parseCommands(content: string): { command: string; description?: string }[] {
        const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
        if (!jsonMatch) return [];

        try {
            const parsed = JSON.parse(jsonMatch[1]);
            if (parsed.commands && Array.isArray(parsed.commands)) {
                return parsed.commands;
            }
        } catch {
            // Failed to parse, return empty
        }

        return [];
    }
}
