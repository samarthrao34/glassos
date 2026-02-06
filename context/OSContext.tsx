import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AppId, WindowState } from '../types';
import { INITIAL_WINDOW_POS, INITIAL_WINDOW_SIZE } from '../constants';

interface OSContextType {
  windows: WindowState[];
  activeWindowId: string | null;
  wallpaper: string;
  openApp: (appId: AppId) => void;
  closeWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  maximizeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  setWallpaper: (url: string) => void;
  updateWindowPosition: (id: string, x: number, y: number) => void;
  toggleApp: (appId: AppId) => void;
}

const OSContext = createContext<OSContextType | undefined>(undefined);

export const OSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const [wallpaper, setWallpaper] = useState("https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop");
  const [highestZ, setHighestZ] = useState(10);

  const focusWindow = useCallback((id: string) => {
    setActiveWindowId(id);
    setWindows(prev => prev.map(w => {
      if (w.id === id) {
        return { ...w, zIndex: highestZ + 1, isMinimized: false };
      }
      return w;
    }));
    setHighestZ(prev => prev + 1);
  }, [highestZ]);

  const openApp = useCallback((appId: AppId) => {
    // Check if already open
    const existing = windows.find(w => w.appId === appId);
    if (existing) {
      if (existing.isMinimized) {
        setWindows(prev => prev.map(w => w.id === existing.id ? { ...w, isMinimized: false } : w));
      }
      focusWindow(existing.id);
      return;
    }

    const newWindow: WindowState = {
      id: `${appId}-${Date.now()}`,
      appId,
      title: appId.charAt(0).toUpperCase() + appId.slice(1),
      isOpen: true,
      isMinimized: false,
      isMaximized: false,
      zIndex: highestZ + 1,
      position: { ...INITIAL_WINDOW_POS, x: INITIAL_WINDOW_POS.x + (windows.length * 20), y: INITIAL_WINDOW_POS.y + (windows.length * 20) },
      size: INITIAL_WINDOW_SIZE,
    };

    setWindows(prev => [...prev, newWindow]);
    setActiveWindowId(newWindow.id);
    setHighestZ(prev => prev + 1);
  }, [windows, highestZ, focusWindow]);

  const toggleApp = useCallback((appId: AppId) => {
     const existing = windows.find(w => w.appId === appId);
     if (existing) {
         if (existing.isMinimized) {
             focusWindow(existing.id);
         } else if (activeWindowId === existing.id) {
             minimizeWindow(existing.id);
         } else {
             focusWindow(existing.id);
         }
     } else {
         openApp(appId);
     }
  }, [windows, activeWindowId, focusWindow, openApp]);

  const closeWindow = useCallback((id: string) => {
    setWindows(prev => prev.filter(w => w.id !== id));
    if (activeWindowId === id) setActiveWindowId(null);
  }, [activeWindowId]);

  const minimizeWindow = useCallback((id: string) => {
    setWindows(prev => prev.map(w => w.id === id ? { ...w, isMinimized: true } : w));
    if (activeWindowId === id) setActiveWindowId(null);
  }, [activeWindowId]);

  const maximizeWindow = useCallback((id: string) => {
    setWindows(prev => prev.map(w => w.id === id ? { ...w, isMaximized: !w.isMaximized } : w));
    focusWindow(id);
  }, [focusWindow]);

  const updateWindowPosition = useCallback((id: string, x: number, y: number) => {
    setWindows(prev => prev.map(w => w.id === id ? { ...w, position: { x, y } } : w));
  }, []);

  // Global Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key === 't') {
        e.preventDefault();
        openApp('terminal');
      }
      if (e.altKey && e.key === ' ') { // Space
        e.preventDefault();
        toggleApp('ai-companion');
      }
       if (e.altKey && e.key === 's') {
        e.preventDefault();
        openApp('settings');
      }
      if (e.altKey && e.key === '/') {
        e.preventDefault();
        openApp('shortcuts');
      }
      if (e.altKey && e.key === 'w') {
          e.preventDefault();
          if (activeWindowId) closeWindow(activeWindowId);
      }
       if (e.altKey && e.key === 'm') {
          e.preventDefault();
          if (activeWindowId) minimizeWindow(activeWindowId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openApp, toggleApp, activeWindowId, closeWindow, minimizeWindow]);

  return (
    <OSContext.Provider value={{
      windows,
      activeWindowId,
      wallpaper,
      openApp,
      closeWindow,
      minimizeWindow,
      maximizeWindow,
      focusWindow,
      setWallpaper,
      updateWindowPosition,
      toggleApp
    }}>
      {children}
    </OSContext.Provider>
  );
};

export const useOS = () => {
  const context = useContext(OSContext);
  if (!context) throw new Error("useOS must be used within OSProvider");
  return context;
};
