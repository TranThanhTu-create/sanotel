/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  Plus, 
  Upload, 
  Camera, 
  Calculator, 
  FileText, 
  ChevronRight, 
  Info, 
  RefreshCw,
  Layout,
  Home,
  Utensils,
  Bed,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Dimensions {
  length: number;
  width: number;
  height: number;
}

interface QuoteItem {
  id: number;
  name: string;
  description: string;
  dimensions: Dimensions;
  unit: string;
  quantity: number;
  unitPrice: number;
  total: number;
  aiSuggestion?: string;
}

interface QuoteCategory {
  name: string;
  items: QuoteItem[];
}

export interface AnalysisResult {
  totalAmount: number;
  categories: QuoteCategory[];
  overallDesignPhilosophy: string;
  designSuggestions?: string[];
  generatedImage?: string;
}

const ROOM_TYPES = [
  { id: 'living', name: 'Phòng khách', icon: Home },
  { id: 'kitchen', name: 'Phòng bếp', icon: Utensils },
  { id: 'bedroom', name: 'Phòng ngủ', icon: Bed },
  { id: 'other', name: 'Khác', icon: Layout },
];

export default function App() {
  const [roomType, setRoomType] = useState('living');
  const [description, setDescription] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const runAnalysis = async () => {
    if (!selectedImage && !description) {
      setError("Vui lòng tải ảnh hoặc nhập mô tả căn phòng.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setResult(null);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image: selectedImage,
          description,
          roomType: ROOM_TYPES.find(r => r.id === roomType)?.name
        })
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Phân tích thất bại. Vui lòng thử lại.');
      }
      
      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100 font-sans overflow-x-hidden flex flex-col">
      {/* Top Navigation Bar */}
      <nav className="h-16 border-b border-blue-500/20 px-8 flex items-center justify-between sticky top-0 z-50 bg-[#0B0F19]/80 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 flex items-center justify-center text-blue-500 font-bold text-xl drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]">S</div>
          <span className="font-bold tracking-widest text-xl uppercase text-white">SANOTEL.AI</span>
        </div>
        <div className="flex gap-8 text-[10px] font-black uppercase tracking-[0.2em] text-slate-300">
          <a href="#" className="border-b-2 border-blue-500 pb-1 text-blue-400">Báo Giá</a>
          <a href="#" className="opacity-50 hover:opacity-100 hover:text-blue-400 transition-opacity">Dự Án</a>
          <a href="#" className="opacity-50 hover:opacity-100 hover:text-blue-400 transition-opacity">Vật Liệu</a>
        </div>
      </nav>

      <main className="flex-1 flex flex-col lg:flex-row">
        {/* Left Control Panel / Input */}
        <section className="w-full lg:w-[420px] border-r border-blue-500/20 p-8 flex flex-col gap-8 bg-[#111827]/40 backdrop-blur-md">
          <div>
            <h1 className="text-5xl font-black leading-[0.85] tracking-tight mb-4 uppercase text-transparent bg-clip-text bg-gradient-to-br from-blue-300 to-blue-600">
              THÔNG SỐ<br/>BÁO GIÁ
            </h1>
            <p className="text-[10px] text-blue-400/80 uppercase tracking-[0.2em] font-bold">Cấu hình không gian của bạn để AI đánh giá</p>
          </div>

          <div className="space-y-8">
            {/* Room Category */}
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">01. Loại Phòng</label>
              <div className="grid grid-cols-2 gap-2">
                {ROOM_TYPES.map((type) => (
                  <button
                    key={type.id}
                    onClick={() => setRoomType(type.id)}
                    className={`px-4 py-4 text-[10px] font-black uppercase tracking-widest transition-all rounded-lg border ${
                      roomType === type.id 
                        ? 'bg-blue-600/20 border-blue-500 text-blue-400 drop-shadow-[0_0_10px_rgba(59,130,246,0.3)]' 
                        : 'border-white/5 text-slate-500 bg-white/5 hover:bg-white/10 hover:border-white/10'
                    }`}
                  >
                    <type.icon className="w-4 h-4 mb-2 mx-auto" />
                    {type.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Upload Area */}
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">02. Hình Ảnh Tham Khảo</label>
              <div 
                onClick={() => fileInputRef.current?.click()}
                className={`relative aspect-video rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all overflow-hidden bg-white/5 ${
                  selectedImage ? 'border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.2)]' : 'border-white/10 hover:border-blue-500/50 hover:bg-white/10'
                }`}
              >
                {selectedImage ? (
                  <img src={selectedImage} alt="Preview" className="w-full h-full object-cover opacity-80 mix-blend-screen" />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-slate-400 text-center px-4">
                    <Camera className="w-8 h-8 text-blue-500" strokeWidth={1.5} />
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-300">Tải Lên Ảnh Hoặc Bản Vẽ</p>
                  </div>
                )}
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*" 
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                />
              </div>
            </div>

            {/* Description Area */}
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">03. Yêu Cầu & Diện Tích</label>
              <textarea 
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Gợi ý: Chỉ định vật liệu MDF An Cường, Phong cách Japandi, 25m2..."
                className="w-full min-h-[120px] p-4 bg-white/5 border border-white/10 rounded-xl text-[11px] font-medium outline-none focus:border-blue-500 focus:shadow-[0_0_10px_rgba(59,130,246,0.2)] transition-all resize-none text-slate-200 placeholder:text-slate-600"
              />
            </div>

            {error && (
              <div className="p-4 border border-red-500/30 text-red-400 text-[10px] font-black uppercase tracking-widest bg-red-900/20 rounded-lg">
                LỖI: {error}
              </div>
            )}

            <button
              onClick={runAnalysis}
              disabled={isAnalyzing}
              className="w-full bg-blue-600 text-white rounded-xl py-6 text-sm font-black uppercase tracking-[0.2em] hover:scale-[1.01] hover:bg-blue-500 hover:shadow-[0_0_20px_rgba(59,130,246,0.4)] active:scale-[0.99] transition-all disabled:opacity-50 disabled:hover:scale-100 disabled:hover:shadow-none border border-blue-400/50"
            >
              {isAnalyzing ? (
                <span className="flex items-center justify-center gap-3">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Đang phân tích...
                </span>
              ) : "Tính Toán Báo Giá"}
            </button>
          </div>
        </section>

        {/* Right Preview Panel / Output */}
        <section className="flex-1 p-8 lg:p-12 flex flex-col gap-8 max-w-full overflow-hidden bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#131d3d] via-[#0B0F19] to-[#0B0F19]">
          <AnimatePresence mode="wait">
            {!result && !isAnalyzing && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 border border-white/5 bg-white/5 rounded-2xl flex flex-col items-center justify-center text-slate-500 min-h-[400px]"
              >
                <div className="italic font-serif text-3xl opacity-60 mb-4 tracking-tight text-blue-500">Xem Trước Hệ Thống AI</div>
                <div className="flex gap-4 opacity-30">
                   {[1, 2, 3].map(i => (
                     <div key={i} className="w-12 h-[1px] bg-blue-400" />
                   ))}
                </div>
              </motion.div>
            )}

            {isAnalyzing && (
              <div className="flex-1 space-y-8 animate-pulse">
                <div className="h-24 bg-white/5 rounded-2xl" />
                <div className="h-64 bg-white/5 rounded-2xl" />
                <div className="h-40 bg-white/5 rounded-2xl" />
              </div>
            )}

            {result && !isAnalyzing && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col h-full overflow-hidden"
              >
                {/* Visual result header */}
                <div className="flex justify-between items-end mb-12 border-b border-white/10 pb-8">
                  <div>
                    <h2 className="text-[10px] font-black uppercase tracking-widest text-blue-400 mb-2 drop-shadow-[0_0_5px_rgba(59,130,246,0.6)]">Kết Quả Phân Tích AI</h2>
                    <h3 className="text-4xl font-black tracking-tight uppercase leading-none text-slate-100">
                      {roomType === 'living' ? 'Không Gian Sống Hiện Đại' : 'Nội Thất May Đo'}
                    </h3>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Thời gian thi công</p>
                    <p className="text-3xl font-mono font-bold tracking-tight text-blue-300">15-20 NGÀY</p>
                  </div>
                </div>

                {/* Big Price Display */}
                <div className="bg-gradient-to-br from-blue-900/40 to-[#0B0F19] border border-blue-500/20 text-white rounded-2xl p-8 mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6 shadow-[0_0_30px_rgba(59,130,246,0.15)] relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                  <div className="relative z-10">
                    <p className="text-[10px] font-bold tracking-[0.2em] uppercase mb-1 text-blue-300">Tổng Chi Phí Ước Tính</p>
                    <p className="text-6xl font-mono font-black tracking-tight italic leading-none text-transparent bg-clip-text bg-gradient-to-r from-blue-200 to-blue-500 drop-shadow-sm">
                      {formatPrice(result.totalAmount)}
                    </p>
                  </div>
                  <div className="flex gap-3 relative z-10">
                    <button className="px-6 py-3 bg-blue-600/20 border border-blue-500/50 hover:bg-blue-600/40 text-[10px] font-black uppercase tracking-widest text-blue-200 hover:text-white transition-colors rounded-lg flex items-center gap-2">
                       <FileText className="w-4 h-4" /> Xuất Báo Giá
                    </button>
                  </div>
                </div>

                {/* Philosophy & Suggestions Section */}
                <div className="mb-12 space-y-6">
                  {result.generatedImage && (
                    <div className="w-full aspect-video rounded-2xl overflow-hidden border border-white/10 relative shadow-[0_0_30px_rgba(59,130,246,0.15)] mb-8">
                      <img 
                        src={result.generatedImage} 
                        alt="AI Generated Design" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-2xl"></div>
                      <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 flex items-center gap-2">
                         <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                         <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Thiết Kế AI</span>
                      </div>
                    </div>
                  )}

                  <div className="border-l-4 border-blue-500 bg-blue-500/5 rounded-r-xl pl-8 py-6 italic font-medium text-slate-300 text-lg leading-relaxed relative">
                     &ldquo;{result.overallDesignPhilosophy}&rdquo;
                  </div>

                  {result.designSuggestions && result.designSuggestions.length > 0 && (
                    <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                      <h4 className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-blue-400 mb-4">
                        <AlertCircle className="w-5 h-5" />
                        Gợi ý thiết kế từ AI
                      </h4>
                      <ul className="space-y-3">
                        {result.designSuggestions.map((suggestion, idx) => (
                          <li key={idx} className="flex gap-3 text-sm text-slate-300 leading-relaxed">
                             <CheckCircle2 className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                             <span>{suggestion}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Technical Quote List */}
                <div className="flex-1 overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[1000px]">
                    <thead>
                      <tr className="border-b-2 border-white/10">
                        <th className="py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">Hạng Mục</th>
                        <th className="py-4 text-[10px] font-black uppercase tracking-widest text-slate-500 w-1/3">Cấu hình & Vật tư</th>
                        <th className="py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">KT (D R C)</th>
                        <th className="py-4 text-[10px] font-black uppercase tracking-widest text-slate-500">SL</th>
                        <th className="py-4 text-right text-[10px] font-black uppercase tracking-widest text-slate-500">TẠM TÍNH</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {result.categories.map((category, cIdx) => (
                        <React.Fragment key={cIdx}>
                          <tr className="bg-white/5">
                            <td colSpan={5} className="py-3 px-4 font-black text-[11px] uppercase tracking-[0.3em] text-blue-400">
                              {category.name}
                            </td>
                          </tr>
                          {category.items.map((item) => (
                            <tr key={item.id} className="group hover:bg-white/[0.03] transition-colors">
                              <td className="py-6 align-top">
                                <div className="font-black text-xs uppercase tracking-tight text-slate-200">{item.name}</div>
                              </td>
                              <td className="py-6 align-top">
                                <p className="text-[10px] font-bold uppercase tracking-tight text-slate-400 leading-relaxed mb-2">
                                  {item.description}
                                </p>
                                {item.aiSuggestion && (
                                  <div className="flex gap-2 text-[9px] font-black uppercase text-blue-300 bg-blue-900/30 p-2 rounded border border-blue-500/30">
                                    <Info className="w-3 h-3" />
                                    <span>{item.aiSuggestion}</span>
                                  </div>
                                )}
                              </td>
                              <td className="py-6 align-top font-mono text-[10px] font-bold text-slate-300">
                                {item.dimensions.length}x{item.dimensions.width}x{item.dimensions.height}
                              </td>
                              <td className="py-6 align-top font-mono text-[10px] font-bold text-slate-300">
                                {item.quantity} {item.unit}
                              </td>
                              <td className="py-6 align-top text-right">
                                <div className="font-mono font-black text-sm tracking-tight italic text-slate-200">
                                  {formatPrice(item.total).replace('₫', '')}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-auto pt-8 border-t border-white/10 flex justify-between items-center text-[9px] font-bold uppercase tracking-widest text-slate-500">
                  <div>Vật liệu: Lõi MDF An Cường / Phụ kiện Vickini</div>
                  <div>Vận chuyển: Lắp đặt miễn phí nội thành TP.HCM</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>

      <footer className="h-12 bg-[#050B14] border-t border-white/5 text-slate-400 px-8 flex items-center justify-between text-[10px] font-bold tracking-[0.2em] uppercase">
        <div>Hệ thống: Sanotel.AI v2.5</div>
        <div className="hidden sm:block text-slate-500">Hồ Chí Minh — Xưởng Sản Xuất Sanotel</div>
        <div className="flex gap-6">
          <a href="#" className="hover:text-blue-400 transition-colors">Quy Cách</a>
          <a href="#" className="hover:text-blue-400 transition-colors">Pháp Lý</a>
        </div>
      </footer>
    </div>

  );
}
