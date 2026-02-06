import { GoogleGenAI } from "@google/genai";

// Export the instance for use in Live API components
export const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `
You are NeuralCore, an advanced AI integrated directly into GlassOS, a futuristic Arch Linux-based operating system.
Your persona: Highly intelligent, slightly cyberpunk, helpful, and concise.
You have control over the simulated system context.
When users ask about Linux commands, prioritize Arch Linux specific commands (pacman, yay, systemctl).
If the user asks to "open terminal" or similar actions, you can suggest the keyboard shortcut (Alt+T).
Keep responses visually clean, using markdown.
`;

export type ChatMode = 'fast' | 'smart' | 'thinking';

export const sendMessageToGemini = async (
  message: string, 
  history: {role: string, parts: string}[],
  mode: ChatMode = 'smart'
) => {
  try {
    let model = 'gemini-3-pro-preview';
    let config: any = {
      systemInstruction: SYSTEM_INSTRUCTION,
    };

    // Model selection based on mode
    if (mode === 'fast') {
      model = 'gemini-flash-lite-latest';
    } else if (mode === 'thinking') {
      model = 'gemini-3-pro-preview';
      // Enable thinking mode with max budget
      config.thinkingConfig = { thinkingBudget: 32768 };
      // IMPORTANT: Do not set maxOutputTokens when using thinking budget as per guidelines
    } else {
        // Smart mode (default)
        model = 'gemini-3-pro-preview';
    }

    const chat = ai.chats.create({
      model: model,
      config: config,
      history: history.map(h => ({
        role: h.role,
        parts: [{ text: h.parts }]
      }))
    });

    const result = await chat.sendMessage({ message });
    return result.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "NeuralCore Connection Offline. Please check your API Key or network connection.";
  }
};
