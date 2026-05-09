import { useState, useEffect } from 'react';
import ImageCompressor from './components/ImageCompressor';
import AIChecker from './components/AIChecker';
import ContentGenerator from './components/ContentGenerator';
import { LayoutDashboard, FileImage, ShieldCheck, PenTool, Key } from 'lucide-react';

export default function App() {
  const [apiKey, setApiKey] = useState('');
  const [activeTab, setActiveTab] = useState<'image' | 'issue' | 'content'>('content');
  const [selectedModel, setSelectedModel] = useState('gemini-1.5-flash');

  useEffect(() => {
    // Load saved settings from LocalStorage on mount
    const savedKey = localStorage.getItem('gemini_api_key');
    const savedModel = localStorage.getItem('selected_ai_model');
    if (savedKey) setApiKey(savedKey);
    if (savedModel) setSelectedModel(savedModel);
  }, []);

  const saveApiKey = (key: string) => {
    localStorage.setItem('gemini_api_key', key);
    setApiKey(key);
  };

  const handleModelChange = (model: string) => {
    localStorage.setItem('selected_ai_model', model);
    setSelectedModel(model);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col md:flex-row font-sans overflow-hidden">
      
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-[#0f172a] border-b md:border-b-0 md:border-r border-slate-800 flex flex-col shrink-0">
        <div className="p-6 flex items-baseline gap-3 border-b border-slate-800">
          <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center shrink-0">
            <LayoutDashboard className="w-5 h-5 text-slate-900" />
          </div>
          <div className="flex flex-col">
            <h1 className="text-xl font-bold tracking-tight text-white uppercase font-sans">QB EDITO</h1>
            <span className="text-[9px] uppercase tracking-[0.2em] text-emerald-500 font-bold">Content Studio</span>
          </div>
        </div>

        <nav className="flex-1 p-4 flex flex-col gap-2 overflow-y-auto">
          <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 mt-4 px-3">Utilities</div>
          
          <button 
            onClick={() => setActiveTab('image')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-medium ${activeTab === 'image' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'}`}
          >
            <FileImage className="w-4 h-4" />
            Image Optimizer
          </button>
          
          <button 
            onClick={() => setActiveTab('issue')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-medium ${activeTab === 'issue' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'}`}
          >
            <ShieldCheck className="w-4 h-4" />
            QA Checker
          </button>

          <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 mt-6 px-3">Creative</div>

          <button 
            onClick={() => setActiveTab('content')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-medium ${activeTab === 'content' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'}`}
          >
            <PenTool className="w-4 h-4" />
            Content Generator
          </button>

        </nav>

        <div className="p-6 border-t border-slate-800 flex flex-col gap-4">
            <div className="bg-slate-900 px-4 py-3 rounded-xl border border-slate-800 flex flex-col gap-2 focus-within:border-emerald-500/50 transition-colors">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-1">
                <PenTool className="w-3 h-3" />
                <span>Pilih Model AI</span>
              </div>
              <select 
                value={selectedModel}
                onChange={(e) => handleModelChange(e.target.value)}
                className="bg-transparent border-none outline-none text-xs w-full text-slate-300 appearance-none cursor-pointer focus:ring-0"
              >
                <option value="gemini-1.5-flash">gemini-1.5-flash</option>
                <option value="gemini-1.5-pro">gemini-1.5-pro</option>
                <option value="gpt-4o">gpt-4o</option>
                <option value="gpt-4o-mini">gpt-4o-mini</option>
                <option value="claude-3-5-sonnet">claude-3-5-sonnet</option>
              </select>
            </div>

            <div className="bg-slate-900 px-4 py-3 rounded-xl border border-slate-800 flex flex-col gap-2 focus-within:border-emerald-500/50 transition-colors">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-1">
                <Key className="w-3 h-3" />
                <span>API Key</span>
                <div className={`ml-auto w-1.5 h-1.5 rounded-full ${apiKey ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'}`}></div>
              </div>
              <input 
                type="password" 
                placeholder="SUMOPOD_API_KEY" 
                value={apiKey}
                onChange={(e) => saveApiKey(e.target.value)}
                className="bg-transparent border-none outline-none text-xs w-full text-slate-300 placeholder:text-slate-600 font-mono"
              />
            </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-[calc(100vh-auto)] md:h-screen overflow-hidden bg-slate-950">
        {activeTab === 'image' && (
           <div className="h-full overflow-y-auto p-4 sm:p-8 flex flex-col gap-6">
              <div className="flex flex-col gap-2 mb-4">
                <h2 className="text-3xl font-serif tracking-tight text-white">Image Optimizer</h2>
                <p className="text-sm text-slate-400">Compress and clean up images before publishing.</p>
              </div>
              <ImageCompressor />
           </div>
        )}
        
        {activeTab === 'issue' && (
          <div className="h-full overflow-y-auto p-4 sm:p-8 flex flex-col gap-6">
              <div className="flex flex-col gap-2 mb-4">
                <h2 className="text-3xl font-serif tracking-tight text-white">QA Checker</h2>
                <p className="text-sm text-slate-400">AI-powered linguistic analysis and fact-checking.</p>
              </div>
              <div className="flex-1 min-h-[600px]">
                <AIChecker apiKeyProp={apiKey} modelProp={selectedModel} />
              </div>
           </div>
        )}

        {activeTab === 'content' && (
          <div className="h-full flex flex-col">
            <ContentGenerator apiKeyProp={apiKey} modelProp={selectedModel} />
          </div>
        )}
      </main>
    </div>
  );
}
