import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Server, RefreshCw } from 'lucide-react';
import { useServerStore } from '../stores/serverStore';
import ServerCard from '../components/ServerCard';
import ServerModal from '../components/ServerModal';
import type { ServerProfile, SSHCredentials } from '../../shared/types';
// Types are declared in types/electron.d.ts

interface DashboardProps {
    onConnect: () => void;
}

export default function Dashboard({ onConnect }: DashboardProps) {
    const { servers, setServers, connections, setConnection, setActiveServer } = useServerStore();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingServer, setEditingServer] = useState<ServerProfile | undefined>();
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadServers();
    }, []);

    const loadServers = async () => {
        setIsLoading(true);
        try {
            const savedServers = await window.electronAPI.storage.getServers();
            setServers(savedServers);
        } catch (error) {
            console.error('Failed to load servers:', error);
        }
        setIsLoading(false);
    };

    const handleSaveServer = async (server: ServerProfile, credentials: SSHCredentials) => {
        await window.electronAPI.storage.saveServer(server, credentials);
        await loadServers();
    };

    const handleDeleteServer = async (serverId: string) => {
        await window.electronAPI.storage.deleteServer(serverId);
        await loadServers();
    };

    const handleConnect = async (server: ServerProfile) => {
        setConnection(server.id, { serverId: server.id, status: 'connecting' });

        const credentials = await window.electronAPI.storage.getCredentials(server.id);
        if (!credentials) {
            setConnection(server.id, { serverId: server.id, status: 'error', error: 'No credentials found' });
            return;
        }

        const result = await window.electronAPI.ssh.connect(server.id, server, credentials);

        if (result.success) {
            setConnection(server.id, { serverId: server.id, status: 'connected' });
            setActiveServer(server.id);
            onConnect();
        } else {
            setConnection(server.id, { serverId: server.id, status: 'error', error: result.error });
        }
    };

    const handleEdit = (server: ServerProfile) => {
        setEditingServer(server);
        setIsModalOpen(true);
    };

    return (
        <div className="h-full p-6 overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-nexus-text mb-2">
                        Server<span className="text-nexus-primary">s</span>
                    </h1>
                    <p className="text-nexus-muted">
                        Manage and connect to your remote servers
                    </p>
                </div>

                <div className="flex gap-3">
                    <motion.button
                        onClick={loadServers}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="btn-secondary flex items-center gap-2"
                    >
                        <RefreshCw className="w-4 h-4" />
                        Refresh
                    </motion.button>
                    <motion.button
                        onClick={() => {
                            setEditingServer(undefined);
                            setIsModalOpen(true);
                        }}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="btn-primary flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        Add Server
                    </motion.button>
                </div>
            </div>

            {/* Server Grid */}
            {isLoading ? (
                <div className="flex items-center justify-center h-64">
                    <div className="loading-spinner" />
                </div>
            ) : servers.length === 0 ? (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col items-center justify-center h-64 text-center"
                >
                    <div className="w-20 h-20 rounded-2xl bg-nexus-primary/10 flex items-center justify-center mb-4">
                        <Server className="w-10 h-10 text-nexus-primary" />
                    </div>
                    <h3 className="text-xl font-semibold text-nexus-text mb-2">No servers yet</h3>
                    <p className="text-nexus-muted mb-6">Add your first server to get started</p>
                    <motion.button
                        onClick={() => setIsModalOpen(true)}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="btn-primary flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        Add Server
                    </motion.button>
                </motion.div>
            ) : (
                <motion.div
                    layout
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                >
                    <AnimatePresence>
                        {servers.map((server) => (
                            <ServerCard
                                key={server.id}
                                server={server}
                                connection={connections.get(server.id)}
                                onConnect={() => handleConnect(server)}
                                onEdit={() => handleEdit(server)}
                                onDelete={() => handleDeleteServer(server.id)}
                            />
                        ))}
                    </AnimatePresence>
                </motion.div>
            )}

            {/* Modal */}
            <ServerModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveServer}
                editServer={editingServer}
            />
        </div>
    );
}
