import React from 'react';
import { motion } from 'framer-motion';
import {
    LayoutDashboard,
    Terminal,
    Rocket,
    Settings,
    Cpu
} from 'lucide-react';

type View = 'dashboard' | 'workspace' | 'builder' | 'settings';

interface SidebarProps {
    currentView: View;
    onNavigate: (view: View) => void;
}

const navItems = [
    { id: 'dashboard' as View, icon: LayoutDashboard, label: 'Servers' },
    { id: 'workspace' as View, icon: Terminal, label: 'Terminal' },
    { id: 'builder' as View, icon: Rocket, label: 'Builder' },
    { id: 'settings' as View, icon: Settings, label: 'Settings' },
];

export default function Sidebar({ currentView, onNavigate }: SidebarProps) {
    return (
        <aside className="w-20 h-full glass flex flex-col items-center py-6 pt-16 z-40">
            {/* Logo */}
            <div className="mb-8">
                <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                    className="w-12 h-12 rounded-xl bg-gradient-to-br from-nexus-primary to-nexus-accent 
                     flex items-center justify-center shadow-glow"
                >
                    <Cpu className="w-7 h-7 text-nexus-bg" />
                </motion.div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 flex flex-col gap-2 no-drag">
                {navItems.map((item) => {
                    const isActive = currentView === item.id;
                    const Icon = item.icon;

                    return (
                        <motion.button
                            key={item.id}
                            onClick={() => onNavigate(item.id)}
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            className={`
                relative w-14 h-14 rounded-xl flex items-center justify-center
                transition-all duration-300 group
                ${isActive
                                    ? 'bg-nexus-primary/20 text-nexus-primary'
                                    : 'text-nexus-muted hover:text-nexus-text hover:bg-nexus-border/30'
                                }
              `}
                        >
                            {isActive && (
                                <motion.div
                                    layoutId="sidebar-indicator"
                                    className="absolute inset-0 rounded-xl border border-nexus-primary/50 bg-nexus-primary/10"
                                    transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                                />
                            )}
                            <Icon className="w-6 h-6 relative z-10" />

                            {/* Tooltip */}
                            <div className="absolute left-full ml-3 px-3 py-1.5 rounded-lg bg-nexus-surface 
                            border border-nexus-border text-sm text-nexus-text whitespace-nowrap
                            opacity-0 group-hover:opacity-100 pointer-events-none
                            transition-opacity duration-200 z-50">
                                {item.label}
                            </div>
                        </motion.button>
                    );
                })}
            </nav>

            {/* Version tag */}
            <div className="text-xs text-nexus-muted/50 font-mono">v1.0</div>
        </aside>
    );
}
