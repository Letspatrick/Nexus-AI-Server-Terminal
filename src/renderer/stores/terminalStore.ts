import { create } from 'zustand';
import type { TerminalSession } from '../../shared/types';

interface TerminalState {
    sessions: TerminalSession[];
    activeSessionId: string | null;

    // Actions
    addSession: (session: TerminalSession) => void;
    removeSession: (sessionId: string) => void;
    setActiveSession: (sessionId: string | null) => void;
}

export const useTerminalStore = create<TerminalState>((set) => ({
    sessions: [],
    activeSessionId: null,

    addSession: (session) =>
        set((state) => ({ sessions: [...state.sessions, session] })),

    removeSession: (sessionId) =>
        set((state) => ({
            sessions: state.sessions.filter((s) => s.id !== sessionId),
            activeSessionId:
                state.activeSessionId === sessionId ? null : state.activeSessionId,
        })),

    setActiveSession: (sessionId) => set({ activeSessionId: sessionId }),
}));
