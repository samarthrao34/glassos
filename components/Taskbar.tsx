import React from 'react';
import { useOS } from '../context/OSContext';
import { AppId } from '../types';

const DOCK_APPS: { id: AppId; icon: string; name: string, color: string }[] = [
  { id: 'terminal', icon: 'M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2M4 9V5a2 2 0 012-2h12a2 2 0 012 2v4M4 12v2m16-2v2M4 12h16m-16 0h16', name: 'Terminal', color: 'bg-black' },
  { id: 'browser', icon: 'M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9', name: 'Web', color: 'bg-blue-500' },
  { id: 'files', icon: 'M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z', name: 'Files', color: 'bg-yellow-500' },
  { id: 'ai-companion', icon: 'M13 10V3L4 14h7v7l9-11h-7z', name: 'NeuralCore', color: 'bg-gradient-to-tr from-cyan-400 to-purple-500' },
  { id: 'settings', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065zM15 12a3 3 0 11-6 0 3 3 0 016 0z', name: 'Settings', color: 'bg-gray-500' },
  { id: 'shortcuts', icon: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z', name: 'Shortcuts', color: 'bg-indigo-500' },
];

const Taskbar: React.FC = () => {
  const { toggleApp, windows, activeWindowId } = useOS();

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
      <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/10 backdrop-blur-2xl border border-white/20 shadow-2xl shadow-black/50 transition-all hover:scale-[1.02]">
        {DOCK_APPS.map((app) => {
          const isOpen = windows.some(w => w.appId === app.id);
          const isActive = activeWindowId && windows.find(w => w.id === activeWindowId)?.appId === app.id;
          
          return (
            <div key={app.id} className="group relative flex flex-col items-center">
              <button
                onClick={() => toggleApp(app.id)}
                className={`w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-lg transition-all duration-300 ease-out hover:-translate-y-2 hover:scale-110 ${app.color} ${isOpen ? 'ring-2 ring-white/30' : ''}`}
              >
                {/* Fallback to simple SVGs for icon independence */}
                <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d={app.icon} />
                </svg>
              </button>
              
              {/* Tooltip */}
              <span className="absolute -top-10 left-1/2 -translate-x-1/2 px-2 py-1 bg-black/80 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-white/10">
                {app.name}
              </span>

              {/* Indicator dot */}
              {isOpen && (
                <div className={`absolute -bottom-2 w-1.5 h-1.5 rounded-full ${isActive ? 'bg-cyan-400' : 'bg-white/50'}`}></div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Taskbar;
