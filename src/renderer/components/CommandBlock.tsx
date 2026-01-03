import React from 'react';
import { motion } from 'framer-motion';
import { Play, Check, X, Loader2, Copy, Terminal } from 'lucide-react';
import type { ParsedCommand } from '../../shared/types';

interface CommandBlockProps {
    command: ParsedCommand;
    onExecute: () => void;
}

export default function CommandBlock({ command, onExecute }: CommandBlockProps) {
    const copyToClipboard = () => {
        navigator.clipboard.writeText(command.command);
    };

    const getStatusIcon = () => {
        switch (command.status) {
            case 'executing':
                return <Loader2 className="w-4 h-4 animate-spin text-nexus-warning" />;
            case 'success':
                return <Check className="w-4 h-4 text-nexus-success" />;
            case 'error':
                return <X className="w-4 h-4 text-nexus-error" />;
            default:
                return null;
        }
    };

    const getStatusBorder = () => {
        switch (command.status) {
            case 'executing':
                return 'border-nexus-warning/50';
            case 'success':
                return 'border-nexus-success/50';
            case 'error':
                return 'border-nexus-error/50';
            default:
                return 'border-nexus-border';
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className={`bg-nexus-bg rounded-lg border ${getStatusBorder()} overflow-hidden`}
        >
            {/* Header with description */}
            {command.description && (
                <div className="px-3 py-2 border-b border-nexus-border/50 flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-nexus-muted" />
                    <span className="text-sm text-nexus-muted">{command.description}</span>
                </div>
            )}

            {/* Command */}
            <div className="p-3">
                <code className="font-mono text-sm text-nexus-primary break-all">
                    $ {command.command}
                </code>
            </div>

            {/* Output */}
            {command.output && (
                <div className="px-3 pb-3">
                    <pre className={`
            text-xs font-mono p-2 rounded overflow-x-auto max-h-32 overflow-y-auto
            ${command.status === 'error'
                            ? 'bg-nexus-error/10 text-nexus-error'
                            : 'bg-nexus-surface text-nexus-muted'
                        }
          `}>
                        {command.output}
                    </pre>
                </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between px-3 py-2 bg-nexus-surface/50 border-t border-nexus-border/30">
                <div className="flex items-center gap-2">
                    {getStatusIcon()}
                    <span className="text-xs text-nexus-muted capitalize">{command.status}</span>
                </div>

                <div className="flex gap-2">
                    <motion.button
                        onClick={copyToClipboard}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className="p-1.5 rounded-md hover:bg-nexus-border/50 text-nexus-muted hover:text-nexus-text transition-colors"
                        title="Copy command"
                    >
                        <Copy className="w-4 h-4" />
                    </motion.button>

                    {command.status === 'pending' && (
                        <motion.button
                            onClick={onExecute}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md 
                       bg-nexus-success/20 text-nexus-success hover:bg-nexus-success hover:text-nexus-bg
                       transition-all duration-200 text-sm font-medium"
                        >
                            <Play className="w-4 h-4" />
                            Execute
                        </motion.button>
                    )}
                </div>
            </div>
        </motion.div>
    );
}
