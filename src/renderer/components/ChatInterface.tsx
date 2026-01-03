import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Loader2, Bot, User, Sparkles } from 'lucide-react';
import { useChatStore } from '../stores/chatStore';
import { useServerStore } from '../stores/serverStore';
import CommandBlock from './CommandBlock';
import type { ChatMessage, ParsedCommand } from '../../shared/types';
// Types are declared in types/electron.d.ts

export default function ChatInterface() {
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const {
        messages,
        addMessage,
        isStreaming,
        setStreaming,
        streamingContent,
        appendStreamingContent,
        clearStreamingContent,
        pendingCommands,
        setPendingCommands,
        updateCommandStatus,
    } = useChatStore();
    const { activeServerId } = useServerStore();

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, streamingContent]);

    const parseCommands = (content: string): ParsedCommand[] => {
        const jsonMatch = content.match(/```json\s*([\s\S]*?)\s*```/);
        if (!jsonMatch) return [];

        try {
            const parsed = JSON.parse(jsonMatch[1]);
            if (parsed.commands && Array.isArray(parsed.commands)) {
                return parsed.commands.map((cmd: { command: string; description?: string }, idx: number) => ({
                    id: `cmd-${Date.now()}-${idx}`,
                    command: cmd.command,
                    description: cmd.description,
                    status: 'pending' as const,
                }));
            }
        } catch {
            // Failed to parse
        }

        return [];
    };

    const handleSend = async () => {
        if (!input.trim() || isStreaming) return;

        const userMessage: ChatMessage = {
            id: `msg-${Date.now()}`,
            role: 'user',
            content: input.trim(),
            timestamp: Date.now(),
        };

        addMessage(userMessage);
        setInput('');
        setStreaming(true);
        clearStreamingContent();

        // Set up stream listeners
        const unsubChunk = window.electronAPI.gemini.onChunk(({ content }) => {
            appendStreamingContent(content);
        });

        const unsubDone = window.electronAPI.gemini.onDone(() => {
            const finalContent = useChatStore.getState().streamingContent;
            const commands = parseCommands(finalContent);

            const assistantMessage: ChatMessage = {
                id: `msg-${Date.now()}`,
                role: 'assistant',
                content: finalContent,
                timestamp: Date.now(),
                commands,
            };

            addMessage(assistantMessage);
            if (commands.length > 0) {
                setPendingCommands(commands);
            }
            clearStreamingContent();
            setStreaming(false);
            unsubChunk();
            unsubDone();
        });

        // Start streaming
        const allMessages = [...messages, userMessage];
        window.electronAPI.gemini.streamChat(allMessages);
    };

    const handleExecuteCommand = async (command: ParsedCommand) => {
        console.log('[ChatInterface] Execute command:', command.command);
        console.log('[ChatInterface] Active server ID:', activeServerId);

        if (!activeServerId) {
            console.log('[ChatInterface] No server connected!');
            updateCommandStatus(command.id, 'error', 'No server connected');
            return;
        }

        updateCommandStatus(command.id, 'executing');

        try {
            console.log('[ChatInterface] Sending command to shell...');
            // Add newline to execute the command
            const commandString = command.command + '\n';
            const result = await window.electronAPI.ssh.writeShell(activeServerId, commandString);
            console.log('[ChatInterface] Write result:', result);

            if (result.success) {
                // We don't get output here (it goes to the shell stream), so we just mark as success
                updateCommandStatus(command.id, 'success', 'Sent to terminal');
            } else {
                updateCommandStatus(command.id, 'error', 'Failed to write to shell');
            }
        } catch (err) {
            console.error('[ChatInterface] Execute error:', err);
            updateCommandStatus(command.id, 'error', (err as Error).message);
        }
    };

    const renderMessage = (message: ChatMessage) => {
        const isUser = message.role === 'user';

        return (
            <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
            >
                {/* Avatar */}
                <div className={`
          w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0
          ${isUser
                        ? 'bg-gradient-to-br from-nexus-secondary to-nexus-accent'
                        : 'bg-gradient-to-br from-nexus-primary to-cyan-500'
                    }
        `}>
                    {isUser ? <User className="w-5 h-5 text-white" /> : <Bot className="w-5 h-5 text-nexus-bg" />}
                </div>

                {/* Message bubble */}
                <div className={`
          max-w-[80%] rounded-2xl px-4 py-3
          ${isUser
                        ? 'bg-nexus-secondary/20 border border-nexus-secondary/30'
                        : 'bg-nexus-card border border-nexus-border/30'
                    }
        `}>
                    <div className="text-nexus-text whitespace-pre-wrap break-words">
                        {renderMessageContent(message.content)}
                    </div>

                    {/* Command blocks */}
                    {message.commands && message.commands.length > 0 && (
                        <div className="mt-3 space-y-2">
                            {message.commands.map((cmd) => (
                                <CommandBlock
                                    key={cmd.id}
                                    command={cmd}
                                    onExecute={() => handleExecuteCommand(cmd)}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </motion.div>
        );
    };

    const renderMessageContent = (content: string) => {
        // Remove the JSON code block from display since we show it as CommandBlock
        const withoutJson = content.replace(/```json\s*[\s\S]*?\s*```/g, '');

        // Handle other code blocks
        const parts = withoutJson.split(/(```\w*\s*[\s\S]*?\s*```)/g);

        return parts.map((part, idx) => {
            if (part.startsWith('```')) {
                const match = part.match(/```(\w*)\s*([\s\S]*?)\s*```/);
                if (match) {
                    return (
                        <pre key={idx} className="code-block mt-2 mb-2">
                            <code>{match[2].trim()}</code>
                        </pre>
                    );
                }
            }
            return <span key={idx}>{part}</span>;
        });
    };

    return (
        <div className="flex flex-col h-full bg-nexus-surface/30 rounded-xl border border-nexus-border/30">
            {/* Header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-nexus-border/30">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-nexus-primary to-nexus-accent 
                      flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-nexus-bg" />
                </div>
                <div>
                    <h3 className="font-semibold text-nexus-text">AI Assistant</h3>
                    <p className="text-xs text-nexus-muted">Powered by Gemini</p>
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 && !isStreaming && (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <div className="w-16 h-16 rounded-2xl bg-nexus-primary/10 flex items-center justify-center mb-4">
                            <Bot className="w-8 h-8 text-nexus-primary" />
                        </div>
                        <h3 className="text-lg font-semibold text-nexus-text mb-2">
                            How can I help you today?
                        </h3>
                        <p className="text-nexus-muted text-sm max-w-sm">
                            Ask me to install software, configure servers, deploy containers, or generate websites.
                        </p>
                    </div>
                )}

                <AnimatePresence>
                    {messages.map(renderMessage)}
                </AnimatePresence>

                {/* Streaming message */}
                {isStreaming && streamingContent && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex gap-3"
                    >
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-nexus-primary to-cyan-500 
                          flex items-center justify-center flex-shrink-0">
                            <Bot className="w-5 h-5 text-nexus-bg" />
                        </div>
                        <div className="max-w-[80%] rounded-2xl px-4 py-3 bg-nexus-card border border-nexus-border/30">
                            <div className="text-nexus-text whitespace-pre-wrap">
                                {streamingContent}
                                <span className="inline-block w-2 h-4 bg-nexus-primary animate-pulse ml-1" />
                            </div>
                        </div>
                    </motion.div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-nexus-border/30">
                <div className="flex gap-3">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                        placeholder="Ask me to configure your server..."
                        className="input-field flex-1"
                        disabled={isStreaming}
                    />
                    <motion.button
                        onClick={handleSend}
                        disabled={isStreaming || !input.trim()}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {isStreaming ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <Send className="w-5 h-5" />
                        )}
                    </motion.button>
                </div>
            </div>
        </div>
    );
}
