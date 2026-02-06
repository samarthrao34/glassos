export const WALLPAPERS = {
  abstract: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop",
  arch: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=2670&auto=format&fit=crop", // Cyberpunk vibe
  nature: "https://images.unsplash.com/photo-1472214103451-9374bd1c798e?q=80&w=2670&auto=format&fit=crop"
};

export const DEFAULT_WALLPAPER = WALLPAPERS.abstract;

export const INITIAL_WINDOW_SIZE = { width: 800, height: 600 };
export const INITIAL_WINDOW_POS = { x: 100, y: 100 };

export const KEYBINDINGS = [
  { keys: "Alt + T", action: "Open Terminal", command: "terminal" },
  { keys: "Alt + Space", action: "Ask AI", command: "ai-companion" },
  { keys: "Alt + S", action: "Settings", command: "settings" },
  { keys: "Alt + /", action: "Shortcuts Help", command: "shortcuts" },
  { keys: "Alt + W", action: "Close Focused Window", command: "close-active" },
  { keys: "Alt + M", action: "Minimize Focused", command: "minimize-active" },
];
