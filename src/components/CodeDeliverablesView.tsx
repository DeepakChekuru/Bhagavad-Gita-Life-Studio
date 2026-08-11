import React, { useState, useEffect } from 'react';
import { DELIVERABLE_FILES, CodeFile } from '../data/deliverablesData';
import { Code, Check, Copy, Download, Layers, Smartphone, Server } from 'lucide-react';

export const CodeDeliverablesView: React.FC = () => {
  const [activePart, setActivePart] = useState<'Part 1: Spring Boot Backend' | 'Part 2: React Native Frontend'>('Part 1: Spring Boot Backend');
  const [selectedFile, setSelectedFile] = useState<CodeFile>(DELIVERABLE_FILES[0]);
  const [copied, setCopied] = useState(false);

  const filteredFiles = DELIVERABLE_FILES.filter((f) => f.part === activePart);

  useEffect(() => {
    if (filteredFiles.length > 0 && selectedFile.part !== activePart) {
      setSelectedFile(filteredFiles[0]);
    }
  }, [activePart]);

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([selectedFile.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFile.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#F7F3EA] text-[#2D241E] rounded-3xl p-6 sm:p-8 border border-[#E8E2D2] shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center space-x-1.5 bg-[#D47A2B]/10 text-[#D47A2B] border border-[#D47A2B]/20 px-3 py-1 rounded-full text-xs font-mono font-bold mb-3">
              <Code className="w-3.5 h-3.5" />
              <span>PRODUCTION-READY DELIVERABLES</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold font-mono text-[#1A1612]">
              Architecture & Code Deliverables
            </h2>
            <p className="mt-2 text-sm text-[#6D655E] max-w-2xl leading-relaxed">
              Explore the exact requested production code for Part 1 (Spring Boot 3 + JPA + PostgreSQL) and Part 2 (React Native Expo + react-i18next).
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopy}
              className="bg-[#1A1612] hover:bg-[#D47A2B] text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-full flex items-center space-x-2 transition-all shadow-md active:scale-95 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#8B9D83]" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied File!' : 'Copy Active File'}</span>
            </button>
            <button
              onClick={handleDownload}
              className="bg-white hover:bg-[#F7F3EA] text-[#2D241E] border border-[#E8E2D2] font-bold text-xs sm:text-sm px-4 py-2.5 rounded-full flex items-center space-x-2 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#D47A2B]" />
              <span>Download File</span>
            </button>
          </div>
        </div>

        {/* Part 1 vs Part 2 Tabs */}
        <div className="flex space-x-3 mt-6 pt-6 border-t border-[#E8E2D2]">
          <button
            onClick={() => setActivePart('Part 1: Spring Boot Backend')}
            className={`flex items-center space-x-2 px-5 py-2.5 rounded-full font-bold text-xs sm:text-sm transition-all cursor-pointer ${
              activePart === 'Part 1: Spring Boot Backend'
                ? 'bg-[#D47A2B] text-white shadow-xs'
                : 'bg-white text-[#6D655E] hover:text-[#D47A2B] border border-[#E8E2D2]'
            }`}
          >
            <Server className="w-4 h-4" />
            <span>Part 1: Spring Boot Backend</span>
          </button>

          <button
            onClick={() => setActivePart('Part 2: React Native Frontend')}
            className={`flex items-center space-x-2 px-5 py-2.5 rounded-full font-bold text-xs sm:text-sm transition-all cursor-pointer ${
              activePart === 'Part 2: React Native Frontend'
                ? 'bg-[#D47A2B] text-white shadow-xs'
                : 'bg-white text-[#6D655E] hover:text-[#D47A2B] border border-[#E8E2D2]'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>Part 2: React Native Frontend</span>
          </button>
        </div>
      </div>

      {/* Main Code View Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* File Sidebar */}
        <div className="lg:col-span-1 bg-[#FDFCF8] border border-[#E8E2D2] rounded-2xl p-4 shadow-xs space-y-2">
          <h3 className="text-xs font-bold text-[#D47A2B] uppercase tracking-wider mb-3 px-2 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#D47A2B]" />
            Project Files ({filteredFiles.length})
          </h3>

          <div className="space-y-1.5">
            {filteredFiles.map((file) => {
              const isSelected = selectedFile.filename === file.filename;
              return (
                <button
                  key={file.filename}
                  onClick={() => setSelectedFile(file)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-mono font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#D47A2B] text-white border-[#D47A2B] font-bold shadow-2xs'
                      : 'bg-white hover:bg-[#F7F3EA] text-[#2D241E] border-[#E8E2D2]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span>{file.filename}</span>
                    <span className={`text-[10px] uppercase font-sans font-bold ${isSelected ? 'text-white/80' : 'text-[#8E867D]'}`}>
                      {file.language}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Code View Area */}
        <div className="lg:col-span-3 bg-[#1A1612] rounded-2xl border border-[#2D241E] shadow-xl overflow-hidden flex flex-col">
          {/* File Header */}
          <div className="bg-[#2D241E] px-5 py-3.5 border-b border-[#3D322B] flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-[#D47A2B] font-mono font-bold text-sm">
                  {selectedFile.filename}
                </span>
                <span className="text-xs bg-[#1A1612] text-[#8E867D] font-mono px-2 py-0.5 rounded border border-[#3D322B]">
                  {selectedFile.language}
                </span>
              </div>
              <p className="text-xs text-[#8E867D] mt-0.5">
                {selectedFile.description}
              </p>
            </div>

            <button
              onClick={handleCopy}
              className="text-xs text-[#E8E2D2] hover:text-white bg-[#1A1612] hover:bg-[#3D322B] px-3 py-1.5 rounded-lg border border-[#3D322B] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#8B9D83]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {/* Code Viewer Box */}
          <div className="p-5 overflow-x-auto max-h-[600px] font-mono text-xs sm:text-sm text-[#E8E2D2] leading-relaxed bg-[#1A1612]">
            <pre className="whitespace-pre">{selectedFile.code}</pre>
          </div>
        </div>
      </div>
    </div>
  );
};
