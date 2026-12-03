import React from 'react';
import { ShoppingBag, FileSpreadsheet } from 'lucide-react';

const Header: React.FC = () => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <ShoppingBag className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">1688 轉 WooCommerce CSV 工具</h1>
            <p className="text-xs text-slate-500">智能提取 1688 HTML 並轉換為導入格式</p>
          </div>
        </div>
        <div className="flex items-center text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
          <FileSpreadsheet className="w-4 h-4 mr-2" />
          <span>輸出格式：Excel Compatible CSV</span>
        </div>
      </div>
    </header>
  );
};

export default Header;