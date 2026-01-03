import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { GripVertical } from 'lucide-react';
import Terminal from '../components/Terminal';
import ChatInterface from '../components/ChatInterface';
import { useServerStore } from '../stores/serverStore';

export default function Workspace() {
    const [splitPosition, setSplitPosition] = useState(50);
    const [isDragging, setIsDragging] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const { activeServerId, servers } = useServerStore();

    const activeServer = servers.find((s) => s.id === activeServerId);
    const sessionId = activeServerId ? `ssh-${activeServerId}` : 'local-terminal';

    const handleMouseDown = () => {
        setIsDragging(true);
    };

    const handleMouseUp = () => {
        setIsDragging(false);
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (!isDragging || !containerRef.current) return;

        const rect = containerRef.current.getBoundingClientRect();
        const newPosition = ((e.clientX - rect.left) / rect.width) * 100;
        setSplitPosition(Math.min(Math.max(newPosition, 20), 80));
    };

    useEffect(() => {
        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging]);

    return (
        <div ref={containerRef} className="h-full flex p-4 gap-1">
            {/* Terminal Panel */}
            <motion.div
                style={{ width: `${splitPosition}%` }}
                className="h-full glass-card overflow-hidden flex flex-col"
            >
                <div className="flex items-center gap-2 px-4 py-3 border-b border-nexus-border/30 flex-shrink-0">
                    <div className="flex gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-nexus-error" />
                        <div className="w-3 h-3 rounded-full bg-nexus-warning" />
                        <div className="w-3 h-3 rounded-full bg-nexus-success" />
                    </div>
                    <span className="text-sm text-nexus-muted font-mono ml-2">
                        {activeServer ? `${activeServer.username}@${activeServer.hostname}` : 'Local Terminal'}
                    </span>
                </div>
                <div className="flex-1 min-h-0">
                    <Terminal
                        key={sessionId}
                        sessionId={sessionId}
                        type={activeServerId ? 'ssh' : 'local'}
                        serverId={activeServerId || undefined}
                    />
                </div>
            </motion.div>

            {/* Divider */}
            <div
                onMouseDown={handleMouseDown}
                className={`
          w-2 cursor-col-resize flex items-center justify-center
          hover:bg-nexus-primary/20 transition-colors rounded
          ${isDragging ? 'bg-nexus-primary/30' : ''}
        `}
            >
                <GripVertical className="w-4 h-4 text-nexus-muted" />
            </div>

            {/* Chat Panel */}
            <motion.div
                style={{ width: `${100 - splitPosition}%` }}
                className="h-full"
            >
                <ChatInterface />
            </motion.div>
        </div>
    );
}
