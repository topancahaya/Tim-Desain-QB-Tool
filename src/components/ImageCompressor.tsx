import { useState, useRef } from 'react';
import { UploadCloud, RefreshCw } from 'lucide-react';

export default function ImageCompressor() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [compressedUrl, setCompressedUrl] = useState<string | null>(null);
  const [compressedSize, setCompressedSize] = useState<number | null>(null);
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
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.match('image/jpeg') && !file.type.match('image/png')) {
        alert('Hanya mendukung format JPG dan PNG.');
        return;
      }
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setOriginalUrl(url);
      setCompressedUrl(null);
      setCompressedSize(null);
    }
  };

  const compressImage = async () => {
    if (!selectedFile || !originalUrl) return;
    setIsCompressing(true);

    try {
      const img = new Image();
      img.src = originalUrl;
      await new Promise((resolve) => {
        img.onload = resolve;
      });

      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = img.width;
      canvas.height = img.height;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      const outputType = 'image/jpeg';
      const dataUrl = canvas.toDataURL(outputType, quality);
      
      setCompressedUrl(dataUrl);

      const base64Length = dataUrl.length - (dataUrl.indexOf(',') + 1);
      const padding = (dataUrl.charAt(dataUrl.length - 2) === '=') ? 2 : ((dataUrl.charAt(dataUrl.length - 1) === '=') ? 1 : 0);
      const fileSize = (base64Length * 0.75) - padding;
      setCompressedSize(fileSize);

    } catch (error) {
      console.error('Error compressing image:', error);
      alert('Terjadi kesalahan saat mengkompres gambar.');
    } finally {
      setIsCompressing(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-8 h-full">
      <div className="flex-1 border border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center bg-white/[0.01] relative overflow-hidden group min-h-[300px]">
        <input
          type="file"
          accept="image/jpeg, image/png"
          onChange={handleFileChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
          title="Drag or click to upload"
        />
        
        {!selectedFile ? (
          <div className="text-center p-8 z-10 transition-transform group-hover:scale-105">
            <div className="mb-6 inline-flex p-6 bg-white/[0.03] rounded-full border border-white/5">
              <UploadCloud className="w-10 h-10 opacity-20" />
            </div>
            <p className="text-sm font-serif italic opacity-60 mb-1">Awaiting media input</p>
            <p className="text-[10px] uppercase tracking-widest opacity-20">Drag JPG/PNG here</p>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 z-10 relative">
            <div className="absolute inset-4 flex items-center justify-center opacity-10 pointer-events-none filter blur-sm">
              <img src={originalUrl!} alt="Background Blur" className="w-full h-full object-cover" />
            </div>
            <div className="relative z-20 w-full h-full flex items-center justify-center p-4">
              <img src={compressedUrl || originalUrl!} alt="Preview" className="max-w-full max-h-[40vh] object-contain drop-shadow-2xl" />
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-white/[0.02] pointer-events-none"></div>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between text-[10px] uppercase tracking-widest opacity-60">
          <span>{selectedFile ? selectedFile.name : 'NO FILE'}</span>
          <div className="flex gap-4">
            <span>{selectedFile ? formatSize(selectedFile.size) : '0 B'}</span>
            {compressedSize && (
              <span className="text-emerald-400">→ {formatSize(compressedSize)}</span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex justify-between items-end">
            <span className="text-[10px] uppercase tracking-widest opacity-40 font-bold">Compression Target</span>
            <span className="text-2xl font-serif italic">{Math.round(quality * 100)}%</span>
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
        
        {compressedUrl ? (
          <a
            href={compressedUrl}
            download={`optimized-${selectedFile?.name.split('.')[0] || 'image'}.jpg`}
            className="block w-full py-5 bg-white text-black text-center text-[11px] font-bold uppercase tracking-[0.25em] hover:bg-zinc-200 transition-all cursor-pointer"
          >
            Download Optimized File
          </a>
        ) : (
          <button
            onClick={compressImage}
            disabled={!selectedFile || isCompressing}
            className="w-full py-5 bg-white/10 text-white text-[11px] font-bold uppercase tracking-[0.25em] hover:bg-white/20 transition-all disabled:opacity-30 disabled:cursor-not-allowed flex justify-center items-center gap-2"
          >
            {isCompressing ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
            {isCompressing ? 'Optimizing...' : 'Process Optimization'}
          </button>
        )}
      </div>
      
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}
