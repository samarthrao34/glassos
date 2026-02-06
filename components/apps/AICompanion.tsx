import React, { useState, useRef, useEffect } from 'react';
import { sendMessageToGemini, ai, ChatMode } from '../../services/geminiService';
import { ChatMessage } from '../../types';
import { LiveServerMessage, Modality } from '@google/genai';

// --- Audio Utils for Live API ---
function float32ToInt16(float32: Float32Array): Int16Array {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    int16[i] = float32[i] * 32768;
  }
  return int16;
}

function base64ToUint8(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

const AICompanion: React.FC = () => {
  // --- UI State ---
  const [activeTab, setActiveTab] = useState<'text' | 'voice'>('text');
  const [chatMode, setChatMode] = useState<ChatMode>('smart');
  
  // --- Text Chat State ---
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '1', role: 'model', text: 'Greetings. I am NeuralCore. Select a mode to begin.', timestamp: Date.now() }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  // --- Live API State & Refs ---
  const [isLiveConnected, setIsLiveConnected] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string>('Offline');
  
  // Audio Refs
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const inputProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sessionRef = useRef<any>(null); // To hold the live session
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeTab]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      disconnectLive();
    };
  }, []);

  // --- Text Chat Handlers ---
  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    // Filter history for context window
    const history = messages
      .filter(m => m.text && !m.text.includes('Greetings')) 
      .map(m => ({ role: m.role, parts: m.text }));
    
    // Add user message to history implicitly by sending it last, but for proper context we rely on SDK/Service
    // The service reconstructs it.

    const responseText = await sendMessageToGemini(input, history, chatMode);
    
    const aiMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text: responseText || 'System error.', timestamp: Date.now() };
    setMessages(prev => [...prev, aiMsg]);
    setLoading(false);
  };

  // --- Live API Handlers ---
  const connectLive = async () => {
    try {
      setLiveStatus('Initializing Audio...');
      
      // 1. Setup Audio Contexts
      // Input: 16kHz as per guidelines for Gemini Live
      inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      // Output: 24kHz as per guidelines
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      setLiveStatus('Connecting to NeuralCore Live...');

      // 2. Connect to Gemini Live
      // Using 'gemini-2.5-flash-native-audio-preview-12-2025' for Native Audio
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }, // Zephyr, Puck, Charon, Kore, Fenrir
          },
          systemInstruction: "You are NeuralCore, a helpful and cool AI assistant for GlassOS.",
        },
        callbacks: {
            onopen: () => {
                setLiveStatus('Connected & Listening');
                setIsLiveConnected(true);

                // Setup Input Streaming
                if (!inputAudioContextRef.current || !mediaStreamRef.current) return;
                
                inputSourceRef.current = inputAudioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
                inputProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
                
                inputProcessorRef.current.onaudioprocess = (e) => {
                    const inputData = e.inputBuffer.getChannelData(0);
                    // Convert Float32 to Int16
                    const int16Data = float32ToInt16(inputData);
                    // Encode to base64
                    const base64Data = arrayBufferToBase64(int16Data.buffer);
                    
                    // Send to session
                    sessionPromise.then(session => {
                        session.sendRealtimeInput({
                            media: {
                                mimeType: 'audio/pcm;rate=16000',
                                data: base64Data
                            }
                        });
                    });
                };

                inputSourceRef.current.connect(inputProcessorRef.current);
                inputProcessorRef.current.connect(inputAudioContextRef.current.destination);
            },
            onmessage: async (msg: LiveServerMessage) => {
                const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                if (audioData && outputAudioContextRef.current) {
                    const ctx = outputAudioContextRef.current;
                    // Decode
                    const uint8 = base64ToUint8(audioData);
                    const int16 = new Int16Array(uint8.buffer);
                    const float32 = new Float32Array(int16.length);
                    for(let i=0; i<int16.length; i++) {
                        float32[i] = int16[i] / 32768.0;
                    }
                    
                    const buffer = ctx.createBuffer(1, float32.length, 24000);
                    buffer.getChannelData(0).set(float32);
                    
                    // Play
                    const source = ctx.createBufferSource();
                    source.buffer = buffer;
                    source.connect(ctx.destination);
                    
                    // Schedule
                    let startTime = nextStartTimeRef.current;
                    if (startTime < ctx.currentTime) startTime = ctx.currentTime;
                    source.start(startTime);
                    nextStartTimeRef.current = startTime + buffer.duration;
                    
                    activeSourcesRef.current.add(source);
                    source.onended = () => activeSourcesRef.current.delete(source);
                }

                if (msg.serverContent?.interrupted) {
                    // Stop all current audio if interrupted
                    activeSourcesRef.current.forEach(src => {
                        try { src.stop(); } catch(e){}
                    });
                    activeSourcesRef.current.clear();
                    nextStartTimeRef.current = 0;
                }
            },
            onclose: () => {
                setLiveStatus('Disconnected');
                setIsLiveConnected(false);
            },
            onerror: (err) => {
                console.error("Live API Error", err);
                setLiveStatus('Error: Check Console');
                setIsLiveConnected(false);
            }
        }
      });
      
      sessionRef.current = sessionPromise;

    } catch (e) {
      console.error(e);
      setLiveStatus('Failed to connect');
      setIsLiveConnected(false);
    }
  };

  const disconnectLive = () => {
    if (sessionRef.current) {
        // Since we can't easily call close() on the promise result synchronously here without tracking the resolved session,
        // we rely on the component teardown mostly. But if we stored the resolved session we could call .close().
        // The SDK might not expose a direct .close() on the promise wrapper easily in all contexts, 
        // but typically:
        sessionRef.current.then((s: any) => s.close && s.close());
    }
    
    // Stop tracks
    mediaStreamRef.current?.getTracks().forEach(t => t.stop());
    
    // Disconnect nodes
    inputSourceRef.current?.disconnect();
    inputProcessorRef.current?.disconnect();
    
    // Close Contexts
    inputAudioContextRef.current?.close();
    outputAudioContextRef.current?.close();
    
    setIsLiveConnected(false);
    setLiveStatus('Offline');
    
    // Reset refs
    inputAudioContextRef.current = null;
    outputAudioContextRef.current = null;
    mediaStreamRef.current = null;
    sessionRef.current = null;
    nextStartTimeRef.current = 0;
  };

  return (
    <div className="h-full w-full flex flex-col bg-gradient-to-b from-slate-900/80 to-black/80 text-white font-sans">
      
      {/* --- Header / Tabs --- */}
      <div className="flex items-center justify-between p-3 bg-white/5 border-b border-white/10">
        <div className="flex bg-black/40 rounded-lg p-1">
            <button 
                onClick={() => setActiveTab('text')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${activeTab === 'text' ? 'bg-cyan-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
            >
                Text Chat
            </button>
            <button 
                onClick={() => setActiveTab('voice')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-all flex items-center gap-1 ${activeTab === 'voice' ? 'bg-purple-600 text-white shadow' : 'text-gray-400 hover:text-white'}`}
            >
                <span>Live Voice</span>
                {isLiveConnected && <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"/>}
            </button>
        </div>

        {activeTab === 'text' && (
            <div className="flex gap-1">
                {[
                    { id: 'fast', label: '⚡ Fast', color: 'text-yellow-400' },
                    { id: 'smart', label: '🧠 Smart', color: 'text-cyan-400' },
                    { id: 'thinking', label: '💡 Deep Think', color: 'text-pink-400' }
                ].map((m) => (
                    <button
                        key={m.id}
                        onClick={() => setChatMode(m.id as ChatMode)}
                        className={`text-[10px] px-2 py-1 rounded border transition-all ${chatMode === m.id ? `bg-white/10 border-white/30 ${m.color}` : 'border-transparent text-gray-500 hover:text-gray-300'}`}
                    >
                        {m.label}
                    </button>
                ))}
            </div>
        )}
      </div>

      {/* --- Content Area --- */}
      <div className="flex-1 overflow-hidden relative">
        
        {/* TEXT MODE */}
        {activeTab === 'text' && (
            <div className="absolute inset-0 flex flex-col">
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div 
                        className={`max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed shadow-lg ${
                            msg.role === 'user' 
                            ? 'bg-blue-600/40 border border-blue-400/30 text-white rounded-br-none backdrop-blur-md' 
                            : 'bg-white/10 border border-white/10 text-gray-200 rounded-bl-none backdrop-blur-md'
                        }`}
                        >
                        <div className="font-bold text-[10px] mb-1 opacity-50 uppercase tracking-widest flex items-center gap-2">
                            {msg.role === 'user' ? 'YOU' : 'NEURAL CORE'}
                            {msg.role === 'model' && loading && msg.id === messages[messages.length-1].id && <span className="animate-pulse">...</span>}
                        </div>
                        <div className="markdown" dangerouslySetInnerHTML={{ __html: msg.text.replace(/\n/g, '<br/>') }} />
                        </div>
                    </div>
                    ))}
                    {loading && (
                        <div className="flex justify-start animate-pulse">
                            <div className="bg-white/5 border border-white/10 p-2 px-4 rounded-full text-xs text-cyan-400">
                                {chatMode === 'thinking' ? 'Reasoning deeply...' : 'Processing...'}
                            </div>
                        </div>
                    )}
                    <div ref={endRef} />
                </div>
                
                <div className="p-4 bg-black/20 border-t border-white/5">
                    <div className="relative">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder={`Message NeuralCore (${chatMode} mode)...`}
                        className="w-full bg-white/5 border border-white/10 rounded-full py-3 px-5 pr-12 text-sm focus:outline-none focus:bg-white/10 focus:border-cyan-500/50 transition-all placeholder:text-white/20"
                    />
                    <button 
                        onClick={handleSend}
                        disabled={loading}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-full hover:bg-white/10 text-cyan-400 transition-colors disabled:opacity-50"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                        </svg>
                    </button>
                    </div>
                </div>
            </div>
        )}

        {/* VOICE MODE */}
        {activeTab === 'voice' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center space-y-8 bg-gradient-to-t from-purple-900/20 to-transparent">
                
                {/* Visualizer Circle */}
                <div className={`relative w-40 h-40 rounded-full flex items-center justify-center transition-all duration-700 ${isLiveConnected ? 'shadow-[0_0_100px_rgba(168,85,247,0.4)]' : ''}`}>
                    <div className={`absolute inset-0 border-2 border-purple-500/30 rounded-full ${isLiveConnected ? 'animate-[spin_4s_linear_infinite]' : ''}`}></div>
                    <div className={`absolute inset-2 border border-cyan-500/20 rounded-full ${isLiveConnected ? 'animate-[spin_6s_linear_infinite_reverse]' : ''}`}></div>
                    
                    {/* Core Orb */}
                    <div className={`w-24 h-24 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 blur-md transition-all duration-500 ${isLiveConnected ? 'scale-110 opacity-100' : 'scale-90 opacity-30 grayscale'}`}></div>
                    
                    {/* Icon */}
                    <div className="absolute z-10 text-white drop-shadow-lg">
                         <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                        </svg>
                    </div>
                </div>

                <div className="space-y-2">
                    <h3 className="text-2xl font-light tracking-tight text-white/90">NeuralCore Live</h3>
                    <p className={`text-sm font-mono uppercase tracking-widest ${isLiveConnected ? 'text-green-400' : 'text-gray-500'}`}>
                        {liveStatus}
                    </p>
                </div>

                <button
                    onClick={isLiveConnected ? disconnectLive : connectLive}
                    className={`px-8 py-3 rounded-full text-sm font-semibold tracking-wide transition-all transform hover:scale-105 active:scale-95 shadow-lg ${
                        isLiveConnected 
                        ? 'bg-red-500/80 hover:bg-red-500 text-white' 
                        : 'bg-white text-black hover:bg-gray-200'
                    }`}
                >
                    {isLiveConnected ? 'Disconnect' : 'Start Conversation'}
                </button>

                {!isLiveConnected && (
                    <p className="text-xs text-white/30 max-w-xs">
                        Connect to have a real-time, low-latency voice conversation with Gemini 2.5.
                    </p>
                )}
            </div>
        )}

      </div>
    </div>
  );
};

export default AICompanion;
