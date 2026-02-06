import React from 'react';
import { useOS } from '../context/OSContext';
import SystemBar from './SystemBar';
import Taskbar from './Taskbar';
import Window from './Window';
import Terminal from './apps/Terminal';
import AICompanion from './apps/AICompanion';
import Settings from './apps/Settings';
import ShortcutsHelp from './apps/ShortcutsHelp';

const Desktop: React.FC = () => {
  const { wallpaper, windows } = useOS();

  const getAppContent = (appId: string) => {
    switch (appId) {
      case 'terminal': return <Terminal />;
      case 'ai-companion': return <AICompanion />;
      case 'settings': return <Settings />;
      case 'shortcuts': return <ShortcutsHelp />;
      case 'browser': return <div className="flex items-center justify-center h-full text-white/50 bg-slate-900">Web Browser Simulation (Iframe would go here)</div>;
      case 'files': return <div className="flex items-center justify-center h-full text-white/50 bg-slate-900">File Manager Simulation</div>;
      default: return <div className="p-4 text-white">App content not found</div>;
    }
  };

  return (
    <div 
      className="h-screen w-screen overflow-hidden bg-cover bg-center relative select-none"
      style={{ backgroundImage: `url(${wallpaper})` }}
    >
      {/* Overlay for better text readability */}
      <div className="absolute inset-0 bg-black/20 pointer-events-none" />

      <SystemBar />

      <div className="relative z-10 w-full h-full pt-8 pb-20">
        {windows.map((window) => (
          <Window key={window.id} window={window}>
            {getAppContent(window.appId)}
          </Window>
        ))}
      </div>

      <Taskbar />

      {/* Desktop Context Hint */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white/10 font-bold text-9xl pointer-events-none blur-sm">
        ARCH
      </div>
    </div>
  );
};

export default Desktop;
