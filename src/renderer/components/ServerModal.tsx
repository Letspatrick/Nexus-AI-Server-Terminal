import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Server, Key, Lock, Eye, EyeOff, Upload } from 'lucide-react';
import type { ServerProfile, SSHCredentials } from '../../shared/types';

interface ServerModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (server: ServerProfile, credentials: SSHCredentials) => void;
    editServer?: ServerProfile;
}

export default function ServerModal({ isOpen, onClose, onSave, editServer }: ServerModalProps) {
    const [name, setName] = useState('');
    const [hostname, setHostname] = useState('');
    const [port, setPort] = useState('22');
    const [username, setUsername] = useState('');
    const [authType, setAuthType] = useState<'password' | 'key'>('password');
    const [password, setPassword] = useState('');
    const [privateKey, setPrivateKey] = useState('');
    const [passphrase, setPassphrase] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (editServer) {
            setName(editServer.name);
            setHostname(editServer.hostname);
            setPort(String(editServer.port));
            setUsername(editServer.username);
            setAuthType(editServer.authType);
        } else {
            resetForm();
        }
    }, [editServer, isOpen]);

    const resetForm = () => {
        setName('');
        setHostname('');
        setPort('22');
        setUsername('');
        setAuthType('password');
        setPassword('');
        setPrivateKey('');
        setPassphrase('');
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const server: ServerProfile = {
            id: editServer?.id || `server-${Date.now()}`,
            name,
            hostname,
            port: parseInt(port, 10),
            username,
            authType,
        };

        const credentials: SSHCredentials = {};
        if (authType === 'password') {
            credentials.password = password;
        } else {
            credentials.privateKey = privateKey;
            if (passphrase) {
                credentials.passphrase = passphrase;
            }
        }

        onSave(server, credentials);
        onClose();
    };

    const handleKeyFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                setPrivateKey(event.target?.result as string);
            };
            reader.readAsText(file);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
                    onClick={onClose}
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-lg glass-card p-6 mx-4"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-nexus-primary/20 flex items-center justify-center">
                                    <Server className="w-5 h-5 text-nexus-primary" />
                                </div>
                                <h2 className="text-xl font-semibold text-nexus-text">
                                    {editServer ? 'Edit Server' : 'Add Server'}
                                </h2>
                            </div>
                            <motion.button
                                onClick={onClose}
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                className="p-2 rounded-lg hover:bg-nexus-border/50 text-nexus-muted hover:text-nexus-text"
                            >
                                <X className="w-5 h-5" />
                            </motion.button>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="input-label">Server Name</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="My Production Server"
                                    className="input-field"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div className="col-span-2">
                                    <label className="input-label">Hostname / IP</label>
                                    <input
                                        type="text"
                                        value={hostname}
                                        onChange={(e) => setHostname(e.target.value)}
                                        placeholder="192.168.1.100"
                                        className="input-field"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="input-label">Port</label>
                                    <input
                                        type="number"
                                        value={port}
                                        onChange={(e) => setPort(e.target.value)}
                                        placeholder="22"
                                        className="input-field"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="input-label">Username</label>
                                <input
                                    type="text"
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="root"
                                    className="input-field"
                                    required
                                />
                            </div>

                            {/* Auth Type Selector */}
                            <div>
                                <label className="input-label">Authentication</label>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setAuthType('password')}
                                        className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg border transition-all
                      ${authType === 'password'
                                                ? 'bg-nexus-primary/20 border-nexus-primary text-nexus-primary'
                                                : 'bg-nexus-bg border-nexus-border text-nexus-muted hover:border-nexus-primary/50'
                                            }`}
                                    >
                                        <Lock className="w-4 h-4" />
                                        Password
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAuthType('key')}
                                        className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg border transition-all
                      ${authType === 'key'
                                                ? 'bg-nexus-primary/20 border-nexus-primary text-nexus-primary'
                                                : 'bg-nexus-bg border-nexus-border text-nexus-muted hover:border-nexus-primary/50'
                                            }`}
                                    >
                                        <Key className="w-4 h-4" />
                                        SSH Key
                                    </button>
                                </div>
                            </div>

                            {/* Password Auth */}
                            {authType === 'password' && (
                                <div>
                                    <label className="input-label">Password</label>
                                    <div className="relative">
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="••••••••"
                                            className="input-field pr-12"
                                            required={!editServer}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-nexus-muted hover:text-nexus-text"
                                        >
                                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* SSH Key Auth */}
                            {authType === 'key' && (
                                <>
                                    <div>
                                        <label className="input-label">Private Key</label>
                                        <div className="relative">
                                            <textarea
                                                value={privateKey}
                                                onChange={(e) => setPrivateKey(e.target.value)}
                                                placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                                                className="input-field min-h-[100px] font-mono text-sm"
                                                required={!editServer}
                                            />
                                            <label className="absolute right-3 top-3 cursor-pointer">
                                                <input
                                                    type="file"
                                                    onChange={handleKeyFileUpload}
                                                    className="hidden"
                                                    accept=".pem,.key,.ppk"
                                                />
                                                <div className="p-2 rounded-lg bg-nexus-surface hover:bg-nexus-border/50 text-nexus-muted hover:text-nexus-text transition-colors">
                                                    <Upload className="w-4 h-4" />
                                                </div>
                                            </label>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="input-label">Passphrase (optional)</label>
                                        <input
                                            type="password"
                                            value={passphrase}
                                            onChange={(e) => setPassphrase(e.target.value)}
                                            placeholder="Key passphrase"
                                            className="input-field"
                                        />
                                    </div>
                                </>
                            )}

                            {/* Actions */}
                            <div className="flex gap-3 pt-4">
                                <button type="button" onClick={onClose} className="btn-secondary flex-1">
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary flex-1">
                                    {editServer ? 'Save Changes' : 'Add Server'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
