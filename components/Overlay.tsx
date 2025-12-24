
import React, { useRef } from 'react';
import { TreeState } from '../types';

interface OverlayProps {
  treeState: TreeState;
  gestureMode: boolean;
  setGestureMode: (val: boolean) => void;
  onAddPhoto: (url: string) => void;
}

export const Overlay: React.FC<OverlayProps> = ({ gestureMode, setGestureMode, onAddPhoto }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      onAddPhoto(url);
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none p-10 flex flex-col justify-between">
      <div className="flex justify-between items-start">
        <div className="border-l-4 border-red-600 pl-8">
            <h2 className="text-5xl font-serif italic text-yellow-50 drop-shadow-lg">Merry Christmas</h2>
        </div>
        
        <div className="flex flex-col gap-4 pointer-events-auto items-end">
            {/* 手势模式开关按钮 */}
            <button 
                onClick={() => setGestureMode(!gestureMode)}
                className={`px-6 py-2 rounded-full border text-[11px] transition-all font-semibold tracking-wider ${gestureMode ? 'bg-yellow-500/30 border-yellow-400 text-yellow-400 shadow-[0_0_15px_rgba(234,179,8,0.4)]' : 'bg-white/5 border-white/20 text-white/50'}`}
            >
                {gestureMode ? "AI 手势：激活中" : "手势模式：已关闭"}
            </button>

            {/* 添加照片按钮 */}
            <button 
                onClick={() => fileInputRef.current?.click()}
                className="px-6 py-2 rounded-full border border-green-500/50 bg-green-500/20 text-green-200 text-[11px] transition-all font-semibold tracking-wider hover:bg-green-500/40 hover:shadow-[0_0_15px_rgba(34,197,94,0.4)]"
            >
                + 添加您的照片
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              onChange={handleFileChange}
            />
        </div>
      </div>

      <div className="max-w-md">
          <div className="h-[2px] w-40 bg-red-600 mb-5" />
          <p className="text-[12px] text-yellow-50/70 leading-relaxed font-light italic">
              {gestureMode 
                ? "握拳聚合，张手散开，捏合放大照片，剪刀手旋转视角。" 
                : "点击屏幕切换状态。"}
          </p>
          <p className="mt-4 text-[10px] text-white/30 uppercase tracking-[0.3em]">
          </p>
      </div>
    </div>
  );
};
