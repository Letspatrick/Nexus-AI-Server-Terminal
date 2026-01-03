import type { ServerProfile, SSHCredentials, AppSettings, ChatMessage } from '../../shared/types';

// Extend the Window interface with our Electron API
declare global {
    interface Window {
        electronAPI: ElectronAPI;
    }
}

export interface ElectronAPI {
    // SSH
    ssh: {
        connect: (serverId: string, profile: ServerProfile, credentials: SSHCredentials) => Promise<{ success: boolean; error?: string }>;
        disconnect: (serverId: string) => Promise<void>;
        execute: (serverId: string, command: string) => Promise<{ success: boolean; output: string; error?: string }>;
        getStatus: (serverId: string) => Promise<{ serverId: string; status: string; error?: string }>;
        startShell: (serverId: string) => Promise<{ success: boolean; error?: string }>;
        writeShell: (serverId: string, data: string) => Promise<{ success: boolean }>;
        resizeShell: (serverId: string, cols: number, rows: number) => Promise<{ success: boolean }>;
        onShellData: (callback: (data: { serverId: string; data: string }) => void) => () => void;
        onShellClose: (callback: (data: { serverId: string }) => void) => () => void;
    };

    // Terminal
    terminal: {
        spawn: (sessionId: string, shell?: string) => Promise<{ success: boolean; error?: string }>;
        write: (sessionId: string, data: string) => Promise<{ success: boolean }>;
        resize: (sessionId: string, cols: number, rows: number) => Promise<{ success: boolean }>;
        kill: (sessionId: string) => Promise<{ success: boolean }>;
        onData: (callback: (data: { sessionId: string; data: string }) => void) => () => void;
        onExit: (callback: (data: { sessionId: string; code: number }) => void) => () => void;
    };

    // SFTP
    sftp: {
        upload: (serverId: string, localPath: string, remotePath: string) => Promise<{ success: boolean; error?: string }>;
        uploadContent: (serverId: string, content: string, remotePath: string) => Promise<{ success: boolean; error?: string }>;
        mkdir: (serverId: string, remotePath: string) => Promise<{ success: boolean; error?: string }>;
    };

    // Gemini AI
    gemini: {
        setApiKey: (apiKey: string) => Promise<{ success: boolean }>;
        chat: (messages: ChatMessage[], systemPrompt?: string) => Promise<{ success: boolean; content?: string; error?: string }>;
        streamChat: (messages: ChatMessage[], systemPrompt?: string) => void;
        onChunk: (callback: (data: { content: string }) => void) => () => void;
        onDone: (callback: () => void) => () => void;
    };

    // Storage
    storage: {
        getServers: () => Promise<ServerProfile[]>;
        saveServer: (server: ServerProfile, credentials: SSHCredentials) => Promise<{ success: boolean }>;
        deleteServer: (serverId: string) => Promise<{ success: boolean }>;
        getCredentials: (serverId: string) => Promise<SSHCredentials | null>;
        getSettings: () => Promise<AppSettings>;
        saveSettings: (settings: Partial<AppSettings>) => Promise<{ success: boolean }>;
    };
}
