import { useState, useRef } from 'react';
import { UploadCloud, RefreshCw, X, Plus, Link2, Unlink, Maximize2, RotateCcw } from 'lucide-react';
import UPNG from 'upng-js';

type ImageItem = {
  id: string;
  file: File;
  originalUrl: string;
  originalWidth: number;
  originalHeight: number;
  compressedUrl: string | null;
  compressedSize: number | null;
  outputWidth?: number | null;
  outputHeight?: number | null;
};

export default function ImageCompressor() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [quality, setQuality] = useState(0.82);
  const [isCompressing, setIsCompressing] = useState(false);
  
  // Resize Dimensions state
  const [enableResize, setEnableResize] = useState(false);
  const [keepRatio, setKeepRatio] = useState(true);
  const [widthInput, setWidthInput] = useState<string>('');
  const [heightInput, setHeightInput] = useState<string>('');
  const [currentRatio, setCurrentRatio] = useState<number>(1);
  const [lastEdited, setLastEdited] = useState<'width' | 'height'>('width');
  
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files).filter(
        f => f.type.match('image/jpeg') || f.type.match('image/png')
      );

      const loadedItems: ImageItem[] = await Promise.all(
        files.map(file => {
          return new Promise<ImageItem>((resolve) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
              const width = img.naturalWidth || img.width;
              const height = img.naturalHeight || img.height;
              resolve({
                id: Math.random().toString(36).substring(7),
                file,
                originalUrl: url,
                originalWidth: width,
                originalHeight: height,
                compressedUrl: null,
                compressedSize: null
              });
            };
            img.onerror = () => {
              resolve({
                id: Math.random().toString(36).substring(7),
                file,
                originalUrl: url,
                originalWidth: 0,
                originalHeight: 0,
                compressedUrl: null,
                compressedSize: null
              });
            };
            img.src = url;
          });
        })
      );

      setImages(prev => {
        const combined = [...prev, ...loadedItems];
        // If this is the first image or dimension input is empty, initialize dimensions
        if (prev.length === 0 && loadedItems.length > 0) {
          const first = loadedItems[0];
          if (first.originalWidth > 0 && first.originalHeight > 0) {
            setWidthInput(String(first.originalWidth));
            setHeightInput(String(first.originalHeight));
            setCurrentRatio(first.originalWidth / first.originalHeight);
          }
        }
        return combined;
      });
    }
    // reset input
    e.target.value = '';
  };

  const handleWidthChange = (val: string) => {
    setWidthInput(val);
    setLastEdited('width');
    const w = parseFloat(val);
    if (keepRatio && currentRatio > 0 && !isNaN(w) && w > 0) {
      const calculatedH = Math.round(w / currentRatio);
      setHeightInput(String(calculatedH));
    }
  };

  const handleHeightChange = (val: string) => {
    setHeightInput(val);
    setLastEdited('height');
    const h = parseFloat(val);
    if (keepRatio && currentRatio > 0 && !isNaN(h) && h > 0) {
      const calculatedW = Math.round(h * currentRatio);
      setWidthInput(String(calculatedW));
    }
  };

  const handleToggleKeepRatio = () => {
    const next = !keepRatio;
    setKeepRatio(next);
    if (next) {
      const w = parseFloat(widthInput);
      const h = parseFloat(heightInput);
      if (!isNaN(w) && !isNaN(h) && w > 0 && h > 0) {
        setCurrentRatio(w / h);
      } else if (images.length > 0 && images[0].originalWidth && images[0].originalHeight) {
        setCurrentRatio(images[0].originalWidth / images[0].originalHeight);
      }
    }
  };

  const handlePreset = (percent: number) => {
    const baseW = images[0]?.originalWidth || parseFloat(widthInput) || 1200;
    const baseH = images[0]?.originalHeight || parseFloat(heightInput) || 800;
    const newW = Math.round(baseW * (percent / 100));
    const newH = Math.round(baseH * (percent / 100));
    setWidthInput(String(newW));
    setHeightInput(String(newH));
    if (baseW > 0 && baseH > 0) {
      setCurrentRatio(baseW / baseH);
    }
  };

  const removeImage = (id: string) => {
    setImages(prev => {
      const filtered = prev.filter(img => {
        if (img.id === id) {
          if (img.compressedUrl && img.compressedUrl.startsWith('blob:')) {
            URL.revokeObjectURL(img.compressedUrl);
          }
          return false;
        }
        return true;
      });
      return filtered;
    });
  };

  const removeAll = () => {
    images.forEach(img => {
       if (img.compressedUrl && img.compressedUrl.startsWith('blob:')) {
         URL.revokeObjectURL(img.compressedUrl);
       }
    });
    setImages([]);
  };

  const compressImages = async () => {
    if (images.length === 0) return;
    setIsCompressing(true);

    const canvas = canvasRef.current;
    if (!canvas) {
      setIsCompressing(false);
      return;
    }
    
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setIsCompressing(false);
      return;
    }

    const updatedImages = [...images];

    for (let i = 0; i < updatedImages.length; i++) {
        const item = updatedImages[i];
        if (!item.originalUrl) continue;

        try {
            const img = new Image();
            img.src = item.originalUrl;
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
            });

            const naturalW = img.naturalWidth || img.width;
            const naturalH = img.naturalHeight || img.height;

            let targetWidth = naturalW;
            let targetHeight = naturalH;

            if (enableResize) {
              const w = parseFloat(widthInput);
              const h = parseFloat(heightInput);

              if (keepRatio) {
                const imgRatio = naturalW / naturalH;
                if (lastEdited === 'height' && !isNaN(h) && h > 0) {
                  targetHeight = Math.round(h);
                  targetWidth = Math.round(h * imgRatio);
                } else if (!isNaN(w) && w > 0) {
                  targetWidth = Math.round(w);
                  targetHeight = Math.round(w / imgRatio);
                }
              } else {
                if (!isNaN(w) && w > 0) targetWidth = Math.round(w);
                if (!isNaN(h) && h > 0) targetHeight = Math.round(h);
              }
            }

            targetWidth = Math.max(1, targetWidth);
            targetHeight = Math.max(1, targetHeight);

            canvas.width = targetWidth;
            canvas.height = targetHeight;
            
            // Clear canvas to ensure transparency is handled correctly
            ctx.clearRect(0, 0, targetWidth, targetHeight);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

            let compressedUrl = '';
            let fileSize = 0;

            if (item.file.type === 'image/png') {
                // Use UPNG for PNG quantization
                const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
                
                // Map quality (0.1 - 1.0) to number of colors (2 to 256)
                const cnum = Math.max(2, Math.floor(quality * 256));
                
                // UPNG.encode expects an array of buffers
                const compressedBuffer = UPNG.encode([imageData.data.buffer], targetWidth, targetHeight, cnum);
                const blob = new Blob([compressedBuffer], { type: 'image/png' });
                
                // Cleanup previous compressed URL if exists
                if (item.compressedUrl && item.compressedUrl.startsWith('blob:')) {
                    URL.revokeObjectURL(item.compressedUrl);
                }
                
                compressedUrl = URL.createObjectURL(blob);
                fileSize = blob.size;
            } else {
                // Default to JPEG for others
                compressedUrl = canvas.toDataURL('image/jpeg', quality);
                const base64Length = compressedUrl.length - (compressedUrl.indexOf(',') + 1);
                const padding = (compressedUrl.charAt(compressedUrl.length - 2) === '=') ? 2 : ((compressedUrl.charAt(compressedUrl.length - 1) === '=') ? 1 : 0);
                fileSize = (base64Length * 0.75) - padding;
            }

            updatedImages[i] = {
                ...item,
                compressedUrl: compressedUrl,
                compressedSize: fileSize,
                outputWidth: targetWidth,
                outputHeight: targetHeight
            };
        } catch (error) {
            console.error('Error compressing image:', item.file.name, error);
        }
    }
    
    setImages(updatedImages);
    setIsCompressing(false);
  };

  return (
    <div className="flex-1 flex flex-col gap-6 h-full">
      
      {images.length === 0 ? (
        <div className="flex-1 border border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center bg-white/[0.01] relative overflow-hidden group min-h-[400px]">
          <input
            type="file"
            multiple
            accept="image/jpeg, image/png"
            onChange={handleFileChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
            title="Drag or click to upload"
          />
          <div className="text-center p-8 z-10 transition-transform group-hover:scale-105">
            <div className="mb-6 inline-flex p-6 bg-white/[0.03] rounded-full border border-white/5">
              <UploadCloud className="w-10 h-10 opacity-20" />
            </div>
            <p className="text-sm font-serif italic opacity-60 mb-1">Awaiting media input</p>
            <p className="text-[10px] uppercase tracking-widest opacity-20">Drag multiple JPG/PNG here</p>
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-white/[0.02] pointer-events-none"></div>
        </div>
      ) : (
        <div className="flex flex-col gap-6 flex-1">
          {/* Top Control Bar with Compression & Dimension Resize */}
          <div className="border border-slate-800 p-6 rounded-3xl bg-slate-900/50 flex flex-col gap-6">
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              
              {/* Compression Quality */}
              <div className="flex flex-col gap-3 p-4 bg-slate-950/60 border border-slate-800/80 rounded-2xl">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Kualitas Kompresi</span>
                  </div>
                  <span className="text-lg font-serif italic text-emerald-400">{Math.round(quality * 100)}%</span>
                </div>
                <div className="relative flex items-center w-full h-2 my-1">
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.01"
                    value={quality}
                    onChange={(e) => setQuality(parseFloat(e.target.value))}
                    className="w-full h-[3px] bg-slate-800 rounded-full appearance-none outline-none z-10 cursor-pointer accent-emerald-400"
                  />
                </div>
                <div className="flex justify-between text-[9px] uppercase tracking-wider text-slate-500 font-medium">
                  <span>Ukuran Lebih Kecil (10%)</span>
                  <span>Kualitas Tinggi (100%)</span>
                </div>
              </div>

              {/* Resize Dimensions Panel */}
              <div className="flex flex-col gap-3 p-4 bg-slate-950/60 border border-slate-800/80 rounded-2xl">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Ubah Dimensi (Resize)</span>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={enableResize}
                      onChange={(e) => setEnableResize(e.target.checked)}
                      className="rounded accent-emerald-500 w-3.5 h-3.5 cursor-pointer"
                    />
                    <span className="text-xs text-slate-300 font-medium">Aktifkan</span>
                  </label>
                </div>

                <div className={`flex flex-col gap-3 transition-opacity ${enableResize ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
                  {/* Inputs: Width, Link/Keep Ratio, Height */}
                  <div className="flex items-center gap-2">
                    
                    {/* Width input */}
                    <div className="flex-1 flex flex-col gap-1">
                      <div className="flex justify-between text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                        <span>Lebar</span>
                      </div>
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          min="1"
                          placeholder="Lebar"
                          value={widthInput}
                          onChange={(e) => handleWidthChange(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 pr-8 text-xs font-mono text-white focus:border-emerald-500/50 outline-none transition-colors"
                        />
                        <span className="absolute right-2.5 text-[10px] text-slate-500 font-mono pointer-events-none">px</span>
                      </div>
                    </div>

                    {/* Keep Ratio Toggle Button */}
                    <div className="flex flex-col items-center justify-end pt-4 shrink-0">
                      <button
                        type="button"
                        onClick={handleToggleKeepRatio}
                        title={keepRatio ? "Keep Ratio Aktif (Klik untuk matikan)" : "Keep Ratio Nonaktif (Klik untuk aktifkan)"}
                        className={`p-2.5 rounded-xl border transition-all flex items-center justify-center ${
                          keepRatio 
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.2)]' 
                            : 'bg-slate-900 border-slate-700 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {keepRatio ? <Link2 className="w-4 h-4" /> : <Unlink className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Height input */}
                    <div className="flex-1 flex flex-col gap-1">
                      <div className="flex justify-between text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                        <span>Tinggi</span>
                      </div>
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          min="1"
                          placeholder="Tinggi"
                          value={heightInput}
                          onChange={(e) => handleHeightChange(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-2 pr-8 text-xs font-mono text-white focus:border-emerald-500/50 outline-none transition-colors"
                        />
                        <span className="absolute right-2.5 text-[10px] text-slate-500 font-mono pointer-events-none">px</span>
                      </div>
                    </div>
                  </div>

                  {/* Keep Ratio Indicator & Quick Presets */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/60">
                    <div className="flex items-center gap-1.5 text-[10px]">
                      <span className={`w-1.5 h-1.5 rounded-full ${keepRatio ? 'bg-emerald-400 shadow-[0_0_6px_rgba(16,185,129,0.6)]' : 'bg-slate-600'}`}></span>
                      <span className={keepRatio ? 'text-emerald-400 font-medium' : 'text-slate-500'}>
                        {keepRatio ? 'Keep ratio aktif (otomatis hitung tinggi/lebar)' : 'Keep ratio nonaktif'}
                      </span>
                    </div>
                    
                    {/* Preset buttons */}
                    <div className="flex items-center gap-1">
                      <span className="text-[9px] uppercase tracking-wider text-slate-500 mr-1">Skala:</span>
                      {[25, 50, 75, 100].map(pct => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => handlePreset(pct)}
                          className="px-2 py-0.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[9px] font-mono hover:text-white transition-colors"
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

              </div>

            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800/60">
              <div className="text-xs text-slate-400">
                <span className="font-medium text-white">{images.length}</span> gambar siap diproses
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button 
                  onClick={removeAll}
                  className="px-5 py-2.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 text-[10px] font-bold uppercase tracking-widest rounded-full transition-colors flex-1 sm:flex-none text-center"
                >
                  Clear All
                </button>
                <button
                  onClick={compressImages}
                  disabled={isCompressing}
                  className="px-7 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-bold uppercase tracking-widest rounded-full transition-all disabled:opacity-50 flex items-center justify-center gap-2 flex-1 sm:flex-none shadow-[0_0_15px_rgba(16,185,129,0.25)]"
                >
                  {isCompressing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : null}
                  {isCompressing ? 'Memproses...' : 'Proses Gambar'}
                </button>
              </div>
            </div>

          </div>

          {/* Grid of Images */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 overflow-y-auto custom-scrollbar pb-6">
            
            {images.map(img => (
              <div key={img.id} className="border border-slate-800 bg-slate-900 rounded-2xl p-4 flex flex-col gap-4 relative group">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col overflow-hidden">
                    <span className="text-[11px] font-medium truncate" title={img.file.name}>{img.file.name}</span>
                    <span className="text-[9px] uppercase tracking-widest opacity-40">{formatSize(img.file.size)}</span>
                  </div>
                  <button 
                    onClick={() => removeImage(img.id)}
                    className="p-1.5 bg-white/5 hover:bg-white/10 rounded-full text-white/50 hover:text-white transition-colors shrink-0"
                    title="Hapus gambar"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>

                {/* Preview Thumbnail */}
                <div className="h-32 bg-[#020617] rounded-xl overflow-hidden relative border border-slate-800">
                  <img src={img.compressedUrl || img.originalUrl} alt={img.file.name} className="w-full h-full object-contain" />
                </div>

                {/* Dimensions Info */}
                <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 flex flex-col gap-1 text-[10px] font-mono">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-[9px] uppercase tracking-wider text-slate-500 font-sans font-bold">Dimensi Asli:</span>
                    <span>{img.originalWidth > 0 ? `${img.originalWidth} × ${img.originalHeight} px` : 'Loading...'}</span>
                  </div>
                  {enableResize && (
                    <div className="flex items-center justify-between text-emerald-400 pt-1 border-t border-slate-800/60">
                      <span className="text-[9px] uppercase tracking-wider text-slate-500 font-sans font-bold">Dimensi Baru:</span>
                      <span>
                        {img.outputWidth 
                          ? `${img.outputWidth} × ${img.outputHeight} px` 
                          : widthInput && heightInput 
                            ? `~${widthInput} × ${heightInput} px`
                            : '-'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Footer Data */}
                <div className="flex items-center justify-between">
                  <span className="text-[9px] uppercase tracking-widest opacity-60">Ukuran Baru:</span>
                  <span className={`text-[11px] font-medium ${img.compressedSize ? 'text-emerald-400' : 'text-gray-500'}`}>
                    {img.compressedSize ? formatSize(img.compressedSize) : 'Pending...'}
                  </span>
                </div>

                {/* Download Button - exact original file name as required */}
                {img.compressedUrl && (
                  <a
                    href={img.compressedUrl}
                    download={img.file.name}
                    className="mt-auto py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 text-center text-[9px] font-bold uppercase tracking-[0.2em] rounded-xl transition-all"
                  >
                    Download
                  </a>
                )}
              </div>
            ))}

            {/* Add More Button */}
            <div className="border border-dashed border-slate-700 bg-slate-900/30 hover:bg-slate-800/50 rounded-2xl p-4 flex flex-col gap-4 relative transition-colors min-h-[220px] flex items-center justify-center">
               <input
                  type="file"
                  multiple
                  accept="image/jpeg, image/png"
                  onChange={handleFileChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  title="Add more images"
                />
                <div className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center opacity-40 mb-2">
                  <Plus className="w-5 h-5" />
                </div>
                <span className="text-[10px] uppercase tracking-widest opacity-40">Add Images</span>
            </div>

          </div>
        </div>
      )}
      
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}

