import { create } from 'zustand';
import type { AppSettings } from '../../shared/types';

interface SettingsState extends AppSettings {
    isLoaded: boolean;

    // Actions
    setSettings: (settings: Partial<AppSettings>) => void;
    setLoaded: (loaded: boolean) => void;
}

export const useSettingsStore = create<SettingsState>((set) => ({
    // Defaults
    geminiApiKey: undefined,
    terminalFontSize: 14,
    terminalTheme: 'cyber',
    defaultDockerImage: 'nginx:latest',
    defaultShell: 'powershell',
    isLoaded: false,

    setSettings: (settings) => set((state) => ({ ...state, ...settings })),
    setLoaded: (loaded) => set({ isLoaded: loaded }),
}));
