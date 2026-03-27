import React from 'react';
import ImageUploader from './components/ImageUploader';

function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center py-12 px-4 sm:px-6 lg:px-8 font-sans selection:bg-indigo-500/30 selection:text-indigo-900">
      <div className="w-full max-w-5xl mx-auto flex-1 flex flex-col items-center justify-center">
        <ImageUploader />
      </div>

      <div className="mt-12 text-center text-sm text-slate-500 font-medium tracking-wide">
        <p>Image to Text AI Scanner &bull; Professional Edition</p>
      </div>
    </div>
  );
}

export default App;
