import { useState, useRef } from 'react';
import { 
  UploadCloud, 
  RefreshCw, 
  Copy, 
  Check, 
  FileAudio, 
  X, 
  Mic, 
  Volume2, 
  AlertCircle,
  Download
} from 'lucide-react';

export default function AudioTranscriber() {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcription, setTranscription] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileSelect = (file: File) => {
    const validExtensions = ['.mp3', '.wav', '.m4a'];
    const hasValidExt = validExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    const isAudioType = file.type.startsWith('audio/') || hasValidExt;

    if (!isAudioType) {
      setError('Format file tidak didukung. Harap unggah file dengan format .mp3, .wav, atau .m4a.');
      return;
    }

    // Clean up previous URL if any
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }

    setError(null);
    setAudioFile(file);
    setAudioUrl(URL.createObjectURL(file));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleRemoveFile = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioFile(null);
    setAudioUrl(null);
    setError(null);
  };

  const handleTranscribe = async () => {
    if (!audioFile) {
      setError('Pilih file audio terlebih dahulu.');
      return;
    }

    setIsTranscribing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('file', audioFile);
      formData.append('model', 'whisper-1');

      const response = await fetch('/api/whisper/v1/audio/transcriptions', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        let errorDetail = '';
        try {
          const errJson = await response.json();
          errorDetail = errJson.error?.message || errJson.message || JSON.stringify(errJson);
        } catch {
          errorDetail = await response.text();
        }
        throw new Error(errorDetail || `Permintaan gagal dengan status ${response.status} (${response.statusText})`);
      }

      const contentType = response.headers.get('content-type') || '';
      let textResult = '';

      if (contentType.includes('application/json')) {
        const data = await response.json();
        textResult = data.text || data.transcription || (typeof data === 'string' ? data : JSON.stringify(data, null, 2));
      } else {
        textResult = await response.text();
      }

      setTranscription(textResult);
    } catch (err: any) {
      console.error('Transcription error:', err);
      setError(
        err.message || 'Gagal mentranskripsikan audio. Pastikan server Whisper di http://127.0.0.1:7860 sedang aktif.'
      );
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleCopy = async () => {
    if (!transcription) return;
    try {
      await navigator.clipboard.writeText(transcription);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text', err);
    }
  };

  const handleDownloadTxt = () => {
    if (!transcription) return;
    const blob = new Blob([transcription], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const baseName = audioFile ? audioFile.name.replace(/\.[^/.]+$/, '') : 'transcription';
    link.href = url;
    link.download = `${baseName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const wordCount = transcription.trim() ? transcription.trim().split(/\s+/).length : 0;
  const charCount = transcription.length;

  return (
    <div className="flex-1 flex flex-col gap-6 h-full">
      
      {/* Upload & Audio Preview Section */}
      {!audioFile ? (
        <div 
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-3xl p-10 flex flex-col items-center justify-center relative overflow-hidden group cursor-pointer transition-all min-h-[260px] ${
            isDragging 
              ? 'border-emerald-500 bg-emerald-500/10' 
              : 'border-slate-800 hover:border-slate-700 bg-slate-900/40 hover:bg-slate-900/60'
          }`}
        >
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handleInputChange}
            accept=".mp3,.wav,.m4a,audio/*"
            className="hidden"
          />

          <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-110 transition-transform">
            <UploadCloud className="w-8 h-8" />
          </div>

          <h3 className="text-base font-semibold text-white mb-1 tracking-wide">
            Unggah File Audio
          </h3>
          <p className="text-xs text-slate-400 mb-4 text-center max-w-sm">
            Drag & drop file audio Anda ke sini, atau klik untuk memilih file dari komputer
          </p>

          <div className="flex items-center gap-2">
            {['.MP3', '.WAV', '.M4A'].map((fmt) => (
              <span 
                key={fmt}
                className="px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700/60 text-[10px] font-mono font-medium text-slate-300"
              >
                {fmt}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="border border-slate-800 p-6 rounded-3xl bg-slate-900/50 flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                <FileAudio className="w-6 h-6" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-white truncate max-w-xs sm:max-w-md" title={audioFile.name}>
                  {audioFile.name}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {formatSize(audioFile.size)} • {audioFile.type || 'audio file'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handleRemoveFile}
                disabled={isTranscribing}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium rounded-xl transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" />
                Ganti Audio
              </button>
              
              <button
                type="button"
                onClick={handleTranscribe}
                disabled={isTranscribing}
                className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold uppercase tracking-widest rounded-xl transition-all shadow-[0_0_15px_rgba(16,185,129,0.25)] flex items-center gap-2 disabled:opacity-50"
              >
                {isTranscribing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Mentranskrip...</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" />
                    <span>Transcribe</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Audio Player */}
          {audioUrl && (
            <div className="pt-3 border-t border-slate-800/80 flex items-center gap-3">
              <Volume2 className="w-4 h-4 text-slate-500 shrink-0" />
              <audio 
                controls 
                src={audioUrl} 
                className="w-full h-8 accent-emerald-500 rounded-lg"
              />
            </div>
          )}
        </div>
      )}

      {/* Error Notice */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl flex items-start gap-3 text-xs leading-relaxed">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block mb-0.5">Terjadi Kesalahan:</span>
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Result Section (Text Area with Readonly and Copy) */}
      <div className="flex-1 flex flex-col border border-slate-800 rounded-3xl bg-slate-900/50 overflow-hidden min-h-[320px]">
        {/* Header Bar */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase font-bold tracking-wider text-slate-300">
              Hasil Transkripsi
            </span>
            {transcription && (
              <span className="text-[10px] text-slate-500 font-mono">
                {wordCount} kata • {charCount} karakter
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {transcription && (
              <button
                type="button"
                onClick={handleDownloadTxt}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5"
                title="Download file .txt"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Download .txt</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopy}
              disabled={!transcription}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                copied 
                  ? 'bg-emerald-500 text-slate-950 font-bold' 
                  : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 disabled:opacity-30 disabled:pointer-events-none'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy to Clipboard</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Text Area */}
        <div className="flex-1 p-4 sm:p-6 relative">
          <textarea
            readOnly
            value={transcription}
            placeholder={
              isTranscribing
                ? 'Sedang memproses audio dan mengubahnya menjadi teks... Harap tunggu sebentar.'
                : 'Hasil transkripsi audio akan muncul di sini setelah proses transcribe selesai...'
            }
            className="w-full h-full min-h-[220px] bg-transparent resize-none text-slate-200 text-sm leading-relaxed outline-none font-sans placeholder:text-slate-600 focus:ring-0 border-0 custom-scrollbar"
          />
        </div>
      </div>

    </div>
  );
}
