import { Client, ConnectConfig, SFTPWrapper, ClientChannel } from 'ssh2';
import type { ServerProfile, SSHCredentials, ServerConnection } from '../../shared/types';

interface SSHConnectionEntry {
    client: Client;
    sftp?: SFTPWrapper;
    shell?: ClientChannel;
    status: ServerConnection['status'];
    profile: ServerProfile;
}

export class SSHService {
    private connections: Map<string, SSHConnectionEntry> = new Map();

    async connect(
        serverId: string,
        profile: ServerProfile,
        credentials: SSHCredentials
    ): Promise<{ success: boolean; error?: string }> {
        // Disconnect existing connection if any
        await this.disconnect(serverId);

        const client = new Client();

        return new Promise((resolve) => {
            const config: ConnectConfig = {
                host: profile.hostname,
                port: profile.port,
                username: profile.username,
                readyTimeout: 30000,
            };

            if (profile.authType === 'password' && credentials.password) {
                config.password = credentials.password;
            } else if (profile.authType === 'key' && credentials.privateKey) {
                config.privateKey = credentials.privateKey;
                if (credentials.passphrase) {
                    config.passphrase = credentials.passphrase;
                }
            }

            this.connections.set(serverId, {
                client,
                status: 'connecting',
                profile,
            });

            client.on('ready', () => {
                const entry = this.connections.get(serverId);
                if (entry) {
                    entry.status = 'connected';
                }
                resolve({ success: true });
            });

            client.on('error', (err) => {
                const entry = this.connections.get(serverId);
                if (entry) {
                    entry.status = 'error';
                }
                resolve({ success: false, error: err.message });
            });

            client.on('close', () => {
                const entry = this.connections.get(serverId);
                if (entry) {
                    entry.status = 'disconnected';
                }
            });

            client.connect(config);
        });
    }

    async disconnect(serverId: string): Promise<void> {
        const entry = this.connections.get(serverId);
        if (entry) {
            entry.client.end();
            this.connections.delete(serverId);
        }
    }

    disconnectAll(): void {
        for (const [serverId] of this.connections) {
            this.disconnect(serverId);
        }
    }

    getStatus(serverId: string): ServerConnection {
        const entry = this.connections.get(serverId);
        return {
            serverId,
            status: entry?.status || 'disconnected',
        };
    }

    startShell(
        serverId: string,
        onData: (data: string) => void,
        onClose: () => void
    ): Promise<{ success: boolean; error?: string }> {
        console.log('[SSHService] startShell called for:', serverId);
        const entry = this.connections.get(serverId);
        if (!entry || entry.status !== 'connected') {
            console.log('[SSHService] Not connected:', entry?.status);
            return Promise.resolve({ success: false, error: 'Not connected' });
        }

        console.log('[SSHService] Opening shell channel...');
        return new Promise((resolve) => {
            entry.client.shell({ term: 'xterm-256color' }, (err, stream) => {
                if (err) {
                    console.error('[SSHService] Shell error:', err.message);
                    resolve({ success: false, error: err.message });
                    return;
                }

                console.log('[SSHService] Shell channel opened successfully');
                entry.shell = stream;

                stream.on('data', (data: Buffer) => {
                    console.log('[SSHService] Shell data received:', data.length, 'bytes');
                    onData(data.toString());
                });

                stream.stderr.on('data', (data: Buffer) => {
                    console.log('[SSHService] Shell stderr:', data.toString());
                    onData(data.toString());
                });

                stream.on('close', () => {
                    console.log('[SSHService] Shell closed');
                    entry.shell = undefined;
                    onClose();
                });

                resolve({ success: true });
            });
        });
    }

    writeToShell(serverId: string, data: string): { success: boolean } {
        const entry = this.connections.get(serverId);
        if (entry?.shell) {
            entry.shell.write(data);
            return { success: true };
        }
        return { success: false };
    }

    resizeShell(serverId: string, cols: number, rows: number): { success: boolean } {
        const entry = this.connections.get(serverId);
        if (entry?.shell) {
            entry.shell.setWindow(rows, cols, 0, 0);
            return { success: true };
        }
        return { success: false };
    }

    async execute(
        serverId: string,
        command: string
    ): Promise<{ success: boolean; output: string; error?: string }> {
        const entry = this.connections.get(serverId);
        if (!entry || entry.status !== 'connected') {
            return { success: false, output: '', error: 'Not connected' };
        }

        return new Promise((resolve) => {
            entry.client.exec(command, (err, stream) => {
                if (err) {
                    resolve({ success: false, output: '', error: err.message });
                    return;
                }

                let output = '';
                let errorOutput = '';

                stream.on('data', (data: Buffer) => {
                    output += data.toString();
                });

                stream.stderr.on('data', (data: Buffer) => {
                    errorOutput += data.toString();
                });

                stream.on('close', (code: number) => {
                    if (code === 0) {
                        resolve({ success: true, output });
                    } else {
                        resolve({
                            success: false,
                            output,
                            error: errorOutput || `Command exited with code ${code}`,
                        });
                    }
                });
            });
        });
    }

    private async getSFTP(serverId: string): Promise<SFTPWrapper | null> {
        const entry = this.connections.get(serverId);
        if (!entry || entry.status !== 'connected') {
            return null;
        }

        if (entry.sftp) {
            return entry.sftp;
        }

        return new Promise((resolve) => {
            entry.client.sftp((err, sftp) => {
                if (err) {
                    resolve(null);
                } else {
                    entry.sftp = sftp;
                    resolve(sftp);
                }
            });
        });
    }

    async uploadFile(
        serverId: string,
        localPath: string,
        remotePath: string
    ): Promise<{ success: boolean; error?: string }> {
        const sftp = await this.getSFTP(serverId);
        if (!sftp) {
            return { success: false, error: 'SFTP not available' };
        }

        return new Promise((resolve) => {
            sftp.fastPut(localPath, remotePath, (err) => {
                if (err) {
                    resolve({ success: false, error: err.message });
                } else {
                    resolve({ success: true });
                }
            });
        });
    }

    async uploadContent(
        serverId: string,
        content: string,
        remotePath: string
    ): Promise<{ success: boolean; error?: string }> {
        const sftp = await this.getSFTP(serverId);
        if (!sftp) {
            return { success: false, error: 'SFTP not available' };
        }

        return new Promise((resolve) => {
            const writeStream = sftp.createWriteStream(remotePath);

            writeStream.on('error', (err: Error) => {
                resolve({ success: false, error: err.message });
            });

            writeStream.on('close', () => {
                resolve({ success: true });
            });

            writeStream.write(content);
            writeStream.end();
        });
    }

    async mkdir(
        serverId: string,
        remotePath: string
    ): Promise<{ success: boolean; error?: string }> {
        const sftp = await this.getSFTP(serverId);
        if (!sftp) {
            return { success: false, error: 'SFTP not available' };
        }

        return new Promise((resolve) => {
            sftp.mkdir(remotePath, { mode: 0o755 }, (err) => {
                if (err && (err as any).code !== 4) { // Code 4 = already exists
                    resolve({ success: false, error: err.message });
                } else {
                    resolve({ success: true });
                }
            });
        });
    }
}
