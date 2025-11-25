import React, { useRef } from 'react';
import { VoiceType, FileData } from '../types';

interface InputSectionProps {
  onFileUpload: (files: FileList | null) => void;
  onRemoveFile: (index: number) => void;
  selectedVoice: VoiceType;
  onVoiceChange: (voice: VoiceType) => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  files: FileData[];
}

export const InputSection: React.FC<InputSectionProps> = ({
  onFileUpload,
  onRemoveFile,
  selectedVoice,
  onVoiceChange,
  onAnalyze,
  isAnalyzing,
  files
}) => {
  const scriptInputRef = useRef<HTMLInputElement>(null);
  const pptxInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFileUpload(e.target.files);
    // Reset value to allow uploading the same file again if needed
    e.target.value = '';
  };

  const triggerScriptUpload = () => scriptInputRef.current?.click();
  const triggerPptxUpload = () => pptxInputRef.current?.click();

  // Categorize files for display
  const isScript = (f: FileData) => f.mimeType === 'text/plain' || f.name.endsWith('.md') || f.name.endsWith('.txt');
  // PPTX or PDF are considered presentation files here
  const isPresentation = (f: FileData) => !isScript(f);

  const scriptFiles = files.map((f, i) => ({ file: f, index: i })).filter(item => isScript(item.file));
  const presentationFiles = files.map((f, i) => ({ file: f, index: i })).filter(item => isPresentation(item.file));

  const hasFiles = files.length > 0;

  const FileListDisplay = ({ items, icon }: { items: { file: FileData, index: number }[], icon: string }) => (
    <div className="mt-3 space-y-2">
      {items.map(({ file, index }) => (
        <div key={index} className="flex items-center justify-between bg-white border border-gray-200 rounded-lg p-2 text-sm shadow-sm">
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="text-lg">{icon}</span>
            <span className="truncate font-medium text-gray-700">{file.name}</span>
          </div>
          <button 
            onClick={(e) => { e.stopPropagation(); onRemoveFile(index); }}
            className="text-gray-400 hover:text-red-500 p-1 rounded-full hover:bg-red-50 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  );

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-8 transition-all hover:shadow-md">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left Column: Upload Area */}
        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm">1</span>
            파일 업로드
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-full">
            {/* 1. Script Upload Box */}
            <div className="flex flex-col">
              <div 
                onClick={triggerScriptUpload}
                className={`flex-1 border-2 border-dashed rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer transition-colors min-h-[160px] ${
                  scriptFiles.length > 0 ? 'border-green-400 bg-green-50/50' : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'
                }`}
              >
                <input 
                  type="file" 
                  ref={scriptInputRef} 
                  className="hidden" 
                  accept=".txt,.md"
                  multiple 
                  onChange={handleFileChange}
                />
                <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center text-indigo-600 mb-2">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                </div>
                <p className="text-sm font-bold text-gray-700">원고 업로드</p>
                <p className="text-xs text-gray-400 mt-1">.txt, .md (다중 가능)</p>
              </div>
              <FileListDisplay items={scriptFiles} icon="📄" />
            </div>

            {/* 2. PPTX/PDF Upload Box */}
            <div className="flex flex-col">
              <div 
                onClick={triggerPptxUpload}
                className={`flex-1 border-2 border-dashed rounded-lg p-4 flex flex-col items-center justify-center cursor-pointer transition-colors min-h-[160px] ${
                  presentationFiles.length > 0 ? 'border-orange-400 bg-orange-50/50' : 'border-gray-300 hover:border-orange-400 hover:bg-orange-50'
                }`}
              >
                <input 
                  type="file" 
                  ref={pptxInputRef} 
                  className="hidden" 
                  accept=".pptx,.pdf"
                  multiple 
                  onChange={handleFileChange}
                />
                <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600 mb-2">
                   <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                </div>
                <p className="text-sm font-bold text-gray-700">발표자료 업로드</p>
                <p className="text-xs text-gray-400 mt-1">.pptx, .pdf</p>
              </div>
              <FileListDisplay items={presentationFiles} icon="📊" />
            </div>
          </div>
          
          {/* Helper tip */}
          {(scriptFiles.length > 0 && presentationFiles.length > 0) && (
             <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 flex gap-2 items-start text-xs text-blue-800">
               <span className="text-blue-500">✨</span>
               두 종류의 파일이 모두 업로드되었습니다. AI가 원고와 발표자료를 종합하여 분석합니다.
             </div>
          )}
        </div>

        {/* Right Column: Configuration Area */}
        <div className="flex flex-col gap-6 justify-between h-full">
          <div className="flex flex-col gap-4">
            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm">2</span>
              설정 선택
            </h2>
            
            {/* Voice Selection */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">내레이션 목소리</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onVoiceChange(VoiceType.Zephyr)}
                  className={`px-4 py-3 rounded-lg border text-left flex items-center gap-3 transition-all ${
                    selectedVoice === VoiceType.Zephyr 
                      ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-pink-100 flex items-center justify-center text-pink-600">👩</div>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-gray-900">Zephyr</span>
                    <span className="text-xs text-gray-500">여성</span>
                  </div>
                </button>
                <button
                  onClick={() => onVoiceChange(VoiceType.Fenrir)}
                  className={`px-4 py-3 rounded-lg border text-left flex items-center gap-3 transition-all ${
                    selectedVoice === VoiceType.Fenrir 
                      ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">👨</div>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-gray-900">Fenrir</span>
                    <span className="text-xs text-gray-500">남성</span>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <button
            onClick={onAnalyze}
            disabled={!hasFiles || isAnalyzing}
            className={`w-full py-4 rounded-xl font-bold text-lg shadow-md transition-all flex items-center justify-center gap-2 mt-auto ${
              !hasFiles || isAnalyzing
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:shadow-lg hover:scale-[1.01]'
            }`}
          >
            {isAnalyzing ? (
              <>
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                원고 분석 중...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                </svg>
                원고 분석 시작
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};