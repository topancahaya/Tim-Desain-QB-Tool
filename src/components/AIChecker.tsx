import { useState } from 'react';
import { Loader2, ImagePlus, X } from 'lucide-react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Markdown from 'react-markdown';

export default function AIChecker({ apiKeyProp, modelProp }: { apiKeyProp: string, modelProp: string }) {
  const [text, setText] = useState('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [result, setResult] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileToGenerativePart = async (file: File): Promise<{inlineData: {data: string, mimeType: string}}> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const result = reader.result as string;
          const base64 = result.split(',')[1];
          if (!base64) throw new Error("Gagal mengekstrak data base64.");
          resolve({
            inlineData: { data: base64, mimeType: file.type }
          });
        } catch (e) {
          reject(e);
        }
      };
      reader.onerror = (e) => reject(new Error("Gagal membaca file gambar."));
      reader.readAsDataURL(file);
    });
  };

  const handleAnalyze = async (mode: 'typo' | 'validity') => {
    // Validation: Require image for analysis as per user request
    if (imageFiles.length === 0) {
      setError(`⚠️ Mohon lampirkan gambar desain Anda terlebih dahulu untuk ${mode === 'typo' ? 'mengecek typo' : 'memverifikasi logika'}.`);
      return;
    }

    const activeKey = apiKeyProp || (typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : '');
    if (!activeKey) {
      setError('Harap masukkan API Key (Sumopod) di sidebar terlebih dahulu.');
      return;
    }

    setError(null);
    setResult(null);
    setIsAnalyzing(true);

    try {
      console.log(`[AI Logic] Memulai analisis ${mode} menggunakan model: ${modelProp}`);
      
      const genAI = new GoogleGenerativeAI(activeKey);
      const model = genAI.getGenerativeModel(
        { model: modelProp },
        { baseUrl: "https://ai.sumopod.com" }
      );
      
      const inputContext = text ? `Catatan Pengguna/Konteks Tambahan:\n"""\n${text}\n"""` : '';
      let promptText = '';
      const summaryInstruction = `\n\nPENTING: Di bagian paling akhir respons, WAJIB berikan bagian blok "🎯 KESIMPULAN & HIGHLIGHT" yang berisi poin-poin berikut secara ringkas:
- 📝 Status Typo/Error: (Ada / Tidak ada)
- 🚀 Status Kelayakan Rilis: (Siap Rilis / Perlu Revisi)
- 💡 Catatan Final: (1-2 kalimat alasan singkat)`;
      
      if (mode === 'typo') {
        promptText = `Bertindaklah sebagai profesional UI/UX copywriter dan editor. Analisis gambar yang dilampirkan. Ekstrak semua teks dari desain tersebut. 
        Tugas Anda:
        1. Identifikasi adanya salah ketik (typo) atau kesalahan ejaan.
        2. Cek kesalahan tata bahasa (grammar/PUEBI).
        3. Berikan saran perbaikan alur logika atau keterbacaan (wording context).
        4. Berikan daftar teks yang sudah diperbaiki sepenuhnya.

        BERIKAN SELURUH RESPONS DALAM BAHASA INDONESIA.${summaryInstruction}\n\n${inputContext}`;
      } else {
        promptText = `Bertindaklah sebagai peneliti dan pengecek fakta (fact-checker). Ekstrak semua teks dari desain/gambar yang dilampirkan. 
        Tugas Anda:
        1. Verifikasi keabsahan kutipan, referensi, atau klaim (dalil/fakta) yang ditemukan di dalam desain.
        2. Identifikasi apakah informasi tersebut akurat atau menyesatkan.
        3. Kutip sumber aslinya jika memungkinkan.
        4. Koreksi bagian yang meleset atau distorsi informasi.

        BERIKAN SELURUH RESPONS DALAM BAHASA INDONESIA.${summaryInstruction}\n\n${inputContext}`;
      }

      const imageParts = await Promise.all(imageFiles.map(fileToGenerativePart));
      
      console.log('Mengirim file ke AI...', imageParts.map(p => ({ mimeType: p.inlineData.mimeType, size: p.inlineData.data.length })));
      
      const parts: any[] = [{ text: promptText }, ...imageParts];

      const resultResp = await model.generateContent(parts);
      const response = await resultResp.response;
      const responseText = response.text();

      if (responseText) {
        setResult(responseText);
      } else {
        setError('Gagal mendapatkan respons valid dari AI. Pastikan file gambar tidak terlalu besar atau rusak.');
      }
    } catch (err: any) {
      console.error("Analysis Error Detailed:", err);
      let errorMsg = err?.message || 'Error executing AI model.';
      if (errorMsg.includes('404')) errorMsg = "Model atau Endpoint tidak ditemukan. Jika menggunakan GPT/Claude, pastikan format Sumopod didukung.";
      setError(`${errorMsg} (Coba gunakan gemini-1.5-flash untuk stabilitas multimodal terbaik)`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-6 h-full min-h-[500px]">
      <div className="relative flex-1 group min-h-[300px]">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full h-full bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 text-sm sm:text-lg leading-relaxed resize-none focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 placeholder:text-slate-600 font-serif italic custom-scrollbar pb-28 text-slate-300"
          placeholder="Opsional: Tambahkan konteks di sini, atau cukup lampirkan gambar desain Anda untuk dianalisis secara AI..."
        ></textarea>
        
        <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 flex flex-wrap gap-2 sm:gap-3 justify-end items-center">
          
          {imageFiles.map((file, index) => (
            <div key={index} className="relative h-10 w-10 sm:h-12 sm:w-12 rounded-lg overflow-hidden border border-slate-700 shadow-xl group/img shrink-0">
              <img src={URL.createObjectURL(file)} alt={`Upload preview ${index + 1}`} className="w-full h-full object-cover" />
              <button 
                onClick={() => setImageFiles(prev => prev.filter((_, i) => i !== index))}
                className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>
          ))}

          <label className="px-4 py-2 sm:px-6 sm:py-3 bg-slate-800 border border-slate-700 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-widest hover:bg-slate-700 transition-colors cursor-pointer flex items-center gap-2 text-slate-300 hover:text-white">
            <ImagePlus className="w-3 h-3" />
            <span className="hidden sm:inline">Attach Design</span>
            <input 
              type="file" 
              accept="image/*" 
              multiple
              onChange={(e) => {
                if (e.target.files) {
                  setImageFiles(prev => [...prev, ...Array.from(e.target.files!)]);
                }
              }}
              className="hidden" 
            />
          </label>

          <button 
            onClick={() => handleAnalyze('typo')}
            disabled={isAnalyzing}
            className="px-4 py-2 sm:px-6 sm:py-3 bg-slate-800 border border-slate-700 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-widest hover:bg-slate-700 transition-colors cursor-pointer flex items-center gap-2 text-slate-300 hover:text-white disabled:opacity-50"
          >
            {isAnalyzing ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
            Check Typo
          </button>
          <button 
            onClick={() => handleAnalyze('validity')}
            disabled={isAnalyzing}
            className="px-4 py-2 sm:px-6 sm:py-3 bg-emerald-500 text-slate-950 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-widest shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:bg-emerald-400 hover:shadow-[0_0_20px_rgba(16,185,129,0.5)] transition-all disabled:opacity-50 flex items-center gap-2"
          >
            {isAnalyzing ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
            Verify Logic
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-[200px] h-full sm:h-48 rounded-3xl bg-slate-900/50 border border-slate-800 p-4 sm:p-6 overflow-y-auto custom-scrollbar flex flex-col">
        <div className="flex gap-4 sm:gap-6 mb-4">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 text-xs sm:text-sm italic font-serif text-emerald-500/70">
            Ai
          </div>
          <div className="space-y-4 flex-1">
            {error ? (
              <p className="text-[11px] sm:text-xs text-red-400 leading-relaxed font-sans">{error}</p>
            ) : isAnalyzing ? (
              <div className="flex flex-col items-center justify-center gap-3 py-10">
                <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
                <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold animate-pulse">
                  AI sedang membaca desain Anda...
                </p>
              </div>
            ) : result ? (
              <div className="prose prose-invert prose-sm sm:prose-base prose-p:font-serif prose-headings:font-serif max-w-none text-white/70">
                <Markdown>{result}</Markdown>
              </div>
            ) : (
              <>
                <p className="text-xs text-white/50 leading-relaxed font-serif">
                  System standby. Ready to analyze semantic structures and visual text arrays.
                </p>
                <div className="grid grid-cols-2 gap-4 mt-4 opacity-50">
                  <div className="p-3 border border-slate-800 rounded-xl bg-slate-900/50">
                    <div className="w-2 h-2 rounded-full bg-emerald-500/30 mb-2"></div>
                    <div className="h-2 w-20 bg-slate-800 rounded-full"></div>
                  </div>
                  <div className="p-3 border border-slate-800 rounded-xl bg-slate-900/50 hidden sm:block">
                    <div className="w-2 h-2 rounded-full bg-emerald-500/30 mb-2"></div>
                    <div className="h-2 w-16 bg-slate-800 rounded-full"></div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
