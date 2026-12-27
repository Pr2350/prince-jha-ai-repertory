import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'PRINCE JHA AI REPERTORY', description: 'AI-assisted homeopathic case analysis and repertorisation workspace.', applicationName: 'PRINCE JHA AI REPERTORY', manifest: '/manifest.webmanifest' };
export const viewport: Viewport = { themeColor: '#101c33', width: 'device-width', initialScale: 1 };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
