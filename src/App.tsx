import { useState } from 'react';
import ImageCompressor from './components/ImageCompressor';
import AudioTranscriber from './components/AudioTranscriber';
import { LayoutDashboard, FileImage, Mic } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'image' | 'transcribe'>('image');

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
            <span className="text-[9px] uppercase tracking-[0.2em] text-emerald-500 font-bold">Media Studio</span>
          </div>
        </div>

        <nav className="flex-1 p-4 flex flex-col gap-2 overflow-y-auto">
          <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2 mt-4 px-3">Utilities</div>
          
          <button 
            onClick={() => setActiveTab('image')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-medium text-left ${
              activeTab === 'image' 
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
            }`}
          >
            <FileImage className="w-4 h-4" />
            Image Compressor
          </button>

          <button 
            onClick={() => setActiveTab('transcribe')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-medium text-left ${
              activeTab === 'transcribe' 
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Mic className="w-4 h-4" />
            Audio Transcriber
          </button>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-[calc(100vh-auto)] md:h-screen overflow-hidden bg-slate-950">
        {activeTab === 'image' && (
          <div className="h-full overflow-y-auto p-4 sm:p-8 flex flex-col gap-6">
            <div className="flex flex-col gap-2 mb-4">
              <h2 className="text-3xl font-serif tracking-tight text-white">Image Compressor</h2>
              <p className="text-sm text-slate-400">Compress and clean up images before publishing.</p>
            </div>
            <ImageCompressor />
          </div>
        )}

        {activeTab === 'transcribe' && (
          <div className="h-full overflow-y-auto p-4 sm:p-8 flex flex-col gap-6">
            <div className="flex flex-col gap-2 mb-4">
              <h2 className="text-3xl font-serif tracking-tight text-white">Audio Transcriber</h2>
              <p className="text-sm text-slate-400">Transcribe voice and speech recordings to text using Whisper.</p>
            </div>
            <AudioTranscriber />
          </div>
        )}
      </main>
    </div>
  );
}
