import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Key, Terminal, Container, Check, Save } from 'lucide-react';
import { useSettingsStore } from '../stores/settingsStore';
// Types are declared in types/electron.d.ts

export default function Settings() {
    const settings = useSettingsStore();
    const [apiKey, setApiKey] = useState('');
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        const savedSettings = await window.electronAPI.storage.getSettings();
        settings.setSettings(savedSettings);
        if (savedSettings.geminiApiKey) {
            setApiKey(savedSettings.geminiApiKey);
        }
    };

    const handleSave = async () => {
        // Save to main process
        await window.electronAPI.storage.saveSettings({
            geminiApiKey: apiKey,
            terminalFontSize: settings.terminalFontSize,
            terminalTheme: settings.terminalTheme,
            defaultDockerImage: settings.defaultDockerImage,
            defaultShell: settings.defaultShell,
        });

        // Set API key in Gemini service
        if (apiKey) {
            await window.electronAPI.gemini.setApiKey(apiKey);
        }

        // Update local store
        settings.setSettings({ geminiApiKey: apiKey });

        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    return (
        <div className="h-full p-6 overflow-y-auto">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-nexus-text mb-2">
                    Setting<span className="text-nexus-accent">s</span>
                </h1>
                <p className="text-nexus-muted">
                    Configure your Nexus AI Terminal experience
                </p>
            </div>

            <div className="max-w-2xl space-y-6">
                {/* API Key Section */}
                <div className="glass-card p-6">
                    <h2 className="text-lg font-semibold text-nexus-text mb-4 flex items-center gap-2">
                        <Key className="w-5 h-5 text-nexus-accent" />
                        Google Gemini API
                    </h2>
                    <div>
                        <label className="input-label">API Key</label>
                        <input
                            type="password"
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            placeholder="AIza..."
                            className="input-field"
                        />
                        <p className="text-xs text-nexus-muted mt-2">
                            Get your API key from{' '}
                            <a
                                href="https://aistudio.google.com/apikey"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-nexus-primary hover:underline"
                            >
                                Google AI Studio
                            </a>
                        </p>
                    </div>
                </div>

                {/* Terminal Settings */}
                <div className="glass-card p-6">
                    <h2 className="text-lg font-semibold text-nexus-text mb-4 flex items-center gap-2">
                        <Terminal className="w-5 h-5 text-nexus-primary" />
                        Terminal
                    </h2>

                    <div className="space-y-4">
                        <div>
                            <label className="input-label">Font Size</label>
                            <div className="flex items-center gap-4">
                                <input
                                    type="range"
                                    min="10"
                                    max="24"
                                    value={settings.terminalFontSize}
                                    onChange={(e) => settings.setSettings({ terminalFontSize: parseInt(e.target.value) })}
                                    className="flex-1"
                                />
                                <span className="text-nexus-text font-mono w-8">{settings.terminalFontSize}</span>
                            </div>
                        </div>

                        <div>
                            <label className="input-label">Theme</label>
                            <div className="flex gap-3">
                                {(['cyber', 'dark', 'light'] as const).map((theme) => (
                                    <button
                                        key={theme}
                                        onClick={() => settings.setSettings({ terminalTheme: theme })}
                                        className={`
                      flex-1 py-3 rounded-lg border capitalize transition-all
                      ${settings.terminalTheme === theme
                                                ? 'bg-nexus-primary/20 border-nexus-primary text-nexus-primary'
                                                : 'bg-nexus-bg border-nexus-border text-nexus-muted hover:border-nexus-primary/50'
                                            }
                    `}
                                    >
                                        {theme}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="input-label">Default Shell (Windows)</label>
                            <div className="flex gap-3">
                                {(['powershell', 'cmd', 'wsl'] as const).map((shell) => (
                                    <button
                                        key={shell}
                                        onClick={() => settings.setSettings({ defaultShell: shell })}
                                        className={`
                      flex-1 py-3 rounded-lg border uppercase text-sm transition-all
                      ${settings.defaultShell === shell
                                                ? 'bg-nexus-primary/20 border-nexus-primary text-nexus-primary'
                                                : 'bg-nexus-bg border-nexus-border text-nexus-muted hover:border-nexus-primary/50'
                                            }
                    `}
                                    >
                                        {shell}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Docker Settings */}
                <div className="glass-card p-6">
                    <h2 className="text-lg font-semibold text-nexus-text mb-4 flex items-center gap-2">
                        <Container className="w-5 h-5 text-nexus-secondary" />
                        Docker Defaults
                    </h2>
                    <div>
                        <label className="input-label">Default Web Server Image</label>
                        <input
                            type="text"
                            value={settings.defaultDockerImage}
                            onChange={(e) => settings.setSettings({ defaultDockerImage: e.target.value })}
                            placeholder="nginx:latest"
                            className="input-field"
                        />
                    </div>
                </div>

                {/* Save Button */}
                <motion.button
                    onClick={handleSave}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className={`
            w-full py-3 rounded-lg font-medium transition-all flex items-center justify-center gap-2
            ${saved
                            ? 'bg-nexus-success text-nexus-bg'
                            : 'bg-gradient-to-r from-nexus-primary to-nexus-accent text-nexus-bg hover:shadow-glow'
                        }
          `}
                >
                    {saved ? (
                        <>
                            <Check className="w-5 h-5" />
                            Saved!
                        </>
                    ) : (
                        <>
                            <Save className="w-5 h-5" />
                            Save Settings
                        </>
                    )}
                </motion.button>
            </div>
        </div>
    );
}
