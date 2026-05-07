import { useState, useRef } from 'react';
import { UploadCloud, RefreshCw, X, Plus } from 'lucide-react';
import UPNG from 'upng-js';

type ImageItem = {
  id: string;
  file: File;
  originalUrl: string;
  compressedUrl: string | null;
  compressedSize: number | null;
};

export default function ImageCompressor() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [quality, setQuality] = useState(0.82);
  const [isCompressing, setIsCompressing] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newItems: ImageItem[] = Array.from(e.target.files)
        .filter(f => f.type.match('image/jpeg') || f.type.match('image/png'))
        .map(file => ({
          id: Math.random().toString(36).substring(7),
          file,
          originalUrl: URL.createObjectURL(file),
          compressedUrl: null,
          compressedSize: null
        }));
      setImages(prev => [...prev, ...newItems]);
    }
    // reset input
    e.target.value = '';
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

            canvas.width = img.width;
            canvas.height = img.height;
            
            // Clear canvas to ensure transparency is handled correctly
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            let compressedUrl = '';
            let fileSize = 0;

            if (item.file.type === 'image/png') {
                // Use UPNG for PNG quantization
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                
                // Map quality (0.1 - 1.0) to number of colors (2 to 256)
                // 0 means lossless in some implementations, but here we want quantization
                const cnum = Math.max(2, Math.floor(quality * 256));
                
                // UPNG.encode expects an array of buffers
                const compressedBuffer = UPNG.encode([imageData.data.buffer], canvas.width, canvas.height, cnum);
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
                compressedSize: fileSize
            };
        } catch (error) {
            console.error('Error compressing image:', item.file.name, error);
        }
    }
    
    setImages(updatedImages);
    setIsCompressing(false);
  };

  return (
    <div className="flex-1 flex flex-col gap-8 h-full">
      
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
        <div className="flex flex-col gap-8 flex-1">
          {/* Top Control Bar */}
          <div className="border border-slate-800 p-6 rounded-3xl bg-slate-900/50 flex flex-col md:flex-row items-end md:items-center justify-between gap-6">
            
            <div className="flex flex-col gap-2 flex-1 w-full max-w-md">
              <div className="flex justify-between items-end">
                <span className="text-[10px] uppercase tracking-widest opacity-40 font-bold">Compression Level</span>
                <span className="text-xl font-serif italic">{Math.round(quality * 100)}%</span>
              </div>
              <div className="relative flex items-center w-full h-2">
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.01"
                  value={quality}
                  onChange={(e) => setQuality(parseFloat(e.target.value))}
                  className="w-full h-[2px] bg-white/10 rounded-full appearance-none outline-none z-10 cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <button 
                onClick={removeAll}
                className="px-6 py-3 bg-red-500/10 text-red-400 hover:bg-red-500/20 text-[10px] font-bold uppercase tracking-widest rounded-full transition-colors flex-1 md:flex-none text-center"
              >
                Clear All
              </button>
              <button
                onClick={compressImages}
                disabled={isCompressing}
                className="px-6 py-3 bg-white text-black hover:bg-zinc-200 text-[10px] font-bold uppercase tracking-widest rounded-full transition-colors disabled:opacity-50 flex items-center justify-center gap-2 flex-1 md:flex-none"
              >
                {isCompressing ? <RefreshCw className="w-3 h-3 animate-spin" /> : null}
                {isCompressing ? 'Optimizing...' : 'Compress'}
              </button>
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
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>

                {/* Preview Thumbnail */}
                <div className="h-32 bg-[#020617] rounded-xl overflow-hidden relative border border-slate-800">
                  <img src={img.compressedUrl || img.originalUrl} alt={img.file.name} className="w-full h-full object-contain" />
                </div>

                {/* Footer Data */}
                <div className="flex items-center justify-between">
                  <span className="text-[9px] uppercase tracking-widest opacity-60">New Size:</span>
                  <span className={`text-[11px] font-medium ${img.compressedSize ? 'text-emerald-400' : 'text-gray-500'}`}>
                    {img.compressedSize ? formatSize(img.compressedSize) : 'Pending...'}
                  </span>
                </div>

                {/* Download Button */}
                {img.compressedUrl && (
                  <a
                    href={img.compressedUrl}
                    download={`optimized-${img.file.name}`}
                    className="mt-auto py-2.5 bg-white/10 hover:bg-white/20 text-white text-center text-[9px] font-bold uppercase tracking-[0.2em] rounded-xl transition-all"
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
