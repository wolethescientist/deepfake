'use client';

import { useState, useRef, useEffect } from 'react';
import { Upload, Image as ImageIcon, CheckCircle, XCircle, ArrowRight, Loader2, Clock, Activity, ShieldCheck } from 'lucide-react';

interface PredictionResult {
  filename: string;
  label: string;
  confidence: number;
}

interface HistoryItem {
  id: number;
  filename: string;
  label: string;
  confidence: number;
  created_at: string;
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchHistory = async () => {
    try {
      const res = await fetch('http://localhost:8000/history');
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (err) {
      console.error("Failed to fetch history:", err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setResult(null);
    const selectedFile = e.target.files?.[0];
    
    if (selectedFile) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(selectedFile.type)) {
        setError("Please upload a standard image format (JPEG, PNG, WebP).");
        return;
      }
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
    }
  };

  const clearSelection = () => {
    setFile(null);
    setPreview(null);
    setResult(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handlePredict = async () => {
    if (!file) return;

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('http://localhost:8000/predict', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.detail || "Failed to analyze image");
      }

      const data = await res.json();
      setResult(data);
      fetchHistory(); // Refresh history
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during prediction.");
    } finally {
      setLoading(false);
    }
  };

  const isReal = result?.label === "Real";

  return (
    <main className="min-h-screen p-8 md:p-16 lg:p-24 relative overflow-hidden flex flex-col items-center">
      {/* Background gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary-600/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[40%] h-[60%] bg-emerald-500/10 blur-[150px] rounded-full pointer-events-none" />

      <div className="max-w-6xl w-full z-10 flex flex-col gap-12">
        
        {/* Header section */}
        <header className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-800/80 border border-slate-700 text-sm font-medium text-slate-300 mb-4 backdrop-blur-sm">
            <ShieldCheck className="w-4 h-4 text-primary-500" />
            AI-Powered Analysis Engine
          </div>
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">
            Deepfake Detector
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto">
            Upload an image to our advanced neural network to instantly verify its authenticity. Protect yourself against synthetic media manipulation.
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Upload & Prediction Section */}
          <div className="glass-panel p-8 flex flex-col gap-6">
            <div className="flex items-center gap-2 pb-4 border-b border-slate-800">
              <Activity className="w-5 h-5 text-primary-500" />
              <h2 className="text-xl font-semibold">Image Analysis</h2>
            </div>
            
            {/* Dropzone / Preview */}
            <div 
              className={`relative border-2 border-dashed rounded-xl transition-all duration-300 ease-in-out flex flex-col items-center justify-center min-h-[300px]
                ${preview ? 'border-primary-500/50 bg-slate-800/30' : 'border-slate-700 hover:border-primary-500/50 hover:bg-slate-800/50'}
              `}
            >
               <input 
                  type="file" 
                  ref={fileInputRef}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  onChange={handleFileChange}
                  accept="image/jpeg,image/png,image/webp"
                  disabled={loading}
                />

              {preview ? (
                <div className="absolute inset-0 w-full h-full p-2 z-0">
                  <div className="relative w-full h-full rounded-lg overflow-hidden group">
                    <img 
                      src={preview} 
                      alt="Preview" 
                      className="w-full h-full object-contain bg-black/40 backdrop-blur-sm"
                    />
                    {!loading && !result && (
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <p className="text-white font-medium flex items-center gap-2">
                          <ImageIcon className="w-5 h-5" /> Change Image
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center text-slate-400 pointer-events-none">
                  <div className="w-16 h-16 mb-4 rounded-full bg-slate-800 flex items-center justify-center">
                    <Upload className="w-8 h-8 text-primary-500" />
                  </div>
                  <p className="font-semibold text-slate-200">Click or drag image to upload</p>
                  <p className="text-sm mt-2">Supports JPG, PNG, WebP (Max 10MB)</p>
                </div>
              )}
            </div>

            {error && (
              <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-4">
              {preview && !result && (
                <>
                  <button 
                    onClick={clearSelection}
                    disabled={loading}
                    className="px-6 py-3 rounded-xl font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors disabled:opacity-50"
                  >
                    Clear
                  </button>
                  <button 
                    onClick={handlePredict}
                    disabled={loading}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium text-white bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-500 hover:to-primary-400 shadow-[0_0_20px_rgba(37,99,235,0.3)] hover:shadow-[0_0_30px_rgba(37,99,235,0.5)] transition-all disabled:opacity-70"
                  >
                    {loading ? (
                      <><Loader2 className="w-5 h-5 animate-spin" /> Analyzing Model...</>
                    ) : (
                      <>Run Detection <ArrowRight className="w-5 h-5" /></>
                    )}
                  </button>
                </>
              )}
              {result && (
                 <button 
                  onClick={clearSelection}
                  className="w-full px-6 py-3 rounded-xl font-medium text-white bg-slate-700 hover:bg-slate-600 transition-colors"
                >
                  Analyze Another Image
                </button>
              )}
            </div>

            {/* Result Display */}
            {result && (
              <div className={`mt-4 p-6 rounded-2xl border ${isReal ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-red-500/10 border-red-500/30'} flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-4`}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-400">Analysis Result</span>
                  <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-bold ${isReal ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                    {isReal ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    {result.label.toUpperCase()}
                  </div>
                </div>
                
                <div className="flex items-end justify-between mt-2">
                  <div>
                    <p className="text-3xl font-bold tracking-tight">
                      {result.confidence.toFixed(2)}%
                    </p>
                    <p className="text-sm text-slate-400 mt-1">Confidence Score</p>
                  </div>
                </div>

                {/* Progress bar visual */}
                <div className="h-2 w-full bg-slate-800 rounded-full mt-2 overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ease-out ${isReal ? 'bg-emerald-500' : 'bg-red-500'}`}
                    style={{ width: `${result.confidence}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* History Section */}
          <div className="glass-panel p-8 flex flex-col gap-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary-500" />
                <h2 className="text-xl font-semibold">Recent Detections</h2>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 bg-slate-800 rounded-lg text-slate-300">
                {history.length} Scans
              </span>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[600px] pr-2 space-y-3 custom-scrollbar">
              {history.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 py-12">
                  <Clock className="w-8 h-8 mb-3 opacity-20" />
                  <p>No predictions yet.</p>
                </div>
              ) : (
                history.map((item) => {
                  const itemReal = item.label === "Real";
                  const date = new Date(item.created_at);
                  
                  return (
                    <div key={item.id} className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/50 hover:bg-slate-800 transition-colors flex items-center justify-between group">
                      <div className="flex items-center gap-4 truncate">
                        <div className={`p-2 rounded-lg ${itemReal ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                           {itemReal ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                        </div>
                        <div className="truncate">
                          <p className="font-medium text-sm truncate max-w-[180px]" title={item.filename}>
                            {item.filename}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {date.toLocaleDateString()} at {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                      <div className="text-right ml-4 flex-shrink-0">
                        <div className={`text-sm font-bold ${itemReal ? 'text-emerald-400' : 'text-red-400'}`}>
                          {item.label}
                        </div>
                        <div className="text-xs text-slate-400">
                          {item.confidence.toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>
      </div>
    </main>
  );
}
