# Nexus AI Terminal

A modern Windows Desktop Application for AI-powered SSH terminal management and server automation.

## Features

- **Split-View Workspace**: Fully functional SSH terminal alongside an AI chat interface
- **Server Connection Manager**: Secure storage of server profiles with encrypted credentials
- **AI Automation**: Natural language to Bash command translation using Google Gemini
- **Website Builder**: No-code website generation and Docker deployment
- **Cyberpunk UI**: Modern dark theme with glassmorphism effects

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Framer Motion
- **Backend**: Electron, Node.js
- **Terminal**: Xterm.js with node-pty
- **SSH**: ssh2 library
- **AI**: Google Gemini API
- **State**: Zustand

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### Build

```bash
# Build for production
npm run build

# Package as Windows installer
npm run package
```

## Project Structure

```
src/
├── main/                    # Electron Main Process
│   ├── main.ts             # Entry point
│   ├── preload.ts          # IPC bridge
│   └── services/           # SSH, Terminal, Gemini, Storage
├── renderer/               # React Frontend
│   ├── components/         # UI components
│   ├── views/              # Page views
│   └── stores/             # Zustand state
└── shared/
    └── types.ts            # TypeScript interfaces
```

## Configuration

1. Launch the app and go to **Settings**
2. Enter your Google Gemini API key
3. Add server connections from the **Dashboard**
4. Connect to a server and use the **Workspace** for AI-assisted terminal

## License

MIT
