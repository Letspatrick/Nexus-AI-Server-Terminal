import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from './components/Sidebar';
import Dashboard from './views/Dashboard';
import Workspace from './views/Workspace';
import Builder from './views/Builder';
import Settings from './views/Settings';

type View = 'dashboard' | 'workspace' | 'builder' | 'settings';

export default function App() {
    const [currentView, setCurrentView] = useState<View>('dashboard');

    const renderView = () => {
        switch (currentView) {
            case 'dashboard':
                return <Dashboard onConnect={() => setCurrentView('workspace')} />;
            case 'workspace':
                return <Workspace />;
            case 'builder':
                return <Builder />;
            case 'settings':
                return <Settings />;
            default:
                return <Dashboard onConnect={() => setCurrentView('workspace')} />;
        }
    };

    return (
        <div className="flex h-screen w-screen overflow-hidden bg-nexus-bg cyber-bg">
            {/* Title bar drag region */}
            <div className="fixed top-0 left-0 right-0 h-10 drag-region z-50" />

            {/* Sidebar */}
            <Sidebar currentView={currentView} onNavigate={setCurrentView} />

            {/* Main content */}
            <main className="flex-1 overflow-hidden pt-10">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={currentView}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        transition={{ duration: 0.2 }}
                        className="h-full"
                    >
                        {renderView()}
                    </motion.div>
                </AnimatePresence>
            </main>
        </div>
    );
}
