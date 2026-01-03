import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { SSHService } from './services/SSHService';
import { TerminalService } from './services/TerminalService';
import { GeminiService } from './services/GeminiService';
import { StorageService } from './services/StorageService';

// Services
const sshService = new SSHService();
const terminalService = new TerminalService();
const geminiService = new GeminiService();
const storageService = new StorageService();

let mainWindow: BrowserWindow | null = null;

const isDev = process.env.NODE_ENV !== 'production' || !app.isPackaged;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        minWidth: 1024,
        minHeight: 700,
        backgroundColor: '#0a0a0f',
        titleBarStyle: 'hidden',
        titleBarOverlay: {
            color: '#0a0a0f',
            symbolColor: '#00f0ff',
            height: 40,
        },
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, 'preload.js'),
        },
    });

    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');
        mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
    }

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

// App lifecycle
app.whenReady().then(() => {
    createWindow();
    registerIPCHandlers();

    // Load Gemini API key from saved settings
    const settings = storageService.getSettings();
    if (settings.geminiApiKey) {
        console.log('[Main] Loading Gemini API key from settings');
        geminiService.setApiKey(settings.geminiApiKey);
    }

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    sshService.disconnectAll();
    terminalService.killAll();
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// IPC Handlers
function registerIPCHandlers() {
    // SSH Handlers
    ipcMain.handle('ssh:connect', async (_, { serverId, profile, credentials }) => {
        return sshService.connect(serverId, profile, credentials);
    });

    ipcMain.handle('ssh:disconnect', async (_, { serverId }) => {
        return sshService.disconnect(serverId);
    });

    ipcMain.handle('ssh:execute', async (_, { serverId, command }) => {
        return sshService.execute(serverId, command);
    });

    ipcMain.handle('ssh:status', async (_, { serverId }) => {
        return sshService.getStatus(serverId);
    });

    // SSH Shell Handlers
    ipcMain.handle('ssh:startShell', async (_, { serverId }) => {
        const onData = (data: string) => {
            mainWindow?.webContents.send('ssh:shellData', { serverId, data });
        };
        const onClose = () => {
            mainWindow?.webContents.send('ssh:shellClose', { serverId });
        };
        return sshService.startShell(serverId, onData, onClose);
    });

    ipcMain.handle('ssh:writeShell', async (_, { serverId, data }) => {
        return sshService.writeToShell(serverId, data);
    });

    ipcMain.handle('ssh:resizeShell', async (_, { serverId, cols, rows }) => {
        return sshService.resizeShell(serverId, cols, rows);
    });
    // Terminal Handlers
    ipcMain.handle('terminal:spawn', async (_, { sessionId, shell }) => {
        const onData = (data: string) => {
            mainWindow?.webContents.send('terminal:data', { sessionId, data });
        };
        const onExit = (code: number) => {
            mainWindow?.webContents.send('terminal:exit', { sessionId, code });
        };
        return terminalService.spawn(sessionId, shell, onData, onExit);
    });

    ipcMain.handle('terminal:write', async (_, { sessionId, data }) => {
        return terminalService.write(sessionId, data);
    });

    ipcMain.handle('terminal:resize', async (_, { sessionId, cols, rows }) => {
        return terminalService.resize(sessionId, cols, rows);
    });

    ipcMain.handle('terminal:kill', async (_, { sessionId }) => {
        return terminalService.kill(sessionId);
    });

    // SFTP Handlers
    ipcMain.handle('sftp:upload', async (_, { serverId, localPath, remotePath }) => {
        return sshService.uploadFile(serverId, localPath, remotePath);
    });

    ipcMain.handle('sftp:uploadContent', async (_, { serverId, content, remotePath }) => {
        return sshService.uploadContent(serverId, content, remotePath);
    });

    ipcMain.handle('sftp:mkdir', async (_, { serverId, remotePath }) => {
        return sshService.mkdir(serverId, remotePath);
    });

    // Gemini Handlers
    ipcMain.handle('gemini:setApiKey', async (_, { apiKey }) => {
        geminiService.setApiKey(apiKey);
        return { success: true };
    });

    ipcMain.handle('gemini:chat', async (_, { messages, systemPrompt }) => {
        return geminiService.chat(messages, systemPrompt);
    });

    ipcMain.on('gemini:stream', async (event, { messages, systemPrompt }) => {
        console.log('[Gemini] Stream request received, messages:', messages.length);
        try {
            const stream = geminiService.streamChat(messages, systemPrompt);
            for await (const chunk of stream) {
                console.log('[Gemini] Chunk:', chunk.substring(0, 50) + '...');
                event.sender.send('gemini:chunk', { content: chunk });
            }
            console.log('[Gemini] Stream complete');
            event.sender.send('gemini:done', {});
        } catch (error) {
            console.error('[Gemini] Stream error:', error);
            event.sender.send('gemini:chunk', { content: `\n\nError: ${(error as Error).message}` });
            event.sender.send('gemini:done', {});
        }
    });

    // Storage Handlers
    ipcMain.handle('storage:getServers', async () => {
        return storageService.getServers();
    });

    ipcMain.handle('storage:saveServer', async (_, { server, credentials }) => {
        return storageService.saveServer(server, credentials);
    });

    ipcMain.handle('storage:deleteServer', async (_, { serverId }) => {
        return storageService.deleteServer(serverId);
    });

    ipcMain.handle('storage:getCredentials', async (_, { serverId }) => {
        return storageService.getCredentials(serverId);
    });

    ipcMain.handle('storage:getSettings', async () => {
        return storageService.getSettings();
    });

    ipcMain.handle('storage:saveSettings', async (_, { settings }) => {
        return storageService.saveSettings(settings);
    });
}
