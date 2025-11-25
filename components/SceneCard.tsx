import React, { useState, useEffect, useRef } from 'react';
import { Scene, VoiceType } from '../types';

interface SceneCardProps {
  scene: Scene;
  selectedVoice: VoiceType;
  onGenerateAudio: (sceneNumber: number) => void;
  onUpdateScene: (sceneNumber: number, field: keyof Scene, value: string) => void;
  onSplitScene: (sceneNumber: number) => void;
}

export const SceneCard: React.FC<SceneCardProps> = ({ 
  scene, 
  selectedVoice, 
  onGenerateAudio,
  onUpdateScene,
  onSplitScene
}) => {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Convert base64 to Blob URL (WAV) when audioData changes
  useEffect(() => {
    if (scene.audioData) {
      try {
        // Gemini TTS returns raw PCM (24kHz, 16bit, Mono).
        // We must wrap it in a WAV container for browsers to play it via <audio> or new Audio().
        const wavBytes = pcmToWav(scene.audioData, 24000);
        const blob = new Blob([wavBytes], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);

        // Reset player state
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current = null;
        }
        setIsPlaying(false);

        return () => {
          URL.revokeObjectURL(url);
        };
      } catch (e) {
        console.error("Audio conversion error:", e);
      }
    } else {
        setAudioUrl(null);
    }
  }, [scene.audioData]);

  const togglePlay = () => {
    if (!audioUrl) return;

    if (!audioRef.current) {
        audioRef.current = new Audio(audioUrl);
        audioRef.current.onended = () => setIsPlaying(false);
        audioRef.current.onpause = () => setIsPlaying(false);
        audioRef.current.onplay = () => setIsPlaying(true);
    }

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch(e => console.error("Play failed:", e));
    }
  };

  const handleDownloadAudio = () => {
    if (audioUrl) {
      const a = document.createElement('a');
      a.href = audioUrl;
      a.download = `scene_${scene.sceneNumber}_${selectedVoice}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6 hover:shadow-md transition-shadow group">
      {/* Header */}
      <div className="bg-gray-50 border-b border-gray-200 px-6 py-3 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <span className="bg-blue-600 text-white text-sm font-bold px-3 py-1 rounded-full">
            씬 #{scene.sceneNumber}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-gray-400 text-sm">⏱️</span>
             <input 
                type="text" 
                value={scene.timeRange}
                onChange={(e) => onUpdateScene(scene.sceneNumber, 'timeRange', e.target.value)}
                className="bg-transparent border-none text-gray-500 font-mono text-sm w-32 focus:ring-0 focus:text-gray-800"
                placeholder="00:00~00:00"
             />
          </div>
        </div>
        <button 
            onClick={() => onSplitScene(scene.sceneNumber)}
            className="text-gray-400 hover:text-blue-600 flex items-center gap-1 text-xs font-medium px-2 py-1 rounded hover:bg-blue-50 transition-colors"
            title="현재 씬 내용을 나누거나 아래에 새 씬을 추가합니다"
        >
            ✂️ 씬 나누기
        </button>
      </div>

      <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Script & Subtitles */}
        <div className="space-y-4">
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase mb-1 flex justify-between">
                AI 내레이션 (Script)
                <span className="text-[10px] text-gray-300 font-normal">수정 가능</span>
            </h4>
            <textarea
              value={scene.script}
              onChange={(e) => onUpdateScene(scene.sceneNumber, 'script', e.target.value)}
              className="w-full text-gray-800 text-base leading-relaxed p-3 bg-white rounded-lg border border-gray-200 focus:border-blue-400 focus:ring-1 focus:ring-blue-400 resize-y min-h-[100px]"
              placeholder="내레이션 내용을 입력하세요..."
            />
          </div>
          
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase mb-1 flex justify-between">
                자막 (Subtitle)
                <span className="text-[10px] text-gray-300 font-normal">수정 가능</span>
            </h4>
            <textarea
              value={scene.subtitles}
              onChange={(e) => onUpdateScene(scene.sceneNumber, 'subtitles', e.target.value)}
              className="w-full bg-gray-900 text-white p-3 rounded-lg text-center font-medium shadow-sm focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none min-h-[60px]"
              placeholder="화면에 표시될 자막을 입력하세요..."
            />
          </div>

          <div className="pt-2">
             {!audioUrl || scene.isGeneratingAudio ? (
                <button
                  onClick={() => onGenerateAudio(scene.sceneNumber)}
                  disabled={scene.isGeneratingAudio || !scene.script.trim()}
                  className={`w-full py-3 px-4 rounded-lg flex items-center justify-center gap-2 text-sm font-bold transition-all ${
                    scene.isGeneratingAudio
                      ? 'bg-gray-100 text-gray-400 cursor-wait'
                      : !scene.script.trim() ? 'bg-gray-100 text-gray-300 cursor-not-allowed' : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 shadow-sm hover:shadow'
                  }`}
                >
                  {scene.isGeneratingAudio ? (
                     <>
                        <svg className="animate-spin h-4 w-4 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="text-gray-600">음성 생성 중...</span>
                     </>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                      </svg>
                      {selectedVoice} 음성 생성하기
                    </>
                  )}
                </button>
             ) : (
               <div className="bg-green-50 rounded-lg p-3 border border-green-200 shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-2">
                     <span className="text-sm font-bold text-green-700 flex items-center gap-1">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
                      완료
                     </span>
                     <button 
                       onClick={() => onGenerateAudio(scene.sceneNumber)}
                       className="text-xs text-gray-400 hover:text-gray-600 underline"
                     >
                       재생성
                     </button>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {/* Audio Preview Button */}
                    <button 
                      onClick={togglePlay}
                      className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all ${
                        isPlaying 
                           ? 'bg-red-100 border-red-300 text-red-600'
                           : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
                      }`}
                      title="미리듣기"
                    >
                       {isPlaying ? (
                         <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                       ) : (
                         <svg className="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                       )}
                    </button>

                    {/* Download Button */}
                    <button 
                      onClick={handleDownloadAudio}
                      className="w-10 h-10 rounded-full bg-blue-100 border border-blue-200 text-blue-600 flex items-center justify-center hover:bg-blue-200 transition-colors"
                      title="다운로드"
                    >
                       <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    </button>
                  </div>
               </div>
             )}
          </div>
        </div>

        {/* Right: AI Director */}
        <div className="bg-purple-50 rounded-lg p-4 border border-purple-100 h-full flex flex-col">
          <h4 className="text-xs font-bold text-purple-600 uppercase mb-2 flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8v8a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            AI Director (장면 설명)
          </h4>
          <textarea
            value={scene.visualDescription}
            onChange={(e) => onUpdateScene(scene.sceneNumber, 'visualDescription', e.target.value)}
            className="flex-1 w-full bg-transparent border-none text-gray-700 text-sm leading-relaxed p-0 focus:ring-0 resize-none min-h-[150px]"
            placeholder="장면 설명을 입력하세요..."
          />
          <div className="mt-4 pt-4 border-t border-purple-200">
            <span className="text-xs text-purple-400 font-medium">Tip: 내용을 수정하여 비디오 생성 시 활용하세요.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Helper Functions to convert Raw PCM to WAV ---

const pcmToWav = (base64: string, sampleRate: number): Uint8Array => {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const buffer = new ArrayBuffer(44 + len);
  const view = new DataView(buffer);

  // RIFF Chunk
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + len, true); // File Size
  writeString(view, 8, 'WAVE');

  // fmt Chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Chunk Size (16 for PCM)
  view.setUint16(20, 1, true); // Audio Format (1 = PCM)
  view.setUint16(22, 1, true); // Num Channels (1 = Mono)
  view.setUint32(24, sampleRate, true); // Sample Rate
  view.setUint32(28, sampleRate * 2, true); // Byte Rate (SampleRate * NumChannels * BitsPerSample/8)
  view.setUint16(32, 2, true); // Block Align (NumChannels * BitsPerSample/8)
  view.setUint16(34, 16, true); // Bits Per Sample

  // data Chunk
  writeString(view, 36, 'data');
  view.setUint32(40, len, true); // Data Size

  // Write Audio Data
  const wavBytes = new Uint8Array(buffer);
  wavBytes.set(bytes, 44);

  return wavBytes;
};

const writeString = (view: DataView, offset: number, string: string) => {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
};
