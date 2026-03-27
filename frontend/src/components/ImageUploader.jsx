import React, { useState } from 'react';
import axios from 'axios';
import { Upload, FileText, AlertCircle, Loader2, List, FileKey, HelpCircle, Copy, Check, Download, Image as ImageIcon } from 'lucide-react';

const ImageUploader = () => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  // UI State
  const [activeTab, setActiveTab] = useState('summary');
  const [toast, setToast] = useState(null);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const handleFileChange = (e) => {
    setError('');
    const file = e.target.files[0];
    if (file) {
      if (!['image/jpeg', 'image/png'].includes(file.type)) {
        setError('Please select a valid JPG or PNG image.');
        setSelectedFile(null);
        setPreviewUrl(null);
        return;
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setResult(null); // Clear previous results when a new image is selected
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select an image first.');
      return;
    }

    setIsLoading(true);
    setError('');
    setResult(null);
    showToast('Processing image...');

    const formData = new FormData();
    formData.append('image', selectedFile);

    try {
      const response = await axios.post('http://localhost:3000/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success) {
        if (!response.data.rawText) {
          setError('No text found in the uploaded image.');
        } else {
          setResult({
            rawText: response.data.rawText,
            bulletPoints: response.data.bulletPoints,
            summary: response.data.summary,
            questions: response.data.questions
          });
          setActiveTab('summary');
          showToast('Extraction complete');
        }
      } else {
        setError('Failed to extract text. Please try again.');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'An error occurred while uploading. Ensure the backend server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    showToast('Copied to clipboard');
  };

  const handleDownload = () => {
    if (!result) return;
    const content = `--- SUMMARY ---\n${result.summary}\n\n--- QUESTIONS ---\n${result.questions}\n\n--- BULLET POINTS ---\n${result.bulletPoints}\n\n--- RAW TEXT ---\n${result.rawText}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'extraction-result.txt';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded successfully');
  };

  const tabs = [
    { id: 'summary', label: 'Summary', icon: FileKey },
    { id: 'bullets', label: 'Bullet Points', icon: List },
    { id: 'questions', label: 'Questions', icon: HelpCircle },
    { id: 'raw', label: 'Raw Text', icon: FileText }
  ];

  return (
    <div className="w-full relative">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="bg-slate-900 text-white px-5 py-3 rounded-full shadow-xl flex items-center gap-3 text-sm font-medium border border-slate-700">
            <Check size={16} className="text-emerald-400" />
            {toast}
          </div>
        </div>
      )}

      {/* Main SaaS Container */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col lg:flex-row">
        
        {/* Left Column: Upload & Setup */}
        <div className="w-full lg:w-[400px] xl:w-[450px] p-8 sm:p-10 border-b lg:border-b-0 lg:border-r border-slate-100 bg-slate-50/50 flex flex-col">
          
          <div className="mb-10">
            <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center mb-5 shadow-sm border border-indigo-200">
              <FileText className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">Text Extraction</h1>
            <p className="text-slate-500 text-sm leading-relaxed">Securely upload documents or images to automatically structure and extract insights.</p>
          </div>

          <div className="flex-1 flex flex-col space-y-6">
            {/* Dropzone */}
            <div className="relative group border-2 border-dashed border-slate-300 rounded-xl bg-white hover:bg-indigo-50/50 hover:border-indigo-400 transition-all duration-200">
              <input
                type="file"
                accept="image/jpeg, image/png"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                title=""
              />
              <div className="p-8 flex flex-col items-center justify-center min-h-[220px]">
                {previewUrl ? (
                  <div className="w-full flex flex-col items-center gap-4">
                    <div className="relative w-full h-32 bg-slate-100 rounded-lg border border-slate-200 overflow-hidden flex justify-center p-2">
                       <img src={previewUrl} alt="Preview" className="h-full object-contain" />
                    </div>
                    <div className="text-center text-xs font-medium text-slate-500 flex items-center justify-center gap-2 group-hover:text-indigo-600 transition-colors">
                      <ImageIcon size={14} /> Click or drag to change
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center">
                    <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-3 shadow-sm border border-slate-100 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition-colors">
                      <Upload className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                    </div>
                    <div className="text-sm font-semibold text-slate-700 mb-1">Upload an image</div>
                    <div className="text-xs text-slate-500">PNG, JPG up to 5MB</div>
                  </div>
                )}
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-lg flex items-start gap-3 text-sm animate-in fade-in zoom-in-95 duration-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="font-medium">{error}</p>
              </div>
            )}

            {/* Action Button */}
            <button
              onClick={handleUpload}
              disabled={!selectedFile || isLoading}
              className="w-full bg-slate-900 text-white py-3.5 px-4 rounded-xl font-medium text-sm hover:bg-indigo-600 hover:shadow-lg hover:shadow-indigo-500/20 transition-all duration-200 disabled:opacity-50 disabled:hover:bg-slate-900 disabled:hover:shadow-none disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-auto"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <FileText className="w-5 h-5" />
                  Extract Text
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Results & Tabs */}
        <div className="flex-1 min-h-[500px] flex flex-col bg-white">
          {!result ? (
            // Empty State
            <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-slate-400 animate-in fade-in duration-700">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4 border border-slate-100">
                 <ImageIcon size={24} className="text-slate-300" />
              </div>
              <h3 className="text-lg font-medium text-slate-600 mb-2">No data yet</h3>
              <p className="text-sm">Upload an image and hit Extract to see results here.</p>
            </div>
          ) : (
            // Results View
            <div className="flex-1 flex flex-col overflow-hidden animate-in fade-in duration-500">
              
              {/* Header / Tabs Nav */}
              <div className="border-b border-slate-200 bg-white pt-6 px-6 sm:px-8">
                <div className="flex items-center justify-between mb-6">
                   <h2 className="text-xl font-bold text-slate-800">Results</h2>
                   <button 
                     onClick={handleDownload}
                     className="text-sm font-medium text-slate-600 bg-slate-50 border border-slate-200 hover:bg-slate-100 hover:text-slate-900 px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors"
                   >
                     <Download size={16} />
                     <span className="hidden sm:inline">Export</span>
                   </button>
                </div>
                
                <div className="flex gap-6 overflow-x-auto no-scrollbar border-b border-transparent">
                  {tabs.map((tab) => {
                    const isActive = activeTab === tab.id;
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`pb-4 flex items-center gap-2 text-sm font-medium transition-colors border-b-2 whitespace-nowrap ${
                          isActive 
                            ? 'border-indigo-600 text-indigo-600' 
                            : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                        }`}
                      >
                        <Icon size={16} />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tab Content Area */}
              <div className="flex-1 p-6 sm:p-8 bg-slate-50/30 overflow-y-auto">
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 sm:p-8 relative min-h-full animate-in slide-in-from-right-2 duration-300">
                  
                  {/* Global Tab Copy Button */}
                  <div className="absolute top-6 right-6">
                    <button 
                      onClick={() => {
                        const contentMap = {
                          summary: result.summary,
                          bullets: result.bulletPoints,
                          questions: result.questions,
                          raw: result.rawText
                        };
                        handleCopy(contentMap[activeTab]);
                      }}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors border border-transparent hover:border-indigo-100 group"
                      title="Copy content"
                    >
                      <Copy size={18} className="group-active:scale-95 transition-transform" />
                    </button>
                  </div>

                  {activeTab === 'summary' && (
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-slate-800 mb-2">Executive Summary</h3>
                      <div className="prose prose-slate prose-sm max-w-none text-slate-600 leading-relaxed">
                        <p>{result.summary}</p>
                      </div>
                    </div>
                  )}

                  {activeTab === 'bullets' && (
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-slate-800 mb-4">Key Takeaways</h3>
                      <div className="space-y-3">
                        {result.bulletPoints.split('\n').filter(Boolean).map((point, idx) => (
                          <div key={idx} className="flex items-start gap-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
                            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <span className="text-slate-700 text-sm pt-0.5 leading-relaxed">
                              {point.replace(/^[-•*]\s*/, '')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeTab === 'questions' && (
                    <div className="space-y-4">
                      <h3 className="text-lg font-semibold text-slate-800 mb-4">Diagnostic Questions</h3>
                      <div className="bg-orange-50/50 border border-orange-100 rounded-xl p-6">
                        <div className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap font-medium">
                          {result.questions}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'raw' && (
                    <div className="space-y-4 h-full flex flex-col">
                      <h3 className="text-lg font-semibold text-[#e5e7eb] mb-2 flex items-center gap-2">
                        <FileText size={18} className="text-[#9ca3af]" /> Raw OCR Text
                      </h3>
                      <div className="flex-1 bg-emerald-50 border border-emerald-200 rounded-xl p-5 overflow-y-auto max-h-[400px] shadow-sm">
                        <pre className="text-emerald-900 font-mono text-[13px] leading-relaxed whitespace-pre-wrap break-words selection:bg-emerald-200 selection:text-emerald-950">
                          {result.rawText}
                        </pre>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ImageUploader;
