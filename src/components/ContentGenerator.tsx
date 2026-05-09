import { useState, useEffect, useRef } from 'react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { RefreshCw, Download, Edit3, Image as ImageIcon, Wand2, Upload, Instagram, Plus, Trash2 } from 'lucide-react';
import { toPng } from 'html-to-image';

type SlideData = {
  id: string;
  headline: string;
  body: string;
};

type RatioType = '1:1' | '4:5' | '9:16';
type TypographyType = 'serif' | 'sans' | 'display';

export default function ContentGenerator({ apiKeyProp, modelProp }: { apiKeyProp: string, modelProp: string }) {
  const [topic, setTopic] = useState('');
  const [contentType, setContentType] = useState('Microvlog');
  const [ratio, setRatio] = useState<RatioType>('4:5');
  const [typography, setTypography] = useState<TypographyType>('sans');
  const [fontSizePx, setFontSizePx] = useState<number>(20);
  const [paddingPx, setPaddingPx] = useState<number>(40);
  const [slideCount, setSlideCount] = useState(3);
  const [watermark, setWatermark] = useState('');
  const [socialHandle, setSocialHandle] = useState('@qbstudio');
  const [outroCta, setOutroCta] = useState('If you found this helpful,\nDrop a follow!');
  
  const [slides, setSlides] = useState<SlideData[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Microvlog background processing
  const [bgImage, setBgImage] = useState<string | null>(null);
  const [imagePrompt, setImagePrompt] = useState<string>('');
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const savedWatermark = localStorage.getItem('qb_watermark');
    if (savedWatermark) setWatermark(savedWatermark);
  }, []);

  const handleWatermarkChange = (val: string) => {
    setWatermark(val);
    localStorage.setItem('qb_watermark', val);
  };

  const handleGenerate = async () => {
    if (!apiKeyProp) {
      setError('Harap masukkan API Key terlebih dahulu di sidebar kiri.');
      return;
    }
    if (!topic && !bgImage) {
      setError('Topik konten tidak boleh kosong, atau lampirkan gambar sebagai referensi.');
      return;
    }
    
    setIsGenerating(true);
    setError(null);
    if (topic) setImagePrompt(`Cinematic concept for: ${topic}`);

    try {
      console.log(`[ContentGen] Memulai pembuatan konten ${contentType} menggunakan model: ${modelProp}`);
      
      const genAI = new GoogleGenerativeAI(apiKeyProp);
      const model = genAI.getGenerativeModel(
        { model: modelProp },
        { baseUrl: "https://ai.sumopod.com" }
      );

      const prompt = `Buat konten draf untuk ${contentType} ${topic ? `tentang topik "${topic}"` : 'berdasarkan gambar/desain yang dilampirkan'}.
Jumlah slide yang dibutuhkan: ${slideCount}.
Setiap slide harus memiliki:
- headline (Max 5-7 kata, bisa dikosongkan jika tidak relevan)
- body (Narasi utama, maksimal 3 kalimat)

Berikan output dalam format JSON berupa array of objects. Format objek:
{
  "id": "string unik",
  "headline": "string",
  "body": "string"
}
TIDAK BOLEH ADA teks lain selain JSON response (tidak perlu markdown code block).`;

      const parts: any[] = [{ text: prompt }];

      // If user uploaded a background image, use it as context for generation
      if (bgImage) {
        const mimeType = bgImage.split(';')[0].split(':')[1];
        const base64Data = bgImage.split(',')[1];
        console.log(`[ContentGen] Melampirkan gambar context (${mimeType}, length: ${base64Data.length})`);
        
        parts.push({
          inlineData: {
            data: base64Data,
            mimeType: mimeType
          }
        });
      }

      console.log('[ContentGen] Mengirim request ke Sumopod API...');
      const result = await model.generateContent(parts);
      const response = await result.response;
      let textContent = response.text() || '';
      textContent = textContent.replace(/```json/gi, '').replace(/```/gi, '').trim();
      
      const parsedData = JSON.parse(textContent);
      
      if (Array.isArray(parsedData)) {
        setSlides(parsedData);
      } else {
        throw new Error('Format JSON tidak sesuai array.');
      }
      
    } catch (err: any) {
      console.error(err);
      setError(`Gagal membuat konten: ${err.message || 'Unknown error'}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!apiKeyProp) return;
    if (!imagePrompt) return;

    setIsGeneratingImage(true);
    setError(null);

    try {
      // NOTE: Gemini SDK currently does not support direct image generation.
      // This is a placeholder for when it does or for a different integration.
      // For now, we will suggest the user to use a real image generation service.
      throw new Error('Image generation is currently not supported via the Gemini API SDK in this environment. Please upload an image manually.');
    } catch (err: any) {
      console.error(err);
      setError(`Gagal membuat gambar: ${err.message || 'Unknown error'}`);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            if (ev.target?.result) setBgImage(ev.target.result as string);
        };
        reader.readAsDataURL(file);
    }
  };

  const addSlide = () => {
    setSlides([...slides, { id: Date.now().toString(), headline: '', body: '' }]);
  };

  const removeSlide = (index: number) => {
    const newSlides = [...slides];
    newSlides.splice(index, 1);
    setSlides(newSlides);
  };

  const updateSlide = (index: number, field: keyof SlideData, value: string) => {
    const newSlides = [...slides];
    newSlides[index] = { ...newSlides[index], [field]: value };
    setSlides(newSlides);
  };

  const handleDownloadAll = async () => {
    try {
        setError(null);
        for (let i = 0; i <= slides.length; i++) {
            const slideRef = previewRefs.current[i];
            if (slideRef) {
              await new Promise(r => setTimeout(r, 200)); 
              const url = await toPng(slideRef, {
                  pixelRatio: 2,
                  backgroundColor: '#0f172a',
                  cacheBust: true,
                  style: {
                    transform: 'scale(1)',
                  }
              });
              const a = document.createElement('a');
              a.href = url;
              a.download = i === 0 ? 'cover.png' : (i === slides.length ? 'outro.png' : `slide-${i}.png`);
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
            }
        }
    } catch (err: any) {
        console.error("Download error:", err);
        setError(`Gagal mengunduh: ${err.message || String(err)}`);
    }
  };

  const getContainerClasses = () => {
    switch(ratio) {
      case '1:1': return 'aspect-square w-[360px] flex-shrink-0';
      case '4:5': return 'aspect-[4/5] w-[360px] flex-shrink-0';
      case '9:16': return 'aspect-[9/16] w-[360px] flex-shrink-0';
      default: return 'aspect-square w-[360px] flex-shrink-0';
    }
  };

  const getFontClasses = () => {
    switch(typography) {
      case 'serif': return 'font-serif tracking-normal';
      case 'sans': return 'font-sans tracking-tight';
      case 'display': return 'font-mono uppercase tracking-tighter';
      default: return 'font-sans tracking-tight';
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-full">
      {/* Sidebar Configuration */}
      <div className="w-full lg:w-[320px] border-b lg:border-b-0 lg:border-r border-slate-800 p-6 flex flex-col gap-6 bg-slate-900/80 shrink-0 overflow-y-auto">
        <h3 className="text-emerald-400 font-bold uppercase tracking-widest text-[10px]">Data Content</h3>
        
        <div className="space-y-4 text-sm">
          <div>
            <label className="block text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">Topik Konten</label>
            <input 
              type="text" 
              value={topic}
              onChange={e => setTopic(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 resize-none text-slate-200 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all font-medium text-sm"
              placeholder="Contoh: Keutamaan Sedekah"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
                <label className="block text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">Tipe</label>
                <div className="relative">
                    <select 
                        value={contentType} 
                        onChange={e => setContentType(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all appearance-none font-medium text-sm"
                    >
                        <option value="Microvlog">Microvlog</option>
                        <option value="Comic Strip">Comic Strip</option>
                    </select>
                </div>
            </div>
            <div>
                <label className="block text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">Slides</label>
                <input 
                    type="number" 
                    min="1" max="10"
                    value={slideCount}
                    onChange={e => setSlideCount(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all font-medium text-sm"
                />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">Ratio Artboard</label>
            <div className="relative">
                <select 
                    value={ratio} 
                    onChange={e => setRatio(e.target.value as RatioType)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all appearance-none font-medium text-sm"
                >
                    <option value="4:5">4:5 (Portrait Feed)</option>
                    <option value="9:16">9:16 (Story / Reels)</option>
                    <option value="1:1">1:1 (Square Feed)</option>
                </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">Typography & Styles</label>
            <div className="space-y-4">
                <div className="relative">
                    <select 
                        value={typography} 
                        onChange={e => setTypography(e.target.value as TypographyType)}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all appearance-none font-medium text-sm"
                    >
                        <option value="sans">Modern Sans</option>
                        <option value="serif">Elegant Serif</option>
                        <option value="display">Bold Display</option>
                    </select>
                </div>
                <div>
                    <label className="flex justify-between items-center text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">
                        <span>Font Size ({fontSizePx}px)</span>
                    </label>
                    <input 
                        type="range" 
                        min="12" 
                        max="48" 
                        value={fontSizePx} 
                        onChange={e => setFontSizePx(Number(e.target.value))}
                        className="w-full accent-emerald-500"
                    />
                </div>
                <div>
                    <label className="flex justify-between items-center text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">
                        <span>Horizontal Padding ({paddingPx}px)</span>
                    </label>
                    <input 
                        type="range" 
                        min="16" 
                        max="80" 
                        value={paddingPx} 
                        onChange={e => setPaddingPx(Number(e.target.value))}
                        className="w-full accent-emerald-500"
                    />
                </div>
            </div>
          </div>

          <div>
            <label className="block text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">Watermark Akun</label>
            <input 
              type="text" 
              value={watermark}
              onChange={e => handleWatermarkChange(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all font-medium text-sm"
              placeholder="@quranbest"
            />
          </div>

          <div>
            <label className="block text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">Social Hub Handle</label>
            <input 
              type="text" 
              value={socialHandle}
              onChange={e => setSocialHandle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all font-medium text-sm"
              placeholder="@qbstudio"
            />
          </div>

          <div>
            <label className="block text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">Outro CTA Text</label>
            <textarea 
              value={outroCta}
              onChange={e => setOutroCta(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-200 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all font-medium text-sm resize-none"
              rows={2}
              placeholder="If you found this helpful, Drop a follow!"
            />
          </div>
        </div>

        <div className="mt-4 pt-6 border-t border-slate-800/60">
            <button 
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-[0_0_15px_rgba(16,185,129,0.15)] hover:shadow-[0_0_20px_rgba(16,185,129,0.3)] text-sm tracking-wide"
            >
            {isGenerating ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Edit3 className="w-5 h-5" />}
            {isGenerating ? 'Menganalisis...' : 'Generate Idea'}
            </button>
        </div>
        
        {error && (
            <div className="text-red-400 text-xs bg-red-500/10 p-4 rounded-xl border border-red-500/20 leading-relaxed font-mono">
                {error}
            </div>
        )}
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-w-0 bg-slate-950">
          <>
              {/* Panel Wording Editor */}
                <div className="w-full lg:w-[400px] border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-900/50 flex flex-col shrink-0">
                    <div className="p-4 border-b border-slate-800 flex items-center justify-between shrink-0 bg-slate-900/80 backdrop-blur-md sticky top-0 z-10">
                        <h3 className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">Editor Draf</h3>
                        <span className="text-slate-500 text-xs font-mono">{slides.length} slides</span>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
                        {/* Cover Image Settings (Khusus Microvlog) */}
                        {contentType === 'Microvlog' && (
                            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 shadow-lg">
                                <div className="flex items-center gap-2 mb-4">
                                    <ImageIcon className="w-4 h-4 text-amber-500" />
                                    <h4 className="text-xs font-bold uppercase tracking-widest text-slate-300">Cover Image / Background</h4>
                                </div>
                                
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-[10px] uppercase font-bold text-slate-500 mb-2">Prompt (Visual)</label>
                                        <textarea
                                            value={imagePrompt}
                                            onChange={e => setImagePrompt(e.target.value)}
                                            rows={2}
                                            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-slate-300 text-xs focus:border-emerald-500/50 outline-none resize-none"
                                            placeholder="Deskripsi visual untuk cover..."
                                        />
                                    </div>
                                    <div className="flex gap-2">
                                        <button 
                                            onClick={handleGenerateImage}
                                            disabled={isGeneratingImage || !imagePrompt}
                                            className="flex-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border border-amber-500/20 py-2.5 rounded-xl text-xs font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                                        >
                                            {isGeneratingImage ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
                                            {isGeneratingImage ? 'Generating...' : 'AI Image'}
                                        </button>
                                        <button 
                                            onClick={() => fileInputRef.current?.click()}
                                            className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2"
                                        >
                                            <Upload className="w-3.5 h-3.5" />
                                            Upload
                                        </button>
                                        <input 
                                            type="file" 
                                            ref={fileInputRef} 
                                            onChange={handleFileUpload}
                                            className="hidden" 
                                            accept="image/*" 
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Wording List */}
                        {slides.map((slide, index) => (
                            <div key={slide.id} className="relative pl-6 pb-2 border-l-2 border-slate-800 focus-within:border-emerald-500/50 transition-colors">
                                <div className="absolute -left-[12px] top-0 bg-slate-800 text-slate-400 text-[9px] px-1.5 min-w-6 h-6 rounded-full flex items-center justify-center font-bold z-10 uppercase tracking-tighter shadow-lg ring-1 ring-slate-700">
                                    {index === 0 ? 'Cover' : index}
                                </div>
                                
                                <div className="flex flex-col gap-3">
                                    <div className="flex items-center gap-2">
                                        <input
                                            value={slide.headline}
                                            onChange={e => updateSlide(index, 'headline', e.target.value)}
                                            placeholder="Headline (Opsional)"
                                            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-amber-400 font-bold text-sm focus:border-amber-500/50 outline-none transition-colors"
                                        />
                                        <button 
                                            onClick={() => removeSlide(index)}
                                            className="bg-slate-900 border border-slate-800 hover:bg-red-500/10 hover:border-red-500/30 text-slate-400 hover:text-red-400 p-2.5 rounded-lg transition-colors shrink-0 flex items-center justify-center"
                                            title="Hapus Slide"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <textarea
                                        value={slide.body}
                                        onChange={e => updateSlide(index, 'body', e.target.value)}
                                        placeholder="Body Text"
                                        rows={3}
                                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-slate-300 text-sm focus:border-emerald-500/50 outline-none resize-none transition-colors leading-relaxed"
                                    />
                                </div>
                            </div>
                        ))}
                        
                        <button 
                            onClick={addSlide}
                            className="w-full py-3.5 border-2 border-dashed border-slate-800 rounded-xl text-slate-400 font-bold text-sm hover:border-emerald-500/50 hover:text-emerald-400 transition-colors flex items-center justify-center gap-2"
                        >
                            <Plus className="w-5 h-5" />
                            Tambah Slide
                        </button>
                    </div>
                </div>

                {/* Panel Live Preview Canvas */}
                <div className="flex-1 flex flex-col min-w-0 bg-slate-950/50">
                    <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/80 backdrop-blur-md sticky top-0 z-10 shrink-0">
                        <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Live Preview</h3>
                        <button 
                            onClick={handleDownloadAll}
                            className="bg-emerald-500 text-slate-950 hover:bg-emerald-400 px-5 py-2.5 rounded-xl text-[10px] font-bold flex items-center gap-2 uppercase tracking-widest transition-all shadow-lg shadow-emerald-500/20"
                        >
                            <Download className="w-4 h-4" /> Download All
                        </button>
                    </div>
                    
                    <div className="flex-1 overflow-x-auto overflow-y-auto custom-scrollbar">
                        <div className="flex flex-nowrap lg:flex-wrap gap-8 justify-center items-center bg-[#111] p-10 min-w-max lg:min-w-0 pb-20">
                            {[...slides, { id: 'outro-slide', isOutro: true } as any].map((slide, index) => {
                                // Determine styling based on Microvlog rules
                                const isMicrovlog = contentType === 'Microvlog';
                                const isFirstSlide = index === 0;
                                const isOutroSlide = slide.isOutro === true;
                                const hasBg = isMicrovlog && !!bgImage;

                                return (
                                    <div key={index} className="flex flex-col gap-3 group">
                                        
                                        <div 
                                            ref={el => { previewRefs.current[index] = el; }}
                                            className={`${getContainerClasses()} ${getFontClasses()} border border-[#1e293b] rounded-3xl shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] flex flex-col relative overflow-hidden bg-[#0f172a] transition-transform`}
                                            style={{ paddingLeft: `${paddingPx}px`, paddingRight: `${paddingPx}px` }}
                                        >
                                            {/* Microvlog Render Logic */}
                                            {isMicrovlog ? (
                                                <>
                                                    {/* Background Layer */}
                                                    {hasBg ? (
                                                        <div className="absolute inset-0 z-0">
                                                            <img 
                                                                src={bgImage} 
                                                                alt="Background" 
                                                                className={`w-full h-full object-cover origin-center ${!isFirstSlide ? 'blur-md scale-110 opacity-60' : ''}`}
                                                                crossOrigin={bgImage && bgImage.startsWith('data:') ? undefined : 'anonymous'}
                                                            />
                                                            {/* Overlay for readability on blurred slides */}
                                                            {!isFirstSlide && (
                                                                <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-[#0f172a]/80 to-[#0f172a]/40"></div>
                                                            )}
                                                            {isFirstSlide && (
                                                                 <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-[#020617]/60 to-transparent"></div>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="absolute inset-0 bg-[#0f172a] z-0 flex items-center justify-center opacity-10">
                                                            <ImageIcon className="w-16 h-16" />
                                                        </div>
                                                    )}

                                                    {/* Content Layer with strict margins (Safe Area) */}
                                                    <div className="relative z-10 flex flex-col h-full py-8 sm:py-10">
                                                        {isOutroSlide ? (
                                                            <div className="flex flex-col h-full items-center justify-center text-center">
                                                                <h2 className="break-words whitespace-normal font-bold text-[#ffffff] mb-8 leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] w-full"
                                                                    style={{ fontSize: `${fontSizePx * 1.5}px` }}>
                                                                    {outroCta}
                                                                </h2>
                                                                {socialHandle && (
                                                                     <div className="flex items-center gap-3 mt-4 bg-[#020617]/50 px-5 py-3 rounded-2xl border border-[#ffffff]/10 backdrop-blur-sm self-center">
                                                                         <div className={`flex items-center gap-3 ${watermark ? 'border-r border-[#ffffff]/20 pr-4' : ''}`}>
                                                                             <Instagram className="w-5 h-5 text-pink-500" />
                                                                             <svg viewBox="0 0 448 512" fill="currentColor" className="w-4 h-4 text-white">
                                                                                 <path d="M448,209.91a210.06,210.06,0,0,1-122.77-39.25V349.38A162.55,162.55,0,1,1,185,188.31V278.2a74.62,74.62,0,1,0,52.23,71.18V0l88,0a121.18,121.18,0,0,0,1.86,22.17h0A122.18,122.18,0,0,0,381,102.39a121.43,121.43,0,0,0,67,20.14Z"/>
                                                                             </svg>
                                                                             <span className="text-[#ffffff] font-bold tracking-wide" style={{ fontSize: `${fontSizePx * 0.9}px` }}>
                                                                                 {socialHandle}
                                                                             </span>
                                                                         </div>
                                                                         {watermark && (
                                                                             <div className="pl-1">
                                                                                 <span className="text-[#ffffff]/60 font-bold uppercase tracking-widest" style={{ fontSize: `${fontSizePx * 0.6}px` }}>
                                                                                     {watermark}
                                                                                 </span>
                                                                             </div>
                                                                         )}
                                                                     </div>
                                                                )}
                                                            </div>
                                                        ) : isFirstSlide ? (
                                                            // Slide 1: Focus on Headline and Header vibe
                                                            <div className="mt-auto flex flex-col mb-4">
                                                                 {slide.headline && (
                                                                    <h2 className="break-words whitespace-normal font-bold text-[#ffffff] mb-4 leading-[1.1] drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]"
                                                                        style={{ fontSize: `${fontSizePx * 1.8}px` }}>
                                                                        {slide.headline}
                                                                    </h2>
                                                                )}
                                                                {slide.body && (
                                                                     <p className="break-words whitespace-normal text-[#e2e8f0]/90 leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] font-medium"
                                                                         style={{ fontSize: `${fontSizePx}px` }}>
                                                                        {slide.body}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            // Slide 2..N: Clean text overlay
                                                            <div className="flex flex-col h-full items-center justify-center text-center">
                                                                {slide.headline && (
                                                                    <h2 className="break-words whitespace-normal font-bold text-[#fbbf24] mb-6 leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] pb-6 border-b border-[#ffffff]/10 w-[80%]"
                                                                        style={{ fontSize: `${fontSizePx * 1.5}px` }}>
                                                                        {slide.headline}
                                                                    </h2>
                                                                )}
                                                                <p className="break-words whitespace-normal text-[#ffffff] leading-relaxed font-medium drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]"
                                                                    style={{ fontSize: `${fontSizePx}px` }}>
                                                                    {slide.body}
                                                                </p>
                                                            </div>
                                                        )}
                                                    </div>
                                                </>

                                            ) : (
                                                /* Comic Strip / Standard Logic */
                                                <>
                                                    <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none z-0">
                                                        <div className="w-48 h-48 rounded-full bg-[#10b981] blur-3xl mix-blend-screen"></div>
                                                    </div>
                                                    
                                                    <div className="relative z-10 flex flex-col h-full py-8 sm:py-10">
                                                        {isOutroSlide ? (
                                                            <div className="flex flex-col h-full items-center justify-center text-center">
                                                                <h2 className="break-words whitespace-normal font-bold text-[#fbbf24] mb-8 leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] w-full"
                                                                    style={{ fontSize: `${fontSizePx * 1.5}px` }}>
                                                                    {outroCta}
                                                                </h2>
                                                                {socialHandle && (
                                                                     <div className="flex items-center gap-3 mt-4 bg-[#020617]/50 px-5 py-3 rounded-2xl border border-[#10b981]/20 backdrop-blur-sm self-center">
                                                                         <div className={`flex items-center gap-3 ${watermark ? 'border-r border-[#10b981]/20 pr-4' : ''}`}>
                                                                             <Instagram className="w-5 h-5 text-pink-500" />
                                                                             <svg viewBox="0 0 448 512" fill="currentColor" className="w-4 h-4 text-[#e2e8f0]">
                                                                                 <path d="M448,209.91a210.06,210.06,0,0,1-122.77-39.25V349.38A162.55,162.55,0,1,1,185,188.31V278.2a74.62,74.62,0,1,0,52.23,71.18V0l88,0a121.18,121.18,0,0,0,1.86,22.17h0A122.18,122.18,0,0,0,381,102.39a121.43,121.43,0,0,0,67,20.14Z"/>
                                                                             </svg>
                                                                             <span className="text-[#e2e8f0] font-bold tracking-wide" style={{ fontSize: `${fontSizePx * 0.9}px` }}>
                                                                                 {socialHandle}
                                                                             </span>
                                                                         </div>
                                                                         {watermark && (
                                                                             <div className="pl-1">
                                                                                 <span className="text-[#10b981]/80 font-bold uppercase tracking-widest" style={{ fontSize: `${fontSizePx * 0.6}px` }}>
                                                                                     {watermark}
                                                                                 </span>
                                                                             </div>
                                                                         )}
                                                                     </div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <>
                                                                {slide.headline && (
                                                                    <h2 className="break-words whitespace-normal font-bold text-[#fbbf24] mb-6 leading-[1.15]"
                                                                        style={{ fontSize: `${fontSizePx * 1.5}px` }}>
                                                                        {slide.headline}
                                                                    </h2>
                                                                )}
                                                                <div className="break-words whitespace-normal text-[#e2e8f0] leading-[1.6] flex-1"
                                                                     style={{ fontSize: `${fontSizePx}px` }}>
                                                                    {slide.body}
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                </>
                                            )}

                                            {/* Watermark Section (Fixed at bottom for all EXCEPT outro) */}
                                            {(watermark && !isOutroSlide) && (
                                                <div className="absolute bottom-[24px] left-0 right-0 flex justify-center items-center text-[10px] uppercase tracking-widest font-sans font-bold z-20">
                                                    <span className="text-[#ffffff]/60 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">{watermark}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
          </>
      </div>
    </div>
  );
}

