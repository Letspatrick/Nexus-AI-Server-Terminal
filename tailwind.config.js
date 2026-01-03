/** @type {import('tailwindcss').Config} */
export default {
    content: ['./src/renderer/**/*.{js,ts,jsx,tsx,html}'],
    theme: {
        extend: {
            colors: {
                // Cyberpunk color palette
                nexus: {
                    bg: '#0a0a0f',
                    surface: '#12121a',
                    card: '#1a1a24',
                    border: '#2a2a3a',
                    primary: '#00f0ff',
                    secondary: '#ff00aa',
                    accent: '#7b00ff',
                    success: '#00ff88',
                    warning: '#ffaa00',
                    error: '#ff3366',
                    text: '#e4e4e7',
                    muted: '#71717a',
                },
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
                mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
            },
            backgroundImage: {
                'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
                'cyber-grid': `
          linear-gradient(rgba(0, 240, 255, 0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0, 240, 255, 0.03) 1px, transparent 1px)
        `,
            },
            backgroundSize: {
                'cyber-grid': '50px 50px',
            },
            boxShadow: {
                glow: '0 0 20px rgba(0, 240, 255, 0.3)',
                'glow-pink': '0 0 20px rgba(255, 0, 170, 0.3)',
                'glow-purple': '0 0 20px rgba(123, 0, 255, 0.3)',
            },
            animation: {
                'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
                'float': 'float 3s ease-in-out infinite',
            },
            keyframes: {
                'pulse-glow': {
                    '0%, 100%': { boxShadow: '0 0 20px rgba(0, 240, 255, 0.3)' },
                    '50%': { boxShadow: '0 0 40px rgba(0, 240, 255, 0.6)' },
                },
                'float': {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-10px)' },
                },
            },
            backdropBlur: {
                xs: '2px',
            },
        },
    },
    plugins: [],
};
