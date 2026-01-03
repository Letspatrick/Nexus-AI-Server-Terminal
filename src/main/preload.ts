import { contextBridge, ipcRenderer } from 'electron';
import type { ServerProfile, SSHCredentials, ChatMessage, AppSettings } from '../shared/types';

// Expose protected methods to renderer through contextBridge
contextBridge.exposeInMainWorld('electronAPI', {
    // SSH
    ssh: {
        connect: (serverId: string, profile: ServerProfile, credentials: SSHCredentials) =>
            ipcRenderer.invoke('ssh:connect', { serverId, profile, credentials }),
        disconnect: (serverId: string) =>
            ipcRenderer.invoke('ssh:disconnect', { serverId }),
        execute: (serverId: string, command: string) =>
            ipcRenderer.invoke('ssh:execute', { serverId, command }),
        getStatus: (serverId: string) =>
            ipcRenderer.invoke('ssh:status', { serverId }),
        startShell: (serverId: string) =>
            ipcRenderer.invoke('ssh:startShell', { serverId }),
        writeShell: (serverId: string, data: string) =>
            ipcRenderer.invoke('ssh:writeShell', { serverId, data }),
        resizeShell: (serverId: string, cols: number, rows: number) =>
            ipcRenderer.invoke('ssh:resizeShell', { serverId, cols, rows }),
        onShellData: (callback: (data: { serverId: string; data: string }) => void) => {
            ipcRenderer.on('ssh:shellData', (_, data) => callback(data));
            return () => ipcRenderer.removeAllListeners('ssh:shellData');
        },
        onShellClose: (callback: (data: { serverId: string }) => void) => {
            ipcRenderer.on('ssh:shellClose', (_, data) => callback(data));
            return () => ipcRenderer.removeAllListeners('ssh:shellClose');
        },
    },

    // Terminal
    terminal: {
        spawn: (sessionId: string, shell?: string) =>
            ipcRenderer.invoke('terminal:spawn', { sessionId, shell }),
        write: (sessionId: string, data: string) =>
            ipcRenderer.invoke('terminal:write', { sessionId, data }),
        resize: (sessionId: string, cols: number, rows: number) =>
            ipcRenderer.invoke('terminal:resize', { sessionId, cols, rows }),
        kill: (sessionId: string) =>
            ipcRenderer.invoke('terminal:kill', { sessionId }),
        onData: (callback: (data: { sessionId: string; data: string }) => void) => {
            ipcRenderer.on('terminal:data', (_, data) => callback(data));
            return () => ipcRenderer.removeAllListeners('terminal:data');
        },
        onExit: (callback: (data: { sessionId: string; code: number }) => void) => {
            ipcRenderer.on('terminal:exit', (_, data) => callback(data));
            return () => ipcRenderer.removeAllListeners('terminal:exit');
        },
    },

    // SFTP
    sftp: {
        upload: (serverId: string, localPath: string, remotePath: string) =>
            ipcRenderer.invoke('sftp:upload', { serverId, localPath, remotePath }),
        uploadContent: (serverId: string, content: string, remotePath: string) =>
            ipcRenderer.invoke('sftp:uploadContent', { serverId, content, remotePath }),
        mkdir: (serverId: string, remotePath: string) =>
            ipcRenderer.invoke('sftp:mkdir', { serverId, remotePath }),
    },

    // Gemini AI
    gemini: {
        setApiKey: (apiKey: string) =>
            ipcRenderer.invoke('gemini:setApiKey', { apiKey }),
        chat: (messages: ChatMessage[], systemPrompt?: string) =>
            ipcRenderer.invoke('gemini:chat', { messages, systemPrompt }),
        streamChat: (messages: ChatMessage[], systemPrompt?: string) => {
            ipcRenderer.send('gemini:stream', { messages, systemPrompt });
        },
        onChunk: (callback: (data: { content: string }) => void) => {
            ipcRenderer.on('gemini:chunk', (_, data) => callback(data));
            return () => ipcRenderer.removeAllListeners('gemini:chunk');
        },
        onDone: (callback: () => void) => {
            ipcRenderer.on('gemini:done', () => callback());
            return () => ipcRenderer.removeAllListeners('gemini:done');
        },
    },

    // Storage
    storage: {
        getServers: () => ipcRenderer.invoke('storage:getServers'),
        saveServer: (server: ServerProfile, credentials: SSHCredentials) =>
            ipcRenderer.invoke('storage:saveServer', { server, credentials }),
        deleteServer: (serverId: string) =>
            ipcRenderer.invoke('storage:deleteServer', { serverId }),
        getCredentials: (serverId: string) =>
            ipcRenderer.invoke('storage:getCredentials', { serverId }),
        getSettings: () => ipcRenderer.invoke('storage:getSettings'),
        saveSettings: (settings: Partial<AppSettings>) =>
            ipcRenderer.invoke('storage:saveSettings', { settings }),
    },
});

// Type declarations for renderer
export type ElectronAPI = typeof import('./preload');
