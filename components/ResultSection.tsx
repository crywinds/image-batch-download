import React, { useState, useMemo } from 'react';
import { WooProduct } from '../types';
import { generateWooCommerceCsv, getDownloadableImages, getFileExtension, prepareBatchData } from '../utils/csvHelper';
import { removeTextFromImage } from '../services/geminiService';
import { Copy, Check, Eye, FileText, Download, ImageIcon, Sparkles, Loader2, AlertCircle } from 'lucide-react';
import JSZip from 'jszip';
import FileSaver from 'file-saver';

interface ResultSectionProps {
  products: WooProduct[];
  startId?: string;
  skuPrefix: string;
  removeLastN: string;
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const ResultSection: React.FC<ResultSectionProps> = ({ products, startId, skuPrefix, removeLastN }) => {
  const [activeTab, setActiveTab] = useState<'preview' | 'csv'>('csv');
  const [activeProductIndex, setActiveProductIndex] = useState(0); 
  const [copied, setCopied] = useState(false);
  
  const [isDownloading, setIsDownloading] = useState(false);
  const [enableAiCleanup, setEnableAiCleanup] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState('');

  const finalProducts = useMemo(() => {
    const n = parseInt(removeLastN, 10) || 0;
    return products.map(p => {
        let descImages = p.description_images || [];
        descImages = descImages.filter(url => getFileExtension(url) !== 'gif');
        if (n > 0 && descImages.length > 0) {
             descImages = descImages.slice(0, Math.max(0, descImages.length - n));
        }
        return { ...p, description_images: descImages };
    });
  }, [products, removeLastN]);

  const skuMap = useMemo(() => prepareBatchData(finalProducts, skuPrefix), [finalProducts, skuPrefix]);
  const csvContent = generateWooCommerceCsv(finalProducts, skuMap, startId);

  const handleCopy = () => {
    navigator.clipboard.writeText(csvContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
  };

  const handleDownloadImages = async () => {
    setIsDownloading(true);
    setDownloadProgress('初始化...');
    
    try {
      const zip = new JSZip();
      const dateStr = new Date().toISOString().slice(0, 10);
      const rootFolder = zip.folder(`1688-images-${dateStr}`);
      
      let allAssets: { asset: any; sku: string }[] = [];
      finalProducts.forEach(product => {
          const sku = skuMap.get(product) || 'unknown';
          const assets = getDownloadableImages(product, sku);
          assets.forEach(asset => allAssets.push({ asset, sku }));
      });

      let processedCount = 0;
      let failCount = 0;
      const total = allAssets.length;
      let currentWaitMs = 5000; 

      const processAiCleanupWithRetry = async (blob: Blob, filename: string): Promise<Blob> => {
          let attempt = 0;
          const maxRetries = 5;
          let retryDelayMs = 15000;

          while (attempt <= maxRetries) {
              try {
                  const base64 = await blobToBase64(blob);
                  const cleanedBase64 = await removeTextFromImage(base64, blob.type);
                  const byteCharacters = atob(cleanedBase64);
                  const byteNumbers = new Array(byteCharacters.length);
                  for (let i = 0; i < byteCharacters.length; i++) byteNumbers[i] = byteCharacters.charCodeAt(i);
                  return new Blob([new Uint8Array(byteNumbers)], { type: blob.type });
              } catch (error: any) {
                  const isRateLimit = JSON.stringify(error).includes('429') || JSON.stringify(error).includes('RESOURCE_EXHAUSTED');
                  if (isRateLimit && attempt < maxRetries) {
                      setDownloadProgress(`AI 配額限制，等待 ${retryDelayMs/1000}s...`);
                      await delay(retryDelayMs);
                      retryDelayMs = Math.min(retryDelayMs * 1.5, 45000); 
                      attempt++;
                      continue; 
                  }
                  throw error;
              }
          }
          return blob;
      };

      for (const item of allAssets) {
          const { asset } = item;
          processedCount++;
          if (asset.filename.toLowerCase().endsWith('.gif')) continue;
          
          setDownloadProgress(`抓取中 (${processedCount}/${total}): ${asset.filename}`);

          try {
              let proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(asset.originalUrl.replace(/^https?:/, ''))}`;
              if (asset.type === 'description') {
                  proxyUrl += `&w=700&output=jpg`;
              }

              const response = await fetch(proxyUrl);
              if (!response.ok) throw new Error(`HTTP ${response.status}`);
              const blob = await response.blob();
              if (blob.size < 2048) throw new Error("Empty or invalid image");

              let finalBlob = blob;
              if (enableAiCleanup && asset.type === 'description') {
                  setDownloadProgress(`AI 去字中 (${processedCount}/${total})`);
                  await delay(currentWaitMs); 
                  try {
                      finalBlob = await processAiCleanupWithRetry(blob, asset.filename);
                  } catch (e) { 
                    console.error("AI Cleanup fail, using original", e); 
                  }
              }
              rootFolder?.file(asset.filename, finalBlob);
          } catch (e) { 
              failCount++; 
              console.error(`Failed to download ${asset.originalUrl}`, e);
          }
      }

      if (processedCount - failCount > 0) {
        const content = await zip.generateAsync({ type: 'blob' });
        FileSaver.saveAs(content, `natsuhouse-images-${dateStr}.zip`);
        if (failCount > 0) alert(`下載完成，但有 ${failCount} 張圖片抓取失敗。`);
      } else {
        alert("下載失敗：無法抓取到任何圖片，請稍後再試或檢查來源。");
      }
    } catch (error) { 
        console.error("Zip Error", error);
        alert("打包過程中出錯。"); 
    }
    finally { setIsDownloading(false); setDownloadProgress(''); }
  };

  const currentPreviewProduct = finalProducts[activeProductIndex];
  const currentPreviewSku = skuMap.get(currentPreviewProduct) || 'NATSU-UNKNOWN';

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full">
      <div className="border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-start sm:items-center justify-between px-4 py-3 gap-3">
        <div className="flex space-x-1">
          <button onClick={() => setActiveTab('csv')} className={`px-4 py-2 text-sm font-medium border-b-2 ${activeTab === 'csv' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
            <FileText className="w-4 h-4 mr-2 inline" /> CSV 原始碼
          </button>
          <button onClick={() => setActiveTab('preview')} className={`px-4 py-2 text-sm font-medium border-b-2 ${activeTab === 'preview' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500'}`}>
            <Eye className="w-4 h-4 mr-2 inline" /> 資料預覽
          </button>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-white px-3 py-1.5 rounded border border-slate-200 shadow-sm" title="此功能會調用 AI 嘗試移除圖片中的廣告字體">
             <input type="checkbox" id="ai-cleanup" checked={enableAiCleanup} onChange={(e) => setEnableAiCleanup(e.target.checked)} className="w-4 h-4 text-indigo-600" />
             <label htmlFor="ai-cleanup" className="ml-2 text-xs font-medium text-slate-700 flex items-center cursor-pointer">
                <Sparkles className="w-3.5 h-3.5 mr-1 text-purple-500" /> AI 去字 (僅描述圖)
             </label>
          </div>
          <button onClick={handleDownloadImages} disabled={isDownloading} className="flex items-center px-4 py-1.5 rounded text-sm font-medium border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50">
            {isDownloading ? <><Loader2 className="animate-spin mr-2 h-4 w-4" /> <span className="text-xs">{downloadProgress}</span></> : <><Download className="w-4 h-4 mr-1.5" /> 下載圖片包</>}
          </button>
          {activeTab === 'csv' && (
            <button onClick={handleCopy} className="flex items-center px-4 py-1.5 rounded text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700">
              {copied ? <><Check className="w-4 h-4 mr-1.5" /> 已複製</> : <><Copy className="w-4 h-4 mr-1.5" /> 複製 CSV</>}
            </button>
          )}
        </div>
      </div>
      <div className="p-0 flex-grow bg-slate-50 overflow-hidden">
        {activeTab === 'csv' ? (
          <textarea readOnly value={csvContent} className="w-full h-full p-4 font-mono text-xs text-slate-800 bg-white border-0 resize-none focus:ring-0" />
        ) : (
          <div className="flex flex-col md:flex-row h-full">
             {products.length > 1 && (
                <div className="w-64 bg-slate-100 border-r border-slate-200 overflow-y-auto">
                    {finalProducts.map((p, idx) => (
                        <button key={idx} onClick={() => setActiveProductIndex(idx)} className={`w-full text-left px-4 py-3 text-sm border-b transition-colors ${activeProductIndex === idx ? 'bg-white text-indigo-600 border-l-4 border-l-indigo-600' : 'text-slate-600'}`}>
                            {p.name}
                        </button>
                    ))}
                </div>
             )}
             <div className="flex-1 overflow-y-auto p-6 bg-white">
                <h2 className="text-lg font-bold">{currentPreviewProduct.name}</h2>
                <div className="mt-2 text-xs text-slate-500 font-mono">SKU: {currentPreviewSku}</div>
                <div className="mt-4 flex flex-wrap gap-2">
                   {currentPreviewProduct.images?.slice(0, 5).map((img, i) => (
                      <img key={i} src={img} className="w-20 h-20 object-cover rounded border" alt="preview" />
                   ))}
                </div>
                <div className="mt-6 text-sm text-slate-600 border-t pt-4" dangerouslySetInnerHTML={{ __html: currentPreviewProduct.short_description }} />
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResultSection;