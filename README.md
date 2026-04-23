# PDF Toolkit

A fast, browser-based PDF tool for merging, splitting, and reordering pages. Built with Next.js, React, and pdf-lib — all processing happens locally in your browser.

## Features

- **Merge**: Combine multiple PDFs into one
- **Split**: Extract a range of pages from a PDF
- **Reorder**: Rearrange pages with drag-and-drop (or arrow buttons)
- **No uploads**: Everything stays in your browser — your files never leave your device
- **Free & unlimited**: No accounts, no file size limits

## Getting Started

### Prerequisites
- Node.js 18+ and npm

### Setup

```bash
npm install
cp .env.example .env.local
# Edit .env.local and add your ANTHROPIC_API_KEY (optional — toolkit works without it)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Development

```bash
npm run dev    # Start dev server
npm run build  # Build for production
npm start      # Run production build
npm run lint   # Run linter
```

## Deployment

Deploy to Vercel in seconds:

1. Push this repo to GitHub
2. Import the repo in the [Vercel dashboard](https://vercel.com/new)
3. (Optional) Add `ANTHROPIC_API_KEY` env var if you add AI features
4. Deploy

## Technology

- **Framework**: Next.js 14 (App Router)
- **UI**: React 18 + Tailwind CSS
- **PDF handling**: pdf-lib
- **Styling**: Tailwind CSS 3.4
- **Language**: TypeScript

## Safety & Privacy

- All PDF processing happens in your browser — nothing is sent to any server
- No file uploads, no tracking, no analytics
- Your files are completely private

## License

MIT
