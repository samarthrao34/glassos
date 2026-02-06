import React from 'react';

export type AppId = 'terminal' | 'ai-companion' | 'settings' | 'shortcuts' | 'browser' | 'files';

export interface WindowState {
  id: string;
  appId: AppId;
  title: string;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
  position: { x: number; y: number };
  size: { width: number; height: number };
}

export interface AppConfig {
  id: AppId;
  name: string;
  icon: string; // Emoji or SVG path
  defaultTitle: string;
  component: React.FC<any>;
}

export enum ThemeMode {
  LIGHT = 'LIGHT',
  DARK = 'DARK',
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}