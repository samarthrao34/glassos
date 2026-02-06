import React from 'react';
import { useOS } from '../../context/OSContext';
import { WALLPAPERS } from '../../constants';

const Settings: React.FC = () => {
  const { setWallpaper, wallpaper } = useOS();

  return (
    <div className="h-full w-full bg-slate-900/90 text-white p-8">
      <h2 className="text-2xl font-semibold mb-6">System Preferences</h2>
      
      <div className="mb-8">
        <h3 className="text-sm uppercase tracking-wider text-gray-500 font-bold mb-4">Desktop Background</h3>
        <div className="grid grid-cols-3 gap-4">
          {Object.entries(WALLPAPERS).map(([name, url]) => (
            <button
              key={name}
              onClick={() => setWallpaper(url)}
              className={`relative aspect-video rounded-lg overflow-hidden border-2 transition-all ${
                wallpaper === url ? 'border-cyan-500 scale-105 shadow-xl shadow-cyan-500/20' : 'border-transparent hover:border-white/30'
              }`}
            >
              <img src={url} alt={name} className="w-full h-full object-cover" />
              <div className="absolute bottom-0 left-0 right-0 bg-black/50 backdrop-blur-sm p-2 text-xs font-medium capitalize">
                {name}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-8">
        <h3 className="text-sm uppercase tracking-wider text-gray-500 font-bold mb-4">System Info</h3>
        <div className="bg-white/5 rounded-xl border border-white/10 p-6 space-y-4">
           <div className="flex justify-between border-b border-white/5 pb-2">
             <span className="text-gray-400">OS Version</span>
             <span className="font-mono text-cyan-300">GlassOS 1.0.0 (Arch Rolling)</span>
           </div>
           <div className="flex justify-between border-b border-white/5 pb-2">
             <span className="text-gray-400">Kernel</span>
             <span className="font-mono text-cyan-300">6.8.9-arch1-1-glass</span>
           </div>
           <div className="flex justify-between border-b border-white/5 pb-2">
             <span className="text-gray-400">CPU</span>
             <span className="font-mono text-cyan-300">Simulated Neural Core</span>
           </div>
           <div className="flex justify-between">
             <span className="text-gray-400">Memory</span>
             <span className="font-mono text-cyan-300">16 GB (Virtual)</span>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
