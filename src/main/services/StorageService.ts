import { safeStorage } from 'electron';
import { app } from 'electron';
import fs from 'fs';
import path from 'path';
import type { ServerProfile, SSHCredentials, AppSettings } from '../../shared/types';

const DATA_FILE = 'nexus-data.json';
const CREDENTIALS_FILE = 'nexus-credentials.enc';

interface StoredData {
    servers: ServerProfile[];
    settings: AppSettings;
}

interface EncryptedCredentials {
    [serverId: string]: {
        password?: string; // Base64 encrypted
        privateKey?: string; // Base64 encrypted
        passphrase?: string; // Base64 encrypted
    };
}

const DEFAULT_SETTINGS: AppSettings = {
    terminalFontSize: 14,
    terminalTheme: 'cyber',
    defaultDockerImage: 'nginx:latest',
    defaultShell: 'powershell',
};

export class StorageService {
    private dataPath: string;
    private credentialsPath: string;
    private data: StoredData;
    private credentials: EncryptedCredentials;

    constructor() {
        const userDataPath = app.getPath('userData');
        this.dataPath = path.join(userDataPath, DATA_FILE);
        this.credentialsPath = path.join(userDataPath, CREDENTIALS_FILE);
        this.data = this.loadData();
        this.credentials = this.loadCredentials();
    }

    private loadData(): StoredData {
        try {
            if (fs.existsSync(this.dataPath)) {
                const raw = fs.readFileSync(this.dataPath, 'utf-8');
                return JSON.parse(raw);
            }
        } catch {
            // Failed to load, use defaults
        }
        return { servers: [], settings: { ...DEFAULT_SETTINGS } };
    }

    private saveData(): void {
        fs.writeFileSync(this.dataPath, JSON.stringify(this.data, null, 2));
    }

    private loadCredentials(): EncryptedCredentials {
        try {
            if (fs.existsSync(this.credentialsPath)) {
                const raw = fs.readFileSync(this.credentialsPath, 'utf-8');
                return JSON.parse(raw);
            }
        } catch {
            // Failed to load, use empty
        }
        return {};
    }

    private saveCredentials(): void {
        fs.writeFileSync(this.credentialsPath, JSON.stringify(this.credentials, null, 2));
    }

    private encrypt(value: string): string {
        if (!safeStorage.isEncryptionAvailable()) {
            // Fallback to base64 if encryption not available
            return Buffer.from(value).toString('base64');
        }
        return safeStorage.encryptString(value).toString('base64');
    }

    private decrypt(encrypted: string): string {
        if (!safeStorage.isEncryptionAvailable()) {
            return Buffer.from(encrypted, 'base64').toString('utf-8');
        }
        const buffer = Buffer.from(encrypted, 'base64');
        return safeStorage.decryptString(buffer);
    }

    // Server Methods
    getServers(): ServerProfile[] {
        return this.data.servers;
    }

    saveServer(server: ServerProfile, credentials: SSHCredentials): { success: boolean } {
        // Update or add server
        const index = this.data.servers.findIndex((s) => s.id === server.id);
        if (index >= 0) {
            this.data.servers[index] = server;
        } else {
            this.data.servers.push(server);
        }
        this.saveData();

        // Store encrypted credentials
        this.credentials[server.id] = {};
        if (credentials.password) {
            this.credentials[server.id].password = this.encrypt(credentials.password);
        }
        if (credentials.privateKey) {
            this.credentials[server.id].privateKey = this.encrypt(credentials.privateKey);
        }
        if (credentials.passphrase) {
            this.credentials[server.id].passphrase = this.encrypt(credentials.passphrase);
        }
        this.saveCredentials();

        return { success: true };
    }

    deleteServer(serverId: string): { success: boolean } {
        this.data.servers = this.data.servers.filter((s) => s.id !== serverId);
        this.saveData();

        delete this.credentials[serverId];
        this.saveCredentials();

        return { success: true };
    }

    getCredentials(serverId: string): SSHCredentials | null {
        const encrypted = this.credentials[serverId];
        if (!encrypted) return null;

        const creds: SSHCredentials = {};
        if (encrypted.password) {
            creds.password = this.decrypt(encrypted.password);
        }
        if (encrypted.privateKey) {
            creds.privateKey = this.decrypt(encrypted.privateKey);
        }
        if (encrypted.passphrase) {
            creds.passphrase = this.decrypt(encrypted.passphrase);
        }
        return creds;
    }

    // Settings Methods
    getSettings(): AppSettings {
        return { ...DEFAULT_SETTINGS, ...this.data.settings };
    }

    saveSettings(settings: Partial<AppSettings>): { success: boolean } {
        this.data.settings = { ...this.data.settings, ...settings };
        this.saveData();
        return { success: true };
    }
}
