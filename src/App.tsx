import { useState, useEffect } from 'react';
import ImageCompressor from './components/ImageCompressor';
import AIChecker from './components/AIChecker';

export default function App() {
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    // Load saved API key from LocalStorage on mount
    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) {
      setApiKey(savedKey);
    }
  }, []);

  const saveApiKey = (key: string) => {
    localStorage.setItem('gemini_api_key', key);
    setApiKey(key);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex flex-col font-sans overflow-x-hidden">
      <header className="p-4 sm:p-6 border-b border-white/10 flex flex-col sm:flex-row justify-between items-center bg-[#0F0F0F] gap-4">
        <div className="flex items-baseline gap-4">
          <h1 className="text-2xl sm:text-3xl font-serif italic tracking-tighter">Verbum & Visus</h1>
          <span className="text-[10px] uppercase tracking-[0.2em] opacity-40 hidden sm:inline-block">All-in-One Content Studio</span>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="bg-white/5 px-4 py-2 rounded-full border border-white/10 flex items-center gap-3 w-full sm:w-auto transition-colors focus-within:border-white/30">
            <div className={`w-1.5 h-1.5 rounded-full shadow-[0_0_8px_currentColor] ${apiKey ? 'bg-emerald-500 text-emerald-500' : 'bg-red-500 text-red-500'}`}></div>
            <input 
              type="password" 
              placeholder="ENTER GEMINI API KEY..." 
              value={apiKey}
              onChange={(e) => saveApiKey(e.target.value)}
              className="bg-transparent border-none outline-none text-[10px] w-full sm:w-56 placeholder:text-white/20 font-medium tracking-widest uppercase"
            />
          </div>
        </div>
      </header>

      <main className="flex-1 lg:grid lg:grid-cols-12 flex flex-col">
        <section className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-white/10 p-4 sm:p-8 flex flex-col gap-8 bg-[#0C0C0C]">
          <div className="flex items-baseline justify-between">
            <h2 className="text-4xl sm:text-5xl font-serif leading-none tracking-tighter">Visus</h2>
            <span className="text-[9px] uppercase tracking-[0.3em] opacity-30">Image Optimizer</span>
          </div>
          <ImageCompressor />
        </section>

        <section className="lg:col-span-7 p-4 sm:p-8 flex flex-col gap-8 bg-[#0A0A0A]">
          <div className="flex items-baseline justify-between">
            <h2 className="text-4xl sm:text-5xl font-serif leading-none tracking-tighter">Verbum</h2>
            <span className="text-[9px] uppercase tracking-[0.3em] opacity-30">AI Linguistic Analysis</span>
          </div>
          <AIChecker apiKeyProp={apiKey} />
        </section>
      </main>

      <footer className="p-6 sm:h-12 sm:px-8 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between text-[9px] opacity-30 bg-[#0A0A0A] font-medium tracking-[0.15em] uppercase gap-4 text-center sm:text-left">
        <div>Secure Browser-Level Processing (Client-Side)</div>
        <div className="flex flex-wrap justify-center gap-4 sm:gap-8">
          <span>Gemini Pro 1.5 Engine</span>
          <span>Latency: 0ms</span>
          <span>Session: LocalStorage</span>
        </div>
      </footer>
    </div>
  );
}
