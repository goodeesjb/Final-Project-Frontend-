import React, { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom';

interface TooltipProps {
  content: string;
  children: React.ReactNode;
  className?: string;
}

export function Tooltip({ content, children, className = "inline-flex items-center justify-center" }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const triggerRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      // fixed 포지셔닝이므로 스크롤을 더하지 않고, 현재 뷰포트 절대 좌표를 그대로 매핑
      setCoords({
        x: rect.left + rect.width / 2,
        y: rect.top - 6 
      });
      setVisible(true);
    }
  };

  const handleMouseLeave = () => {
    setVisible(false);
  };

  // 마운트 시점 확인
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  return (
    <div 
      ref={triggerRef} 
      className={className}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}
      {visible && mounted && ReactDOM.createPortal(
        <div 
          className="fixed z-[9999] select-none pointer-events-none -translate-x-1/2 -translate-y-full"
          style={{ 
            left: `${coords.x}px`, 
            top: `${coords.y}px` 
          }}
        >
          <div className="bg-slate-900 text-white text-[10px] font-bold px-2.5 py-1.5 rounded-lg shadow-md whitespace-nowrap border border-slate-800 tracking-tight leading-none">
            {content}
          </div>
          {/* 아래쪽 꼬리 화살표 */}
          <div className="w-1.5 h-1.5 bg-slate-900 rotate-45 mx-auto -mt-1 border-r border-b border-slate-800" />
        </div>,
        document.body
      )}
    </div>
  );
}
