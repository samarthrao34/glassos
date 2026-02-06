import React from 'react';
import { KEYBINDINGS } from '../../constants';

const ShortcutsHelp: React.FC = () => {
  return (
    <div className="h-full w-full bg-slate-900/90 text-white p-8 overflow-y-auto">
      <h2 className="text-3xl font-light mb-2 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">System Shortcuts</h2>
      <p className="text-white/50 mb-8 font-light">Master your workflow with these keyboard accelerators.</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {KEYBINDINGS.map((binding, idx) => (
          <div key={idx} className="flex items-center justify-between p-4 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 transition-colors group">
            <span className="text-gray-300 font-medium group-hover:text-white transition-colors">{binding.action}</span>
            <span className="flex gap-1">
              {binding.keys.split('+').map((k, i) => (
                <span key={i} className="px-2 py-1 bg-black/40 rounded border border-white/20 text-xs font-mono text-cyan-400 shadow-inner">
                  {k.trim()}
                </span>
              ))}
            </span>
          </div>
        ))}
      </div>
      
      <div className="mt-12 p-6 rounded-xl bg-gradient-to-br from-purple-900/20 to-blue-900/20 border border-white/5">
        <h3 className="text-lg font-medium mb-2 text-purple-300">Pro Tip</h3>
        <p className="text-sm text-gray-400 leading-relaxed">
            Use <span className="text-cyan-400 font-mono bg-black/30 px-1 rounded">Alt + Space</span> to instantly summon NeuralCore. It can open apps, answer Linux queries, and even tell you jokes to boost productivity.
        </p>
      </div>
    </div>
  );
};

export default ShortcutsHelp;
