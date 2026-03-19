import React, { useState, useRef, useEffect } from 'react';
import { motion, useDragControls } from 'motion/react';
import { X, Minus, Square, Maximize2 } from 'lucide-react';

interface WindowProps {
  id: string;
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  onClose: () => void;
  onFocus: () => void;
  onMinimize: () => void;
  zIndex: number;
  position: { x: number; y: number };
  size: { width: number; height: number };
  onUpdate: (updates: any) => void;
  isMinimized?: boolean;
}

export const Window: React.FC<WindowProps> = ({
  id,
  title,
  icon,
  children,
  onClose,
  onFocus,
  onMinimize,
  zIndex,
  position,
  size,
  onUpdate,
  isMinimized = false
}) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const dragControls = useDragControls();
  const windowRef = useRef<HTMLDivElement>(null);

  if (isMinimized) return null;

  const handleDragEnd = (event: any, info: any) => {
    onUpdate({ position: { x: position.x + info.offset.x, y: position.y + info.offset.y } });
  };

  const handleResize = (e: React.MouseEvent, direction: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = size.width;
    const startHeight = size.height;
    const startXPos = position.x;
    const startYPos = position.y;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      let newWidth = startWidth;
      let newHeight = startHeight;
      let newX = startXPos;
      let newY = startYPos;

      if (direction.includes('right')) newWidth = Math.max(320, startWidth + deltaX);
      if (direction.includes('bottom')) newHeight = Math.max(240, startHeight + deltaY);
      if (direction.includes('left')) {
        newWidth = Math.max(320, startWidth - deltaX);
        if (newWidth > 320) newX = startXPos + deltaX;
      }
      if (direction.includes('top')) {
        newHeight = Math.max(240, startHeight - deltaY);
        if (newHeight > 240) newY = startYPos + deltaY;
      }

      onUpdate({ size: { width: newWidth, height: newHeight }, position: { x: newX, y: newY } });
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  return (
    <motion.div
      ref={windowRef}
      initial={false}
      animate={{ 
        opacity: 1, 
        scale: 1,
        zIndex,
        width: isMaximized ? '100%' : size.width,
        height: isMaximized ? 'calc(100% - 36px)' : size.height,
        x: isMaximized ? 0 : position.x,
        y: isMaximized ? 36 : position.y,
      }}
      drag={!isMaximized}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      onDragEnd={handleDragEnd}
      onPointerDown={onFocus}
      className="absolute glass rounded-xl overflow-hidden ghost-shadow-md flex flex-col border border-[var(--border)]/30"
      style={{ minWidth: 320, minHeight: 240 }}
    >
      {/* Resize Handles */}
      {!isMaximized && (
        <>
          <div className="absolute top-0 left-0 w-2 h-2 cursor-nw-resize z-50" onMouseDown={(e) => handleResize(e, 'top-left')} />
          <div className="absolute top-0 right-0 w-2 h-2 cursor-ne-resize z-50" onMouseDown={(e) => handleResize(e, 'top-right')} />
          <div className="absolute bottom-0 left-0 w-2 h-2 cursor-sw-resize z-50" onMouseDown={(e) => handleResize(e, 'bottom-left')} />
          <div className="absolute bottom-0 right-0 w-2 h-2 cursor-se-resize z-50" onMouseDown={(e) => handleResize(e, 'bottom-right')} />
          <div className="absolute top-0 left-2 right-2 h-1 cursor-n-resize z-50" onMouseDown={(e) => handleResize(e, 'top')} />
          <div className="absolute bottom-0 left-2 right-2 h-1 cursor-s-resize z-50" onMouseDown={(e) => handleResize(e, 'bottom')} />
          <div className="absolute left-0 top-2 bottom-2 w-1 cursor-w-resize z-50" onMouseDown={(e) => handleResize(e, 'left')} />
          <div className="absolute right-0 top-2 bottom-2 w-1 cursor-e-resize z-50" onMouseDown={(e) => handleResize(e, 'right')} />
        </>
      )}

      {/* Window Header */}
      <div 
        className="h-9 bg-[var(--surface)]/50 border-b border-[var(--border)]/30 flex items-center justify-between px-3 cursor-default select-none"
        onPointerDown={(e) => dragControls.start(e)}
      >
        <div className="flex items-center gap-2">
          <div className="text-[var(--ghost-blue)]">{icon}</div>
          <span className="text-xs font-bold text-[var(--text-primary)]">{title}</span>
        </div>
        
        <div className="flex items-center gap-1">
          <button 
            className="w-6 h-6 rounded-md hover:bg-[var(--text-primary)]/5 flex items-center justify-center text-[var(--text-muted)] transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              onMinimize();
            }}
          >
            <Minus size={14} />
          </button>
          <button 
            className="w-6 h-6 rounded-md hover:bg-[var(--text-primary)]/5 flex items-center justify-center text-[var(--text-muted)] transition-colors"
            onClick={() => setIsMaximized(!isMaximized)}
          >
            {isMaximized ? <Square size={12} /> : <Maximize2 size={12} />}
          </button>
          <button 
            className="w-6 h-6 rounded-md hover:bg-red-500/20 hover:text-red-500 flex items-center justify-center text-[var(--text-muted)] transition-colors"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Window Content */}
      <div className="flex-1 overflow-auto bg-[var(--background)]/30 backdrop-blur-md">
        {children}
      </div>
    </motion.div>
  );
};
