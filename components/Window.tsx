import React, { useState, useRef, useEffect } from 'react';
import { WindowState } from '../types';
import { useOS } from '../context/OSContext';

interface WindowProps {
  window: WindowState;
  children: React.ReactNode;
}

const Window: React.FC<WindowProps> = ({ window, children }) => {
  const { focusWindow, closeWindow, minimizeWindow, maximizeWindow, updateWindowPosition } = useOS();
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const windowRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = (e: React.MouseEvent) => {
    focusWindow(window.id);
    if (!window.isMaximized) {
      setIsDragging(true);
      const rect = windowRef.current?.getBoundingClientRect();
      if (rect) {
        setDragOffset({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging && !window.isMaximized) {
        updateWindowPosition(window.id, e.clientX - dragOffset.x, e.clientY - dragOffset.y);
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, window.id, dragOffset, updateWindowPosition, window.isMaximized]);

  if (window.isMinimized) return null;

  return (
    <div
      ref={windowRef}
      className={`absolute flex flex-col overflow-hidden transition-all duration-200 ease-out border border-white/20 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] ${
        window.isMaximized 
          ? 'top-8 left-0 w-screen h-[calc(100vh-2rem-5rem)] rounded-none border-none' // Adjust height for top bar and dock
          : ''
      }`}
      style={{
        width: window.isMaximized ? '100%' : window.size.width,
        height: window.isMaximized ? 'calc(100vh - 5rem)' : window.size.height,
        left: window.isMaximized ? 0 : window.position.x,
        top: window.isMaximized ? '32px' : window.position.y, // 32px is top bar height
        zIndex: window.zIndex,
        backdropFilter: 'blur(20px)',
        backgroundColor: 'rgba(20, 20, 30, 0.65)', // Dark glass
      }}
      onClick={() => focusWindow(window.id)}
    >
      {/* Title Bar */}
      <div 
        className="h-10 flex items-center justify-between px-4 bg-white/5 border-b border-white/10 select-none cursor-default"
        onMouseDown={handleMouseDown}
        onDoubleClick={() => maximizeWindow(window.id)}
      >
        <div className="flex items-center gap-2 group">
           <button 
             onClick={(e) => { e.stopPropagation(); closeWindow(window.id); }}
             className="w-3 h-3 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center text-[8px] text-black/50 opacity-100 transition-all"
           >
           </button>
           <button 
             onClick={(e) => { e.stopPropagation(); minimizeWindow(window.id); }}
             className="w-3 h-3 rounded-full bg-yellow-500 hover:bg-yellow-400 transition-all"
           ></button>
           <button 
             onClick={(e) => { e.stopPropagation(); maximizeWindow(window.id); }}
             className="w-3 h-3 rounded-full bg-green-500 hover:bg-green-400 transition-all"
           ></button>
        </div>
        <div className="text-xs font-medium text-white/70 tracking-wide font-mono">
          {window.title}
        </div>
        <div className="w-10"></div> {/* Spacer for centering */}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto relative">
        {children}
      </div>
    </div>
  );
};

export default Window;
