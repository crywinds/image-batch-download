import React, { useState } from 'react';
import { Code, Play, Plus, X, FileCode, Tag, Hash, Scissors, Calculator, PenTool } from 'lucide-react';

interface InputSectionProps {
  onAnalyze: (inputs: string[]) => void;
  isProcessing: boolean;
  
  // Brand props
  useBrand: boolean;
  setUseBrand: (val: boolean) => void;
  brandName: string;
  setBrandName: (val: string) => void;

  // ID props
  startId: string;
  setStartId: (val: string) => void;

  // SKU Prefix
  skuPrefix: string;
  setSkuPrefix: (val: string) => void;

  // Remove Last N Images
  removeLastN: string;
  setRemoveLastN: (val: string) => void;

  // Price Formula
  priceFormula: string;
  setPriceFormula: (val: string) => void;
}

const InputSection: React.FC<InputSectionProps> = ({ 
  onAnalyze, 
  isProcessing,
  useBrand,
  setUseBrand,
  brandName,
  setBrandName,
  startId,
  setStartId,
  skuPrefix,
  setSkuPrefix,
  removeLastN,
  setRemoveLastN,
  priceFormula,
  setPriceFormula
}) => {
  const [inputs, setInputs] = useState<string[]>(['']);
  const [activeTab, setActiveTab] = useState(0);

  const handleAddTab = () => {
    if (inputs.length < 10) {
      setInputs([...inputs, '']);
      setActiveTab(inputs.length); 
    }
  };

  const handleRemoveTab = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (inputs.length === 1) {
        setInputs(['']);
        return;
    }
    const newInputs = inputs.filter((_, i) => i !== index);
    setInputs(newInputs);
    if (activeTab >= index && activeTab > 0) {
        setActiveTab(activeTab - 1);
    }
  };

  const handleInputChange = (value: string) => {
    const newInputs = [...inputs];
    newInputs[activeTab] = value;
    setInputs(newInputs);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validInputs = inputs.filter(i => i.trim().length > 0);
    if (validInputs.length === 0) return;
    onAnalyze(validInputs);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="mb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 flex items-center">
            <Code className="w-5 h-5 mr-2 text-indigo-600" />
            第一步：貼上 1688 網頁原始碼 (HTML)
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            支援批量處理：您可以點擊上方標籤右側的 "+" 新增更多商品，最多同時處理 10 個。
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
          {/* SKU Prefix Input */}
          <div className="flex items-center space-x-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200" title="SKU 前綴 (貨號開頭)">
             <PenTool className="w-4 h-4 text-slate-500" />
             <input
                type="text"
                placeholder="SKU 前綴"
                value={skuPrefix}
                onChange={(e) => setSkuPrefix(e.target.value)}
                className="text-sm border-transparent bg-transparent focus:ring-0 focus:border-transparent p-0 w-24 placeholder-slate-400"
             />
          </div>

          {/* Start ID Input */}
          <div className="flex items-center space-x-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200" title="CSV 起始 ID">
             <Hash className="w-4 h-4 text-slate-500" />
             <input
                type="number"
                placeholder="起始 ID"
                value={startId}
                onChange={(e) => setStartId(e.target.value)}
                className="text-sm border-transparent bg-transparent focus:ring-0 focus:border-transparent p-0 w-20 placeholder-slate-400"
             />
          </div>

          {/* Price Formula Input */}
          <div className="flex items-center space-x-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200" title="價格公式 (例如: 1.12 * 1.2)">
             <Calculator className="w-4 h-4 text-slate-500" />
             <input
                type="text"
                placeholder="價格公式 (例 1.12*1.2)"
                value={priceFormula}
                onChange={(e) => setPriceFormula(e.target.value)}
                className="text-sm border-transparent bg-transparent focus:ring-0 focus:border-transparent p-0 w-44 placeholder-slate-400"
             />
          </div>

          {/* Remove Last N Images Input */}
          <div className="flex items-center space-x-2 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200" title="自動移除詳細描述最後 N 張圖片">
             <Scissors className="w-4 h-4 text-slate-500" />
             <input
                type="number"
                min="0"
                placeholder="移除尾圖"
                value={removeLastN}
                onChange={(e) => setRemoveLastN(e.target.value)}
                className="text-sm border-transparent bg-transparent focus:ring-0 focus:border-transparent p-0 w-20 placeholder-slate-400"
             />
             <span className="text-xs text-slate-400 whitespace-nowrap">張</span>
          </div>

          {/* Brand Name Toggle Section */}
          <div className="flex items-center space-x-3 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
            <div className="flex items-center">
              <input
                id="brand-toggle"
                type="checkbox"
                checked={useBrand}
                onChange={(e) => setUseBrand(e.target.checked)}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
              <label htmlFor="brand-toggle" className="ml-2 text-sm text-slate-700 font-medium select-none cursor-pointer flex items-center whitespace-nowrap">
                <Tag className="w-4 h-4 mr-1 text-slate-500" />
                啟用品牌
              </label>
            </div>
            {useBrand && (
              <div className="animate-fade-in-left">
                <input
                  type="text"
                  placeholder="輸入品牌 (例如: IKEA)"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="text-sm border-slate-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 px-3 py-1 w-32"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="flex flex-wrap items-center gap-2 mb-0 border-b border-slate-200 pb-1">
          {inputs.map((_, index) => (
            <div
              key={index}
              onClick={() => setActiveTab(index)}
              className={`
                group relative flex items-center px-4 py-2 rounded-t-lg border-t border-x border-b-0 cursor-pointer select-none transition-all
                ${activeTab === index 
                  ? 'bg-slate-50 border-slate-300 text-indigo-600 font-medium -mb-[1px] z-10' 
                  : 'bg-white border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-50'}
              `}
            >
              <FileCode className="w-4 h-4 mr-2" />
              1688 商品 {index + 1}
              {inputs.length > 1 && (
                <button
                  type="button"
                  onClick={(e) => handleRemoveTab(index, e)}
                  className="ml-2 p-0.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-red-500 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
          {inputs.length < 10 && (
            <button
              type="button"
              onClick={handleAddTab}
              className="flex items-center px-3 py-2 text-sm text-slate-500 hover:text-indigo-600 transition-colors"
              title="新增 1688 商品"
            >
              <Plus className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="bg-slate-50 border border-slate-300 rounded-b-lg rounded-tr-lg p-0 relative">
             <textarea
              className="w-full h-64 p-4 text-xs font-mono bg-transparent border-0 rounded-lg focus:ring-0 resize-y"
              placeholder={`<html>...貼上 1688 商品 ${activeTab + 1} 的 HTML 代碼...</html>`}
              value={inputs[activeTab]}
              onChange={(e) => handleInputChange(e.target.value)}
              disabled={isProcessing}
            />
            {inputs[activeTab].trim() && (
                <div className="absolute bottom-3 right-4 text-xs text-green-600 bg-green-50 px-2 py-1 rounded border border-green-200">
                    已輸入內容
                </div>
            )}
        </div>
        
        <div className="mt-6 flex justify-between items-center">
          <div className="text-xs text-slate-400">
             目前共有 {inputs.filter(i => i.trim().length > 0).length} 個 1688 商品待處理
          </div>
          <button
            type="submit"
            disabled={isProcessing || inputs.every(i => !i.trim())}
            className={`
              flex items-center px-6 py-3 rounded-lg text-white font-medium transition-all
              ${isProcessing || inputs.every(i => !i.trim())
                ? 'bg-slate-400 cursor-not-allowed' 
                : 'bg-indigo-600 hover:bg-indigo-700 shadow-md hover:shadow-lg active:scale-95'}
            `}
          >
            {isProcessing ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                AI 批量分析 1688 中...
              </>
            ) : (
              <>
                <Play className="w-5 h-5 mr-2" />
                開始批量轉換
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default InputSection;