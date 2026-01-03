import React from 'react';
import { motion } from 'framer-motion';
import { Server, Wifi, WifiOff, Edit2, Trash2, Play } from 'lucide-react';
import type { ServerProfile, ServerConnection } from '../../shared/types';

interface ServerCardProps {
    server: ServerProfile;
    connection?: ServerConnection;
    onConnect: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

export default function ServerCard({
    server,
    connection,
    onConnect,
    onEdit,
    onDelete
}: ServerCardProps) {
    const status = connection?.status || 'disconnected';

    const getStatusClass = () => {
        switch (status) {
            case 'connected':
                return 'status-online';
            case 'connecting':
                return 'status-connecting';
            case 'error':
                return 'status-error';
            default:
                return 'status-offline';
        }
    };

    const getStatusText = () => {
        switch (status) {
            case 'connected':
                return 'Connected';
            case 'connecting':
                return 'Connecting...';
            case 'error':
                return connection?.error || 'Error';
            default:
                return 'Offline';
        }
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            whileHover={{ y: -4 }}
            className="glass-card p-5 card-hover group"
        >
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-nexus-primary/20 to-nexus-accent/20 
                        flex items-center justify-center border border-nexus-primary/30">
                        <Server className="w-6 h-6 text-nexus-primary" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-nexus-text">{server.name}</h3>
                        <p className="text-sm text-nexus-muted font-mono">
                            {server.hostname}:{server.port}
                        </p>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <motion.button
                        onClick={onEdit}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="p-2 rounded-lg hover:bg-nexus-border/50 text-nexus-muted hover:text-nexus-text transition-colors"
                    >
                        <Edit2 className="w-4 h-4" />
                    </motion.button>
                    <motion.button
                        onClick={onDelete}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="p-2 rounded-lg hover:bg-nexus-error/20 text-nexus-muted hover:text-nexus-error transition-colors"
                    >
                        <Trash2 className="w-4 h-4" />
                    </motion.button>
                </div>
            </div>

            {/* Details */}
            <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between text-sm">
                    <span className="text-nexus-muted">Username</span>
                    <span className="text-nexus-text font-mono">{server.username}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                    <span className="text-nexus-muted">Auth</span>
                    <span className="text-nexus-text capitalize">{server.authType}</span>
                </div>
            </div>

            {/* Status & Connect */}
            <div className="flex items-center justify-between pt-4 border-t border-nexus-border/30">
                <div className="flex items-center gap-2">
                    <div className={getStatusClass()} />
                    <span className="text-sm text-nexus-muted">{getStatusText()}</span>
                </div>

                <motion.button
                    onClick={onConnect}
                    disabled={status === 'connecting'}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`
            flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
            ${status === 'connected'
                            ? 'bg-nexus-success/20 text-nexus-success hover:bg-nexus-success hover:text-nexus-bg'
                            : 'bg-nexus-primary/20 text-nexus-primary hover:bg-nexus-primary hover:text-nexus-bg'
                        }
            disabled:opacity-50 disabled:cursor-not-allowed
          `}
                >
                    {status === 'connected' ? (
                        <>
                            <Wifi className="w-4 h-4" />
                            Open
                        </>
                    ) : (
                        <>
                            <Play className="w-4 h-4" />
                            Connect
                        </>
                    )}
                </motion.button>
            </div>
        </motion.div>
    );
}
