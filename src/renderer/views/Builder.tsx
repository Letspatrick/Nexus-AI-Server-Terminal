import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Rocket, Upload, X, Loader2, Globe, Image } from 'lucide-react';
import { useServerStore } from '../stores/serverStore';
import type { BuilderAsset } from '../../shared/types';
// Types are declared in types/electron.d.ts

const WEBSITE_PROMPT = `You are a web designer AI. Create a modern, beautiful single-page website based on the user's description.

IMPORTANT: Return ONLY a JSON object with this structure:
{
  "html": "<!DOCTYPE html>...",
  "css": "body { ... }",
  "js": "// JavaScript code..."
}

Requirements:
- Modern, responsive design
- Dark aesthetic with subtle gradients
- Smooth animations using CSS
- Mobile-friendly
- Semantic HTML5
- Clean, commented code`;

export default function Builder() {
    const [description, setDescription] = useState('');
    const [projectName, setProjectName] = useState('');
    const [targetPath, setTargetPath] = useState('/var/www');
    const [port, setPort] = useState('8080');
    const [assets, setAssets] = useState<BuilderAsset[]>([]);
    const [status, setStatus] = useState<'idle' | 'generating' | 'uploading' | 'deploying' | 'success' | 'error'>('idle');
    const [deployedUrl, setDeployedUrl] = useState('');
    const [error, setError] = useState('');

    const { servers, activeServerId } = useServerStore();
    const activeServer = servers.find((s) => s.id === activeServerId);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        const newAssets: BuilderAsset[] = files.map((file) => ({
            id: `asset-${Date.now()}-${Math.random().toString(36).slice(2)}`,
            name: file.name,
            type: file.type.startsWith('image/') ? 'image' : 'file',
            path: URL.createObjectURL(file),
            size: file.size,
        }));
        setAssets([...assets, ...newAssets]);
    };

    const removeAsset = (id: string) => {
        setAssets(assets.filter((a) => a.id !== id));
    };

    const handleGenerate = async () => {
        if (!description.trim() || !projectName.trim() || !activeServerId) return;

        setStatus('generating');
        setError('');

        try {
            // Generate website with Gemini
            const result = await window.electronAPI.gemini.chat(
                [{ id: '1', role: 'user', content: description, timestamp: Date.now() }],
                WEBSITE_PROMPT
            );

            if (!result.success || !result.content) {
                throw new Error(result.error || 'Failed to generate website');
            }

            // Parse the JSON response
            let generated;
            try {
                const jsonMatch = result.content.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    generated = JSON.parse(jsonMatch[0]);
                } else {
                    throw new Error('No JSON found in response');
                }
            } catch {
                throw new Error('Failed to parse generated website');
            }

            setStatus('uploading');

            // Create directory
            const sitePath = `${targetPath}/${projectName}`;
            await window.electronAPI.sftp.mkdir(activeServerId, sitePath);

            // Combine HTML with inline CSS and JS
            const fullHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${projectName}</title>
  <style>
${generated.css || ''}
  </style>
</head>
<body>
${generated.html?.replace(/<!DOCTYPE html>[\s\S]*?<body>/i, '').replace(/<\/body>[\s\S]*$/i, '') || generated.html || ''}
  <script>
${generated.js || ''}
  </script>
</body>
</html>`;

            // Upload index.html
            await window.electronAPI.sftp.uploadContent(activeServerId, fullHtml, `${sitePath}/index.html`);

            setStatus('deploying');

            // Deploy with Docker Nginx
            const dockerCommand = `docker run -d --name ${projectName}-nginx -p ${port}:80 -v ${sitePath}:/usr/share/nginx/html:ro nginx:latest`;
            const dockerResult = await window.electronAPI.ssh.execute(activeServerId, dockerCommand);

            if (!dockerResult.success) {
                // Container might already exist, try to restart
                await window.electronAPI.ssh.execute(activeServerId, `docker rm -f ${projectName}-nginx`);
                await window.electronAPI.ssh.execute(activeServerId, dockerCommand);
            }

            setStatus('success');
            setDeployedUrl(`http://${activeServer?.hostname}:${port}`);
        } catch (err) {
            setStatus('error');
            setError((err as Error).message);
        }
    };

    return (
        <div className="h-full p-6 overflow-y-auto">
            {/* Header */}
            <div className="mb-8">
                <h1 className="text-3xl font-bold text-nexus-text mb-2">
                    Website <span className="text-nexus-secondary">Builder</span>
                </h1>
                <p className="text-nexus-muted">
                    Generate and deploy websites with AI - no coding required
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Input Panel */}
                <div className="glass-card p-6">
                    <h2 className="text-lg font-semibold text-nexus-text mb-4 flex items-center gap-2">
                        <Rocket className="w-5 h-5 text-nexus-secondary" />
                        Project Details
                    </h2>

                    <div className="space-y-4">
                        <div>
                            <label className="input-label">Project Name</label>
                            <input
                                type="text"
                                value={projectName}
                                onChange={(e) => setProjectName(e.target.value.replace(/\s+/g, '-').toLowerCase())}
                                placeholder="my-portfolio"
                                className="input-field"
                            />
                        </div>

                        <div>
                            <label className="input-label">Website Description</label>
                            <textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="A portfolio website for a photographer named Sarah with a dark aesthetic, showcasing her best work with smooth animations..."
                                className="input-field min-h-[150px]"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="input-label">Target Path</label>
                                <input
                                    type="text"
                                    value={targetPath}
                                    onChange={(e) => setTargetPath(e.target.value)}
                                    placeholder="/var/www"
                                    className="input-field"
                                />
                            </div>
                            <div>
                                <label className="input-label">Port</label>
                                <input
                                    type="text"
                                    value={port}
                                    onChange={(e) => setPort(e.target.value)}
                                    placeholder="8080"
                                    className="input-field"
                                />
                            </div>
                        </div>

                        {/* Asset Upload */}
                        <div>
                            <label className="input-label">Assets (optional)</label>
                            <label className="flex items-center justify-center gap-2 p-6 border-2 border-dashed border-nexus-border rounded-lg hover:border-nexus-primary cursor-pointer transition-colors">
                                <input
                                    type="file"
                                    onChange={handleFileUpload}
                                    className="hidden"
                                    multiple
                                    accept="image/*"
                                />
                                <Upload className="w-5 h-5 text-nexus-muted" />
                                <span className="text-nexus-muted">Click to upload images</span>
                            </label>

                            {assets.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-3">
                                    {assets.map((asset) => (
                                        <div
                                            key={asset.id}
                                            className="flex items-center gap-2 px-3 py-1.5 bg-nexus-surface rounded-lg"
                                        >
                                            <Image className="w-4 h-4 text-nexus-muted" />
                                            <span className="text-sm text-nexus-text">{asset.name}</span>
                                            <button
                                                onClick={() => removeAsset(asset.id)}
                                                className="text-nexus-muted hover:text-nexus-error"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Generate Button */}
                    <motion.button
                        onClick={handleGenerate}
                        disabled={!description.trim() || !projectName.trim() || !activeServerId || status !== 'idle'}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full mt-6 btn-primary flex items-center justify-center gap-2 py-3 disabled:opacity-50"
                    >
                        {status === 'idle' ? (
                            <>
                                <Rocket className="w-5 h-5" />
                                Generate & Deploy
                            </>
                        ) : (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                {status === 'generating' && 'Generating...'}
                                {status === 'uploading' && 'Uploading...'}
                                {status === 'deploying' && 'Deploying...'}
                            </>
                        )}
                    </motion.button>

                    {!activeServerId && (
                        <p className="text-nexus-warning text-sm mt-3 text-center">
                            Please connect to a server first from the Dashboard
                        </p>
                    )}
                </div>

                {/* Status Panel */}
                <div className="glass-card p-6">
                    <h2 className="text-lg font-semibold text-nexus-text mb-4 flex items-center gap-2">
                        <Globe className="w-5 h-5 text-nexus-primary" />
                        Deployment Status
                    </h2>

                    {status === 'idle' && (
                        <div className="flex flex-col items-center justify-center h-64 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-nexus-secondary/10 flex items-center justify-center mb-4">
                                <Rocket className="w-8 h-8 text-nexus-secondary" />
                            </div>
                            <p className="text-nexus-muted">
                                Describe your website and click Generate to start
                            </p>
                        </div>
                    )}

                    {(status === 'generating' || status === 'uploading' || status === 'deploying') && (
                        <div className="flex flex-col items-center justify-center h-64">
                            <div className="loading-spinner mb-4" />
                            <p className="text-nexus-text font-medium">
                                {status === 'generating' && 'AI is creating your website...'}
                                {status === 'uploading' && 'Uploading files to server...'}
                                {status === 'deploying' && 'Starting Docker container...'}
                            </p>
                        </div>
                    )}

                    {status === 'success' && (
                        <div className="flex flex-col items-center justify-center h-64 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-nexus-success/20 flex items-center justify-center mb-4">
                                <Globe className="w-8 h-8 text-nexus-success" />
                            </div>
                            <h3 className="text-xl font-semibold text-nexus-success mb-2">Deployed!</h3>
                            <p className="text-nexus-muted mb-4">Your website is now live</p>
                            <a
                                href={deployedUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-success"
                            >
                                {deployedUrl}
                            </a>
                            <button
                                onClick={() => setStatus('idle')}
                                className="mt-4 text-sm text-nexus-muted hover:text-nexus-text"
                            >
                                Create another
                            </button>
                        </div>
                    )}

                    {status === 'error' && (
                        <div className="flex flex-col items-center justify-center h-64 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-nexus-error/20 flex items-center justify-center mb-4">
                                <X className="w-8 h-8 text-nexus-error" />
                            </div>
                            <h3 className="text-xl font-semibold text-nexus-error mb-2">Deployment Failed</h3>
                            <p className="text-nexus-muted mb-4">{error}</p>
                            <button
                                onClick={() => setStatus('idle')}
                                className="btn-secondary"
                            >
                                Try Again
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
