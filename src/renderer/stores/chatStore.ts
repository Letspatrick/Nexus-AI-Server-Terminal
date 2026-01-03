import { create } from 'zustand';
import type { ChatMessage, ParsedCommand } from '../../shared/types';

interface ChatState {
    messages: ChatMessage[];
    isStreaming: boolean;
    streamingContent: string;
    pendingCommands: ParsedCommand[];

    // Actions
    addMessage: (message: ChatMessage) => void;
    updateMessage: (id: string, updates: Partial<ChatMessage>) => void;
    clearMessages: () => void;
    setStreaming: (streaming: boolean) => void;
    appendStreamingContent: (content: string) => void;
    clearStreamingContent: () => void;
    setPendingCommands: (commands: ParsedCommand[]) => void;
    updateCommandStatus: (commandId: string, status: ParsedCommand['status'], output?: string) => void;
}

export const useChatStore = create<ChatState>((set) => ({
    messages: [],
    isStreaming: false,
    streamingContent: '',
    pendingCommands: [],

    addMessage: (message) =>
        set((state) => ({ messages: [...state.messages, message] })),

    updateMessage: (id, updates) =>
        set((state) => ({
            messages: state.messages.map((msg) =>
                msg.id === id ? { ...msg, ...updates } : msg
            ),
        })),

    clearMessages: () => set({ messages: [], pendingCommands: [] }),

    setStreaming: (streaming) => set({ isStreaming: streaming }),

    appendStreamingContent: (content) =>
        set((state) => ({ streamingContent: state.streamingContent + content })),

    clearStreamingContent: () => set({ streamingContent: '' }),

    setPendingCommands: (commands) => set({ pendingCommands: commands }),

    updateCommandStatus: (commandId, status, output) =>
        set((state) => ({
            pendingCommands: state.pendingCommands.map((cmd) =>
                cmd.id === commandId ? { ...cmd, status, output } : cmd
            ),
        })),
}));
