import { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';
import { RefreshCw, Download, Edit3, Image as ImageIcon, Wand2, Upload } from 'lucide-react';
import html2canvas from 'html2canvas';

type SlideData = {
  id: string;
  headline: string;
  body: string;
  cta: string;
};

type RatioType = '1:1' | '4:5' | '9:16';
type TypographyType = 'serif' | 'sans' | 'display';

export default function ContentGenerator({ apiKeyProp }: { apiKeyProp: string }) {
  const [topic, setTopic] = useState('');
  const [contentType, setContentType] = useState('Microvlog');
  const [ratio, setRatio] = useState<RatioType>('4:5');
  const [typography, setTypography] = useState<TypographyType>('sans');
  const [slideCount, setSlideCount] = useState(3);
  const [watermark, setWatermark] = useState('');
  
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
    if (!topic) {
      setError('Topik konten tidak boleh kosong.');
      return;
    }
    
    setIsGenerating(true);
    setError(null);
    setImagePrompt(`Cinematic concept for: ${topic}`);

    try {
      const ai = new GoogleGenAI({ apiKey: apiKeyProp });
      const prompt = `Buat konten draf untuk ${contentType} tentang topik "${topic}".
Jumlah slide yang dibutuhkan: ${slideCount}.
Setiap slide harus memiliki:
- headline (Max 5-7 kata, bisa dikosongkan jika tidak relevan)
- body (Narasi utama, maksimal 3 kalimat)
- cta (Call to action atau penutup, diutamakan untuk slide terakhir)

Berikan output dalam format JSON berupa array of objects. Format objek:
{
  "id": "string unik",
  "headline": "string",
  "body": "string",
  "cta": "string"
}
TIDAK BOLEH ADA teks lain selain JSON response (tidak perlu markdown code block).`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            temperature: 0.7
        }
      });

      let textContent = response.text || '';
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

    let mappedRatio = '1:1';
    if (ratio === '4:5') mappedRatio = '3:4';
    if (ratio === '9:16') mappedRatio = '9:16';

    try {
      const ai = new GoogleGenAI({ apiKey: apiKeyProp });
      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-image-preview',
        contents: { parts: [{ text: imagePrompt + '. High quality, cinematic lighting, no text, clean composition' }]},
        config: {
          imageConfig: {
            aspectRatio: mappedRatio,
            imageSize: '1K'
          }
        }
      });

      let foundImage = false;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const base64 = part.inlineData.data;
          setBgImage(`data:image/jpeg;base64,${base64}`);
          foundImage = true;
          break;
        }
      }

      if (!foundImage) {
        throw new Error('No image returned by the model.');
      }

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

  const updateSlide = (index: number, field: keyof SlideData, value: string) => {
    const newSlides = [...slides];
    newSlides[index] = { ...newSlides[index], [field]: value };
    setSlides(newSlides);
  };

  const handleDownloadAll = async () => {
    try {
        setError(null);
        for (let i = 0; i < slides.length; i++) {
            const slideRef = previewRefs.current[i];
            if (slideRef) {
              await new Promise(r => setTimeout(r, 200)); 
              const canvas = await html2canvas(slideRef, {
                  scale: 2,
                  backgroundColor: '#0f172a',
                  useCORS: true,
                  allowTaint: true,
                  logging: false
              });
              const url = canvas.toDataURL('image/png');
              const a = document.createElement('a');
              a.href = url;
              a.download = `slide-${i + 1}.png`;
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
      case '1:1': return 'aspect-square w-full max-w-[400px] shrink-0';
      case '4:5': return 'aspect-[4/5] w-full max-w-[360px] shrink-0';
      case '9:16': return 'aspect-[9/16] w-full max-w-[320px] shrink-0';
      default: return 'aspect-square w-full shrink-0';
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
            <label className="block text-slate-400 text-[10px] uppercase font-bold tracking-wider mb-2">Typography</label>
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
        {slides.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 p-8 text-center bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 to-slate-950">
                <div className="w-20 h-20 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-6 shadow-2xl">
                    <ImageIcon className="w-8 h-8 opacity-40 text-emerald-500" />
                </div>
                <h3 className="text-xl font-bold tracking-tight text-slate-300">Workspace Kosong</h3>
                <p className="text-sm mt-3 max-w-sm text-slate-500 leading-relaxed">Pilih konfigurasi dan klik Generate Idea di panel navigasi untuk memulai draf teks & visual.</p>
            </div>
        ) : (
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
                            <div key={slide.id} className="relative pl-4 border-l-2 border-slate-800 focus-within:border-emerald-500/50 transition-colors">
                                <div className="absolute -left-[9px] top-0 bg-slate-800 text-slate-400 text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">{index + 1}</div>
                                
                                <div className="space-y-3">
                                    <input
                                        value={slide.headline}
                                        onChange={e => updateSlide(index, 'headline', e.target.value)}
                                        placeholder="Headline (Opsional)"
                                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-amber-400 font-bold text-sm focus:border-amber-500/50 outline-none transition-colors"
                                    />
                                    <textarea
                                        value={slide.body}
                                        onChange={e => updateSlide(index, 'body', e.target.value)}
                                        placeholder="Body Text"
                                        rows={3}
                                        className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-slate-300 text-sm focus:border-emerald-500/50 outline-none resize-none transition-colors leading-relaxed"
                                    />
                                    {slide.cta && (
                                         <input
                                            value={slide.cta}
                                            onChange={e => updateSlide(index, 'cta', e.target.value)}
                                            placeholder="Call to Action"
                                            className="w-full bg-emerald-500/5 border border-emerald-500/20 rounded-lg px-3 py-2 text-emerald-400 font-bold text-xs focus:border-emerald-500/50 outline-none uppercase tracking-wide transition-colors"
                                        />
                                    )}
                                </div>
                            </div>
                        ))}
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
                    
                    <div className="flex-1 overflow-x-auto overflow-y-auto p-8 custom-scrollbar">
                        <div className="flex flex-nowrap lg:flex-wrap gap-8 justify-start lg:justify-center items-start min-w-max lg:min-w-0 pb-12">
                            {slides.map((slide, index) => {
                                // Determine styling based on Microvlog rules
                                const isMicrovlog = contentType === 'Microvlog';
                                const isFirstSlide = index === 0;
                                const hasBg = isMicrovlog && !!bgImage;

                                return (
                                    <div key={index} className="flex flex-col gap-3 group">
                                        
                                        <div 
                                            ref={el => previewRefs.current[index] = el}
                                            className={`${getContainerClasses()} ${getFontClasses()} border border-[#1e293b] rounded-3xl shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] flex flex-col relative overflow-hidden bg-[#0f172a] transition-transform`}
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
                                                    <div className="relative z-10 flex flex-col h-full p-8 sm:p-10">
                                                        {isFirstSlide ? (
                                                            // Slide 1: Focus on Headline and Header vibe
                                                            <div className="mt-auto flex flex-col mb-4">
                                                                 {slide.headline && (
                                                                    <h2 className="text-3xl sm:text-4xl font-bold text-[#ffffff] mb-4 leading-[1.1] drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                                                                        {slide.headline}
                                                                    </h2>
                                                                )}
                                                                {slide.body && (
                                                                     <p className="text-[#e2e8f0]/90 text-sm sm:text-base leading-relaxed drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] font-medium">
                                                                        {slide.body}
                                                                    </p>
                                                                )}
                                                                {slide.cta && (
                                                                    <div className="mt-6">
                                                                        <span className="inline-block px-5 py-3 bg-[#020617]/80 backdrop-blur-md border border-[#10b981]/40 text-[#34d399] font-bold text-[10px] uppercase tracking-widest rounded-xl shadow-[0_10px_15px_-3px_rgba(0,0,0,0.5)]">
                                                                            {slide.cta}
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            // Slide 2..N: Clean text overlay
                                                            <div className="flex flex-col h-full text-center">
                                                                {slide.headline && (
                                                                    <h2 className="text-2xl sm:text-3xl font-bold text-[#fbbf24] mt-2 mb-6 leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] pb-6 border-b border-[#ffffff]/10 mx-auto inline-block max-w-[80%]">
                                                                        {slide.headline}
                                                                    </h2>
                                                                )}
                                                                <div className="flex-1 flex flex-col justify-center">
                                                                    <p className="text-[#ffffff] text-lg sm:text-xl leading-relaxed font-medium drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] max-w-sm mx-auto">
                                                                        {slide.body}
                                                                    </p>
                                                                </div>
                                                                {slide.cta && (
                                                                    <div className="mt-6 mb-4">
                                                                        <span className="inline-block px-5 py-3 bg-[#020617]/80 backdrop-blur-md border border-[#10b981]/40 text-[#34d399] font-bold text-[10px] uppercase tracking-widest rounded-xl shadow-[0_10px_15px_-3px_rgba(0,0,0,0.5)]">
                                                                            {slide.cta}
                                                                        </span>
                                                                    </div>
                                                                )}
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
                                                    
                                                    <div className="relative z-10 flex flex-col h-full p-8 sm:p-10">
                                                        {slide.headline && (
                                                            <h2 className="text-2xl sm:text-3xl font-bold text-[#fbbf24] mb-6 leading-[1.15]">
                                                                {slide.headline}
                                                            </h2>
                                                        )}
                                                        <div className="text-[#e2e8f0] text-base sm:text-lg leading-[1.6] flex-1">
                                                            {slide.body}
                                                        </div>
                                                        {slide.cta && (
                                                            <div className="mt-auto mb-4 pt-8">
                                                                <span className="inline-block px-5 py-3 bg-[#020617]/80 backdrop-blur-md border border-[#10b981]/40 text-[#34d399] font-bold text-[10px] uppercase tracking-widest rounded-xl shadow-[0_10px_15px_-3px_rgba(0,0,0,0.5)]">
                                                                    {slide.cta}
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </>
                                            )}

                                            {/* Watermark Section (Fixed at bottom for all) */}
                                            {watermark && (
                                                <div className="absolute bottom-6 left-8 right-8 flex justify-between items-center text-[10px] uppercase tracking-widest font-sans font-bold z-20">
                                                    <span className="text-[#ffffff]/60 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">{watermark}</span>
                                                    <span className="text-[#10b981]/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">QB Studio</span>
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
        )}
      </div>
    </div>
  );
}

