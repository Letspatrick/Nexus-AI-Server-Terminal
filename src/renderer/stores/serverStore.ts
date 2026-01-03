import { create } from 'zustand';
import type { ServerProfile, ServerConnection } from '../../shared/types';

interface ServerState {
    servers: ServerProfile[];
    connections: Map<string, ServerConnection>;
    activeServerId: string | null;
    isLoading: boolean;

    // Actions
    setServers: (servers: ServerProfile[]) => void;
    addServer: (server: ServerProfile) => void;
    updateServer: (server: ServerProfile) => void;
    removeServer: (serverId: string) => void;
    setConnection: (serverId: string, connection: ServerConnection) => void;
    setActiveServer: (serverId: string | null) => void;
    setLoading: (loading: boolean) => void;
}

export const useServerStore = create<ServerState>((set) => ({
    servers: [],
    connections: new Map(),
    activeServerId: null,
    isLoading: false,

    setServers: (servers) => set({ servers }),

    addServer: (server) =>
        set((state) => ({ servers: [...state.servers, server] })),

    updateServer: (server) =>
        set((state) => ({
            servers: state.servers.map((s) => (s.id === server.id ? server : s)),
        })),

    removeServer: (serverId) =>
        set((state) => ({
            servers: state.servers.filter((s) => s.id !== serverId),
            activeServerId: state.activeServerId === serverId ? null : state.activeServerId,
        })),

    setConnection: (serverId, connection) =>
        set((state) => {
            const newConnections = new Map(state.connections);
            newConnections.set(serverId, connection);
            return { connections: newConnections };
        }),

    setActiveServer: (serverId) => set({ activeServerId: serverId }),

    setLoading: (loading) => set({ isLoading: loading }),
}));
