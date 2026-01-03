import { useEffect, useRef, useCallback, useState } from 'react';
import { Terminal as XTerm } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { WebLinksAddon } from 'xterm-addon-web-links';
import { useSettingsStore } from '../stores/settingsStore';
import 'xterm/css/xterm.css';

interface TerminalProps {
    sessionId: string;
    type: 'local' | 'ssh';
    serverId?: string;
}

// Theme configurations
const THEMES: Record<string, object> = {
    cyber: {
        background: '#0a0a0f',
        foreground: '#e4e4e7',
        cursor: '#00f0ff',
        cursorAccent: '#0a0a0f',
        selectionBackground: '#00f0ff33',
        black: '#12121a',
        red: '#ff3366',
        green: '#00ff88',
        yellow: '#ffaa00',
        blue: '#00f0ff',
        magenta: '#ff00aa',
        cyan: '#00f0ff',
        white: '#e4e4e7',
        brightBlack: '#71717a',
        brightRed: '#ff6699',
        brightGreen: '#66ffaa',
        brightYellow: '#ffcc66',
        brightBlue: '#66f0ff',
        brightMagenta: '#ff66cc',
        brightCyan: '#66f0ff',
        brightWhite: '#ffffff',
    },
    dark: {
        background: '#1a1a1a',
        foreground: '#d4d4d4',
        cursor: '#ffffff',
        cursorAccent: '#1a1a1a',
        selectionBackground: '#ffffff33',
        black: '#000000',
        red: '#cd3131',
        green: '#0dbc79',
        yellow: '#e5e510',
        blue: '#2472c8',
        magenta: '#bc3fbc',
        cyan: '#11a8cd',
        white: '#e5e5e5',
        brightBlack: '#666666',
        brightRed: '#f14c4c',
        brightGreen: '#23d18b',
        brightYellow: '#f5f543',
        brightBlue: '#3b8eea',
        brightMagenta: '#d670d6',
        brightCyan: '#29b8db',
        brightWhite: '#ffffff',
    },
    light: {
        background: '#ffffff',
        foreground: '#333333',
        cursor: '#333333',
        cursorAccent: '#ffffff',
        selectionBackground: '#33333333',
        black: '#000000',
        red: '#cd3131',
        green: '#00bc54',
        yellow: '#949800',
        blue: '#0451a5',
        magenta: '#bc05bc',
        cyan: '#0598bc',
        white: '#555555',
        brightBlack: '#666666',
        brightRed: '#cd3131',
        brightGreen: '#14ce14',
        brightYellow: '#b5ba00',
        brightBlue: '#0451a5',
        brightMagenta: '#bc05bc',
        brightCyan: '#0598bc',
        brightWhite: '#a5a5a5',
    },
};

// Types are declared in types/electron.d.ts

export default function Terminal({ sessionId, type, serverId }: TerminalProps) {
    const terminalRef = useRef<HTMLDivElement>(null);
    const xtermRef = useRef<XTerm | null>(null);
    const fitAddonRef = useRef<FitAddon | null>(null);
    const { terminalFontSize, terminalTheme, defaultShell } = useSettingsStore();
    const [status, setStatus] = useState<string>('Initializing...');
    const [error, setError] = useState<string | null>(null);

    const handleResize = useCallback(() => {
        if (fitAddonRef.current && xtermRef.current) {
            try {
                fitAddonRef.current.fit();
                const { cols, rows } = xtermRef.current;

                if (type === 'ssh' && serverId && window.electronAPI?.ssh?.resizeShell) {
                    window.electronAPI.ssh.resizeShell(serverId, cols, rows);
                } else if (window.electronAPI?.terminal?.resize) {
                    window.electronAPI.terminal.resize(sessionId, cols, rows);
                }
            } catch (e) {
                console.error('[Terminal] Resize error:', e);
            }
        }
    }, [sessionId, type, serverId]);

    useEffect(() => {
        if (!terminalRef.current) {
            setError('Terminal ref not available');
            return;
        }

        console.log('[Terminal] Initializing...', { type, serverId, sessionId });
        setStatus(`Initializing ${type} terminal...`);

        // Check if electronAPI is available
        if (!window.electronAPI) {
            const msg = 'Electron API not available. Run in Electron, not browser.';
            console.error('[Terminal]', msg);
            setError(msg);
            return;
        }

        // Create terminal
        const xterm = new XTerm({
            fontFamily: 'JetBrains Mono, Fira Code, Consolas, monospace',
            fontSize: terminalFontSize,
            theme: THEMES[terminalTheme] || THEMES.cyber,
            cursorBlink: true,
            cursorStyle: 'bar',
            allowProposedApi: true,
        });

        const fitAddon = new FitAddon();
        const webLinksAddon = new WebLinksAddon();

        xterm.loadAddon(fitAddon);
        xterm.loadAddon(webLinksAddon);

        try {
            xterm.open(terminalRef.current);
            fitAddon.fit();
            setStatus('Terminal opened');
        } catch (e) {
            console.error('[Terminal] Failed to open xterm:', e);
            setError(`Failed to open terminal: ${e}`);
            return;
        }

        xtermRef.current = xterm;
        fitAddonRef.current = fitAddon;

        let unsubData: () => void = () => { };
        let unsubExit: () => void = () => { };

        if (type === 'ssh' && serverId) {
            console.log('[Terminal] Setting up SSH mode for server:', serverId);
            setStatus('Connecting SSH shell...');

            // Check if SSH shell methods exist
            if (!window.electronAPI.ssh?.startShell) {
                const msg = 'SSH shell methods not available in preload';
                console.error('[Terminal]', msg);
                setError(msg);
                xterm.write(`\r\n\x1b[31m${msg}\x1b[0m\r\n`);
                return;
            }

            // SSH Terminal
            xterm.onData((data) => {
                window.electronAPI.ssh.writeShell(serverId, data);
            });

            unsubData = window.electronAPI.ssh.onShellData(({ serverId: sid, data }: { serverId: string; data: string }) => {
                console.log('[Terminal] SSH data received:', sid, data.length, 'bytes');
                if (sid === serverId) {
                    xterm.write(data);
                    setStatus('Connected');
                    setError(null);
                }
            });

            unsubExit = window.electronAPI.ssh.onShellClose(({ serverId: sid }: { serverId: string }) => {
                console.log('[Terminal] SSH shell closed:', sid);
                if (sid === serverId) {
                    xterm.write('\r\n\x1b[33mSSH session closed\x1b[0m\r\n');
                    setStatus('Disconnected');
                }
            });

            // Start SSH shell
            console.log('[Terminal] Starting SSH shell...');
            window.electronAPI.ssh.startShell(serverId).then((result: { success: boolean; error?: string }) => {
                console.log('[Terminal] SSH shell start result:', result);
                if (!result.success) {
                    const msg = result.error || 'Unknown error';
                    xterm.write(`\x1b[31mFailed to start shell: ${msg}\x1b[0m\r\n`);
                    setError(msg);
                    setStatus('Error');
                } else {
                    xterm.write('\x1b[32mSSH shell started. Waiting for data...\x1b[0m\r\n');
                    setStatus('Shell started');
                }
            }).catch((err: Error) => {
                console.error('[Terminal] SSH shell start error:', err);
                xterm.write(`\x1b[31mError starting shell: ${err.message}\x1b[0m\r\n`);
                setError(err.message);
            });
        } else {
            console.log('[Terminal] Setting up local mode');
            setStatus('Starting local shell...');

            if (!window.electronAPI.terminal?.spawn) {
                const msg = 'Terminal methods not available in preload';
                console.error('[Terminal]', msg);
                setError(msg);
                return;
            }

            // Local Terminal
            xterm.onData((data) => {
                window.electronAPI.terminal.write(sessionId, data);
            });

            unsubData = window.electronAPI.terminal.onData(({ sessionId: sid, data }: { sessionId: string; data: string }) => {
                if (sid === sessionId) {
                    xterm.write(data);
                    setStatus('Running');
                }
            });

            unsubExit = window.electronAPI.terminal.onExit(({ sessionId: sid, code }: { sessionId: string; code: number }) => {
                if (sid === sessionId) {
                    xterm.write(`\r\n\x1b[33mProcess exited with code ${code}\x1b[0m\r\n`);
                    setStatus('Exited');
                }
            });

            window.electronAPI.terminal.spawn(sessionId, defaultShell);
        }

        // Handle window resize
        window.addEventListener('resize', handleResize);

        // Cleanup
        return () => {
            window.removeEventListener('resize', handleResize);
            unsubData();
            unsubExit();
            xterm.dispose();
            if (type === 'local' && window.electronAPI?.terminal?.kill) {
                window.electronAPI.terminal.kill(sessionId);
            }
        };
    }, [sessionId, type, serverId, terminalFontSize, terminalTheme, defaultShell, handleResize]);

    // Handle resize when this component resizes
    useEffect(() => {
        const observer = new ResizeObserver(handleResize);
        if (terminalRef.current) {
            observer.observe(terminalRef.current);
        }
        return () => observer.disconnect();
    }, [handleResize]);

    return (
        <div className="w-full h-full relative">
            {/* Debug status bar */}
            {(error || status !== 'Connected' && status !== 'Running') && (
                <div className={`absolute top-0 left-0 right-0 z-10 px-3 py-1 text-xs font-mono ${error ? 'bg-red-900/80 text-red-200' : 'bg-blue-900/80 text-blue-200'
                    }`}>
                    {error ? `❌ ${error}` : `⏳ ${status}`}
                </div>
            )}
            {/* Terminal container */}
            <div
                ref={terminalRef}
                className="w-full h-full bg-nexus-bg rounded-lg overflow-hidden"
            />
        </div>
    );
}
