import React from 'react';
import { motion } from 'framer-motion';
import { Upload, Image, X } from 'lucide-react';
import type { BuilderAsset } from '../../shared/types';

interface WebsiteBuilderProps {
    assets: BuilderAsset[];
    onUpload: (files: FileList) => void;
    onRemoveAsset: (id: string) => void;
}

export default function WebsiteBuilder({ assets, onUpload, onRemoveAsset }: WebsiteBuilderProps) {
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        if (e.dataTransfer.files.length > 0) {
            onUpload(e.dataTransfer.files);
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    return (
        <div className="space-y-4">
            {/* Drop Zone */}
            <label
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                className="flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed 
                 border-nexus-border rounded-xl hover:border-nexus-secondary cursor-pointer 
                 transition-all duration-300 bg-nexus-surface/30"
            >
                <input
                    type="file"
                    onChange={(e) => e.target.files && onUpload(e.target.files)}
                    className="hidden"
                    multiple
                    accept="image/*"
                />
                <div className="w-14 h-14 rounded-xl bg-nexus-secondary/20 flex items-center justify-center">
                    <Upload className="w-7 h-7 text-nexus-secondary" />
                </div>
                <div className="text-center">
                    <p className="text-nexus-text font-medium">Drop images here or click to upload</p>
                    <p className="text-sm text-nexus-muted mt-1">PNG, JPG, GIF up to 10MB</p>
                </div>
            </label>

            {/* Asset Grid */}
            {assets.length > 0 && (
                <div className="grid grid-cols-3 gap-3">
                    {assets.map((asset) => (
                        <motion.div
                            key={asset.id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="relative group aspect-square rounded-lg overflow-hidden bg-nexus-surface"
                        >
                            {asset.type === 'image' ? (
                                <img
                                    src={asset.path}
                                    alt={asset.name}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                    <Image className="w-8 h-8 text-nexus-muted" />
                                </div>
                            )}

                            {/* Overlay */}
                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 
                            transition-opacity flex items-center justify-center">
                                <motion.button
                                    onClick={() => onRemoveAsset(asset.id)}
                                    whileHover={{ scale: 1.1 }}
                                    whileTap={{ scale: 0.9 }}
                                    className="p-2 rounded-lg bg-nexus-error/20 text-nexus-error hover:bg-nexus-error hover:text-white"
                                >
                                    <X className="w-5 h-5" />
                                </motion.button>
                            </div>

                            {/* Name */}
                            <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                                <p className="text-xs text-white truncate">{asset.name}</p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </div>
    );
}
