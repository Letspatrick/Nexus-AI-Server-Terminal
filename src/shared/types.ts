// Server and SSH Types
export interface ServerProfile {
    id: string;
    name: string;
    hostname: string;
    port: number;
    username: string;
    authType: 'password' | 'key';
    // Password and key are stored encrypted, not here
}

export interface SSHCredentials {
    password?: string;
    privateKey?: string;
    passphrase?: string;
}

export interface ServerConnection {
    serverId: string;
    status: 'disconnected' | 'connecting' | 'connected' | 'error';
    error?: string;
}

// Terminal Types
export interface TerminalSession {
    id: string;
    serverId?: string; // undefined for local terminal
    type: 'local' | 'ssh';
}

// Chat and AI Types
export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: number;
    commands?: ParsedCommand[];
    isStreaming?: boolean;
}

export interface ParsedCommand {
    id: string;
    command: string;
    description?: string;
    status: 'pending' | 'executing' | 'success' | 'error';
    output?: string;
}

// Website Builder Types
export interface BuilderProject {
    id: string;
    name: string;
    description: string;
    targetServer?: string;
    targetPath?: string;
    port?: number;
    assets: BuilderAsset[];
    generatedFiles?: GeneratedFile[];
    status: 'draft' | 'generating' | 'uploading' | 'deployed' | 'error';
    deployedUrl?: string;
}

export interface BuilderAsset {
    id: string;
    name: string;
    type: 'image' | 'file';
    path: string;
    size: number;
}

export interface GeneratedFile {
    path: string;
    content: string;
    type: 'html' | 'css' | 'js' | 'other';
}

// Settings Types
export interface AppSettings {
    geminiApiKey?: string;
    terminalFontSize: number;
    terminalTheme: 'dark' | 'light' | 'cyber';
    defaultDockerImage: string;
    defaultShell: 'powershell' | 'cmd' | 'wsl';
}

// IPC Channel Types
export type IPCChannels = {
    // SSH
    'ssh:connect': { serverId: string; credentials: SSHCredentials };
    'ssh:disconnect': { serverId: string };
    'ssh:execute': { serverId: string; command: string };
    'ssh:status': { serverId: string };

    // Terminal
    'terminal:spawn': { sessionId: string; shell?: string };
    'terminal:write': { sessionId: string; data: string };
    'terminal:resize': { sessionId: string; cols: number; rows: number };
    'terminal:kill': { sessionId: string };

    // SFTP
    'sftp:upload': { serverId: string; localPath: string; remotePath: string };
    'sftp:uploadContent': { serverId: string; content: string; remotePath: string };
    'sftp:mkdir': { serverId: string; remotePath: string };

    // Gemini
    'gemini:chat': { messages: ChatMessage[]; systemPrompt?: string };
    'gemini:stream': { messages: ChatMessage[]; systemPrompt?: string };

    // Storage
    'storage:getServers': void;
    'storage:saveServer': { server: ServerProfile; credentials: SSHCredentials };
    'storage:deleteServer': { serverId: string };
    'storage:getCredentials': { serverId: string };
    'storage:getSettings': void;
    'storage:saveSettings': { settings: Partial<AppSettings> };
};
