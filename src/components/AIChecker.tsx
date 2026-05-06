import { useState } from 'react';
import { Loader2, ImagePlus, X } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import Markdown from 'react-markdown';

export default function AIChecker({ apiKeyProp }: { apiKeyProp: string }) {
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileToGenerativePart = async (file: File): Promise<{inlineData: {data: string, mimeType: string}}> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve({
          inlineData: { data: base64, mimeType: file.type }
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleAnalyze = async (mode: 'typo' | 'validity') => {
    if (!text.trim() && !imageFile) {
      setError('Awaiting text or image input for analysis.');
      return;
    }

    const activeKey = apiKeyProp || process.env.GEMINI_API_KEY;
    if (!activeKey) {
      setError('API Key is missing. Please provide it in the header.');
      return;
    }

    setError(null);
    setResult(null);
    setIsAnalyzing(true);

    try {
      const ai = new GoogleGenAI({ apiKey: activeKey });
      
      const inputContent = `Text provided by user:\n"""\n${text || "(No text provided, extract from image)"}\n"""`;
      let prompt = '';
      if (mode === 'typo') {
        prompt = `Act as a professional UI/UX copywriter and editor. Analyze the attached image/design and the following text for typos, grammatical errors, and edit for logical flow and readability (wording context). Provide detailed suggestions and the fully corrected text.\n\n${inputContent}`;
      } else {
        prompt = `Act as a researcher and fact-checker. Analyze the attached image/design and the following text to verify the validity of citations, references, or claims. Identify if it is accurate, cite original sources if possible, and correct any distortions.\n\n${inputContent}`;
      }

      const parts: any[] = [];
      if (imageFile) {
        parts.push(await fileToGenerativePart(imageFile));
      }
      parts.push(prompt);

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: parts
      });

      if (response.text) {
        setResult(response.text);
      } else {
        setError('Failed to retrieve a valid response from the AI.');
      }
    } catch (err: any) {
      setError(err?.message || 'Error executing AI model. Check your constraints or API key.');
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
          className="w-full h-full bg-white/[0.02] border border-white/10 rounded-3xl p-6 sm:p-8 text-sm sm:text-lg leading-relaxed resize-none focus:outline-none focus:border-white/20 placeholder:text-white/10 font-serif italic custom-scrollbar pb-28"
          placeholder="Paste your manuscript or describe the design here..."
        ></textarea>
        
        <div className="absolute bottom-4 right-4 sm:bottom-6 sm:right-6 flex flex-wrap gap-2 sm:gap-3 justify-end items-center">
          
          {imageFile && (
            <div className="relative h-10 w-10 sm:h-12 sm:w-12 rounded-lg overflow-hidden border border-white/20 group/img shrink-0">
              <img src={URL.createObjectURL(imageFile)} alt="Upload preview" className="w-full h-full object-cover" />
              <button 
                onClick={() => setImageFile(null)}
                className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-opacity"
              >
                <X className="w-4 h-4 text-white" />
              </button>
            </div>
          )}

          <label className="px-4 py-2 sm:px-6 sm:py-3 bg-white/5 border border-white/10 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-widest hover:bg-white/10 transition-colors cursor-pointer flex items-center gap-2">
            <ImagePlus className="w-3 h-3" />
            <span className="hidden sm:inline">Attach Design</span>
            <input 
              type="file" 
              accept="image/*" 
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  setImageFile(e.target.files[0]);
                }
              }}
              className="hidden" 
            />
          </label>

          <button 
            onClick={() => handleAnalyze('typo')}
            disabled={isAnalyzing}
            className="px-4 py-2 sm:px-6 sm:py-3 bg-white/5 border border-white/10 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-widest hover:bg-white/10 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isAnalyzing ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
            Check Typo
          </button>
          <button 
            onClick={() => handleAnalyze('validity')}
            disabled={isAnalyzing}
            className="px-4 py-2 sm:px-6 sm:py-3 bg-white text-black rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-widest shadow-lg shadow-white/10 hover:bg-zinc-200 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {isAnalyzing ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
            Verify Logic
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-[200px] h-full sm:h-48 rounded-3xl bg-white/[0.02] border border-white/5 p-4 sm:p-6 overflow-y-auto custom-scrollbar flex flex-col">
        <div className="flex gap-4 sm:gap-6 mb-4">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0 text-xs sm:text-sm italic font-serif opacity-40">
            Ai
          </div>
          <div className="space-y-4 flex-1">
            {error ? (
              <p className="text-[11px] sm:text-xs text-red-400 leading-relaxed font-sans">{error}</p>
            ) : result ? (
              <div className="prose prose-invert prose-sm sm:prose-base prose-p:font-serif prose-headings:font-serif max-w-none text-white/70">
                <Markdown>{result}</Markdown>
              </div>
            ) : (
              <>
                <p className="text-xs text-white/50 leading-relaxed font-serif">
                  System standby. Ready to analyze semantic structures and visual text arrays.
                </p>
                <div className="grid grid-cols-2 gap-4 opacity-30 mt-4">
                  <div className="p-3 border border-white/5 rounded-xl">
                    <div className="w-2 h-2 rounded-full bg-white/20 mb-2"></div>
                    <div className="h-2 w-20 bg-white/10 rounded-full"></div>
                  </div>
                  <div className="p-3 border border-white/5 rounded-xl hidden sm:block">
                    <div className="w-2 h-2 rounded-full bg-white/20 mb-2"></div>
                    <div className="h-2 w-16 bg-white/10 rounded-full"></div>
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
