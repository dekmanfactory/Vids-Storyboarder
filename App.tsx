import React, { useState } from 'react';
import { Scene, VoiceType, FileData } from './types';
import { analyzeScriptWithGemini, generateSceneAudio } from './services/geminiService';
import { InputSection } from './components/InputSection';
import { SceneCard } from './components/SceneCard';

const App: React.FC = () => {
  const [files, setFiles] = useState<FileData[]>([]);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<VoiceType>(VoiceType.Zephyr);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  const handleFileUpload = (fileList: FileList | null) => {
    if (!fileList) return;
    
    const filesArray = Array.from(fileList);
    
    // Process all files asynchronously
    const promises = filesArray.map(file => {
      return new Promise<FileData>((resolve) => {
        const isText = file.type === 'text/plain' || file.name.endsWith('.md') || file.name.endsWith('.txt');
        const reader = new FileReader();

        reader.onload = (e) => {
          const result = e.target?.result as string;
          if (isText) {
            resolve({
              name: file.name,
              data: result,
              mimeType: 'text/plain'
            });
          } else {
            // For PDF/PPTX/Binary
            const base64Data = result.split(',')[1];
            resolve({
              name: file.name,
              data: base64Data,
              mimeType: file.type || (file.name.endsWith('.pptx') ? 'application/vnd.openxmlformats-officedocument.presentationml.presentation' : 'application/pdf')
            });
          }
        };

        if (isText) {
          reader.readAsText(file);
        } else {
          reader.readAsDataURL(file);
        }
      });
    });

    Promise.all(promises).then(loadedFiles => {
      // Append new files instead of replacing
      setFiles(prev => [...prev, ...loadedFiles]);
    });
  };

  const handleRemoveFile = (indexToRemove: number) => {
    setFiles(prev => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleAnalyze = async () => {
    if (files.length === 0) return;
    setIsAnalyzing(true);
    setScenes([]); // clear previous

    try {
      const analyzedScenes = await analyzeScriptWithGemini(files);
      
      const scenesWithIds = analyzedScenes.map((s, index) => ({
        ...s,
        sceneNumber: index + 1,
        isGeneratingAudio: false,
      }));
      
      setScenes(scenesWithIds);
    } catch (error) {
      alert("분석 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요. (PDF/PPTX의 경우 파일 크기가 너무 크면 실패할 수 있습니다)");
      console.error(error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleGenerateAudio = async (sceneNumber: number) => {
    const sceneIndex = scenes.findIndex(s => s.sceneNumber === sceneNumber);
    if (sceneIndex === -1) return;

    // Optimistic update
    const updatedScenes = [...scenes];
    updatedScenes[sceneIndex].isGeneratingAudio = true;
    setScenes(updatedScenes);

    try {
      const scene = scenes[sceneIndex];
      const audioResult = await generateSceneAudio(scene.script, selectedVoice);
      
      setScenes(prev => {
        const newScenes = [...prev];
        newScenes[sceneIndex] = {
          ...newScenes[sceneIndex],
          isGeneratingAudio: false,
          audioData: audioResult.data,
          audioMimeType: audioResult.mimeType,
        };
        return newScenes;
      });
    } catch (error) {
      console.error("Audio generation failed", error);
      alert("음성 생성에 실패했습니다.");
      setScenes(prev => {
        const newScenes = [...prev];
        newScenes[sceneIndex].isGeneratingAudio = false;
        return newScenes;
      });
    }
  };

  const handleUpdateScene = (sceneNumber: number, field: keyof Scene, value: string) => {
    setScenes(prev => prev.map(scene => {
      if (scene.sceneNumber === sceneNumber) {
        // If script changes, invalidate audio
        if (field === 'script' && scene.script !== value) {
          return { ...scene, [field]: value, audioData: undefined };
        }
        return { ...scene, [field]: value };
      }
      return scene;
    }));
  };

  const handleSplitScene = (sceneNumber: number) => {
    const sceneIndex = scenes.findIndex(s => s.sceneNumber === sceneNumber);
    if (sceneIndex === -1) return;

    const currentScene = scenes[sceneIndex];
    
    // Create a new empty scene based on the current one
    const newScene: Scene = {
      ...currentScene,
      sceneNumber: 0, // Will be recalculated
      script: "", 
      subtitles: "",
      visualDescription: currentScene.visualDescription + " (이어짐)",
      audioData: undefined,
      isGeneratingAudio: false
    };

    const newScenes = [
      ...scenes.slice(0, sceneIndex + 1),
      newScene,
      ...scenes.slice(sceneIndex + 1)
    ];

    // Renumber scenes
    const renumberedScenes = newScenes.map((s, idx) => ({
      ...s,
      sceneNumber: idx + 1
    }));

    setScenes(renumberedScenes);
  };

  const handleDownloadPlan = () => {
    if (scenes.length === 0) return;

    let content = `[영상 기획안 - Vids Storyboard]\n\n`;
    content += `파일명: ${files.map(f => f.name).join(', ')}\n`;
    content += `내레이션: ${selectedVoice}\n\n`;
    content += `==========================================\n\n`;

    scenes.forEach(scene => {
      content += `[Scene #${scene.sceneNumber}] (${scene.timeRange})\n`;
      content += `------------------------------------------\n`;
      content += `내레이션: ${scene.script}\n`;
      content += `자막: ${scene.subtitles}\n`;
      content += `장면 설명 (AI Director): ${scene.visualDescription}\n\n`;
    });

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Vids_Plan_Export.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Top Navbar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">V</div>
            <h1 className="text-xl font-bold text-gray-800 tracking-tight">Vids Storyboarder</h1>
          </div>
          {scenes.length > 0 && (
             <button
               onClick={handleDownloadPlan}
               className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-gray-800 transition-colors flex items-center gap-2"
             >
               <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
               </svg>
               기획안 전체 다운로드 (.txt)
             </button>
          )}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Intro Text */}
        <div className="text-center mb-10">
          <h2 className="text-3xl font-extrabold text-gray-900 mb-3">
            AI로 영상을 기획하세요
          </h2>
          <p className="text-gray-500 max-w-2xl mx-auto">
            원고(.txt, .md)나 문서(.pdf, .pptx)를 올리면<br/>
            씬 구분, 내레이션, 자막, 시각적 묘사까지 한 번에 정리해드립니다.
          </p>
        </div>

        {/* Input & Config Section */}
        <InputSection
          onFileUpload={handleFileUpload}
          onRemoveFile={handleRemoveFile}
          selectedVoice={selectedVoice}
          onVoiceChange={setSelectedVoice}
          onAnalyze={handleAnalyze}
          isAnalyzing={isAnalyzing}
          files={files}
        />

        {/* Results Area */}
        {scenes.length > 0 && (
          <div className="animate-fade-in-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm">3</span>
                스토리보드 결과
              </h3>
              <span className="text-sm text-gray-500 font-medium bg-gray-100 px-3 py-1 rounded-full">
                총 {scenes.length}개 씬
              </span>
            </div>

            <div className="space-y-6">
              {scenes.map((scene) => (
                <SceneCard
                  key={scene.sceneNumber}
                  scene={scene}
                  selectedVoice={selectedVoice}
                  onGenerateAudio={handleGenerateAudio}
                  onUpdateScene={handleUpdateScene}
                  onSplitScene={handleSplitScene}
                />
              ))}
            </div>
          </div>
        )}

        {/* Empty State / Guide */}
        {!scenes.length && !isAnalyzing && files.length > 0 && (
           <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-200 mt-8">
              <p className="text-gray-400">설정을 완료하고 '원고 분석 시작'을 눌러주세요.</p>
           </div>
        )}
      </main>
    </div>
  );
};

export default App;