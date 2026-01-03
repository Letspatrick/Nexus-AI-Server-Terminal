import * as pty from 'node-pty';
import os from 'os';

interface PTYSession {
    pty: pty.IPty;
    shell: string;
}

export class TerminalService {
    private sessions: Map<string, PTYSession> = new Map();

    spawn(
        sessionId: string,
        shell?: string,
        onData?: (data: string) => void,
        onExit?: (code: number) => void
    ): { success: boolean; error?: string } {
        // Kill existing session if any
        this.kill(sessionId);

        const defaultShell = this.getDefaultShell(shell);

        try {
            const ptyProcess = pty.spawn(defaultShell, [], {
                name: 'xterm-256color',
                cols: 120,
                rows: 30,
                cwd: os.homedir(),
                env: process.env as { [key: string]: string },
            });

            this.sessions.set(sessionId, {
                pty: ptyProcess,
                shell: defaultShell,
            });

            if (onData) {
                ptyProcess.onData(onData);
            }

            if (onExit) {
                ptyProcess.onExit(({ exitCode }) => onExit(exitCode));
            }

            return { success: true };
        } catch (err) {
            return { success: false, error: (err as Error).message };
        }
    }

    write(sessionId: string, data: string): { success: boolean } {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.pty.write(data);
            return { success: true };
        }
        return { success: false };
    }

    resize(sessionId: string, cols: number, rows: number): { success: boolean } {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.pty.resize(cols, rows);
            return { success: true };
        }
        return { success: false };
    }

    kill(sessionId: string): { success: boolean } {
        const session = this.sessions.get(sessionId);
        if (session) {
            session.pty.kill();
            this.sessions.delete(sessionId);
            return { success: true };
        }
        return { success: false };
    }

    killAll(): void {
        for (const [sessionId] of this.sessions) {
            this.kill(sessionId);
        }
    }

    private getDefaultShell(requested?: string): string {
        if (requested) {
            switch (requested) {
                case 'powershell':
                    return 'powershell.exe';
                case 'cmd':
                    return 'cmd.exe';
                case 'wsl':
                    return 'wsl.exe';
                case 'bash':
                    return 'bash';
                default:
                    return requested;
            }
        }

        // Default to PowerShell on Windows
        if (process.platform === 'win32') {
            return 'powershell.exe';
        }

        return process.env.SHELL || '/bin/bash';
    }
}
