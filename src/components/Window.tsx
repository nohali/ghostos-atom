import React, { useState, useRef, useEffect } from 'react';
import { motion, useDragControls } from 'motion/react';
import { X, Minus, Square, Maximize2, LayoutGrid } from 'lucide-react';
import { SnapMode } from '../core/WindowManager';
import { TilingMenu } from './TilingMenu';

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
  snapMode?: SnapMode;
  onSnap?: (mode: SnapMode) => void;
}

import { IVE_SPRINGS, Z_INDEX, MAC_OS } from '../config/designTokens';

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
  isMinimized = false,
  snapMode = 'none',
  onSnap
}) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const [isTilingMenuOpen, setIsTilingMenuOpen] = useState(false);
  const [tilingMenuPos, setTilingMenuPos] = useState({ x: 0, y: 0 });
  const dragControls = useDragControls();
  const windowRef = useRef<HTMLDivElement>(null);
  const greenBtnRef = useRef<HTMLButtonElement>(null);

  if (isMinimized) return null;

  const handleDragEnd = (event: any, info: any) => {
    const x = position.x + info.offset.x;
    const y = position.y + info.offset.y;
    
    // Snapping logic
    const threshold = 20;
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;
    
    let newSnapMode: SnapMode = 'none';
    
    if (y < threshold) {
      if (x < threshold) newSnapMode = 'top-left';
      else if (x > screenWidth - threshold) newSnapMode = 'top-right';
      else newSnapMode = 'maximize';
    } else if (y > screenHeight - threshold - 56) { // 56 is dock height
      if (x < threshold) newSnapMode = 'bottom-left';
      else if (x > screenWidth - threshold) newSnapMode = 'bottom-right';
      else newSnapMode = 'bottom';
    } else if (x < threshold) {
      newSnapMode = 'left';
    } else if (x > screenWidth - threshold) {
      newSnapMode = 'right';
    }
    
    if (newSnapMode !== 'none' && onSnap) {
      onSnap(newSnapMode);
    } else {
      onUpdate({ position: { x, y }, snapMode: 'none' });
    }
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

      onUpdate({ size: { width: newWidth, height: newHeight }, position: { x: newX, y: newY }, snapMode: 'none' });
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const getSnapStyles = () => {
    const menuBarHeight = 36;
    const dockHeight = 56;
    const availableHeight = window.innerHeight - menuBarHeight - dockHeight;
    const availableWidth = window.innerWidth;

    switch (snapMode) {
      case 'maximize':
        return { x: 0, y: menuBarHeight, width: '100%', height: availableHeight };
      case 'left':
        return { x: 0, y: menuBarHeight, width: '50%', height: availableHeight };
      case 'right':
        return { x: availableWidth / 2, y: menuBarHeight, width: '50%', height: availableHeight };
      case 'top':
        return { x: 0, y: menuBarHeight, width: '100%', height: availableHeight / 2 };
      case 'bottom':
        return { x: 0, y: menuBarHeight + availableHeight / 2, width: '100%', height: availableHeight / 2 };
      case 'top-left':
        return { x: 0, y: menuBarHeight, width: '50%', height: availableHeight / 2 };
      case 'top-right':
        return { x: availableWidth / 2, y: menuBarHeight, width: '50%', height: availableHeight / 2 };
      case 'bottom-left':
        return { x: 0, y: menuBarHeight + availableHeight / 2, width: '50%', height: availableHeight / 2 };
      case 'bottom-right':
        return { x: availableWidth / 2, y: menuBarHeight + availableHeight / 2, width: '50%', height: availableHeight / 2 };
      default:
        return { x: position.x, y: position.y, width: size.width, height: size.height };
    }
  };

  const snapStyles = getSnapStyles();

  return (
    <motion.div
      ref={windowRef}
      initial={false}
      animate={{ 
        opacity: 1, 
        scale: 1,
        zIndex,
        width: isMaximized ? '100%' : snapStyles.width,
        height: isMaximized ? 'calc(100% - 36px - 56px)' : snapStyles.height,
        x: isMaximized ? 0 : snapStyles.x,
        y: isMaximized ? 36 : snapStyles.y,
      }}
      transition={IVE_SPRINGS.gentle}
      drag={!isMaximized && snapMode === 'none'}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      onDragEnd={handleDragEnd}
      onPointerDown={onFocus}
      className="absolute glass-ultraThick overflow-hidden flex flex-col border border-white/10 focus:outline-none focus:ring-1 focus:ring-white/20"
      style={{ 
        minWidth: 320, 
        minHeight: 240,
        borderRadius: MAC_OS.radius.window,
        boxShadow: MAC_OS.shadow.window,
      }}
      role="dialog"
      aria-labelledby={`window-title-${id}`}
    >
      {/* Resize Handles */}
      {!isMaximized && (
        <>
          <div className="absolute top-0 left-0 w-2 h-2 cursor-nw-resize z-50" onMouseDown={(e) => handleResize(e, 'top-left')} aria-hidden="true" />
          <div className="absolute top-0 right-0 w-2 h-2 cursor-ne-resize z-50" onMouseDown={(e) => handleResize(e, 'top-right')} aria-hidden="true" />
          <div className="absolute bottom-0 left-0 w-2 h-2 cursor-sw-resize z-50" onMouseDown={(e) => handleResize(e, 'bottom-left')} aria-hidden="true" />
          <div className="absolute bottom-0 right-0 w-2 h-2 cursor-se-resize z-50" onMouseDown={(e) => handleResize(e, 'bottom-right')} aria-hidden="true" />
          <div className="absolute top-0 left-2 right-2 h-1 cursor-n-resize z-50" onMouseDown={(e) => handleResize(e, 'top')} aria-hidden="true" />
          <div className="absolute bottom-0 left-2 right-2 h-1 cursor-s-resize z-50" onMouseDown={(e) => handleResize(e, 'bottom')} aria-hidden="true" />
          <div className="absolute left-0 top-2 bottom-2 w-1 cursor-w-resize z-50" onMouseDown={(e) => handleResize(e, 'left')} aria-hidden="true" />
          <div className="absolute right-0 top-2 bottom-2 w-1 cursor-e-resize z-50" onMouseDown={(e) => handleResize(e, 'right')} aria-hidden="true" />
        </>
      )}

      {/* Window Header */}
      <div 
        className="h-10 flex items-center justify-between px-4 cursor-default select-none relative group/header bg-white/[0.02]"
        onPointerDown={(e) => dragControls.start(e)}
      >
        {/* Traffic Lights */}
        <div className="flex items-center gap-2 z-10">
          <button 
            className="w-3 h-3 rounded-full bg-[#FF5F56] border border-black/5 flex items-center justify-center group/btn active:brightness-75 transition-all shadow-sm"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label={`Fermer ${title}`}
          >
            <X size={7} className="opacity-0 group-hover/btn:opacity-100 text-black/60 stroke-[3px]" aria-hidden="true" />
          </button>
          <button 
            className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-black/5 flex items-center justify-center group/btn active:brightness-75 transition-all shadow-sm"
            onClick={(e) => {
              e.stopPropagation();
              onMinimize();
            }}
            aria-label={`Réduire ${title}`}
          >
            <Minus size={7} className="opacity-0 group-hover/btn:opacity-100 text-black/60 stroke-[3px]" aria-hidden="true" />
          </button>
          <button
            ref={greenBtnRef}
            className="w-3 h-3 rounded-full bg-[#27C93F] border border-black/5 flex items-center justify-center group/btn active:brightness-75 transition-all shadow-sm"
            onClick={(e) => {
              if (e.altKey) {
                setIsMaximized(!isMaximized);
              } else {
                const rect = greenBtnRef.current?.getBoundingClientRect();
                if (rect) {
                  setTilingMenuPos({ x: rect.left - 60, y: rect.bottom + 8 });
                }
                setIsTilingMenuOpen(!isTilingMenuOpen);
              }
            }}
            aria-label={`Options de disposition pour ${title}`}
          >
            <LayoutGrid size={6} className="opacity-0 group-hover/btn:opacity-100 text-black/60 stroke-[3px]" aria-hidden="true" />
          </button>
        </div>

        {/* Centered Title */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="flex items-center gap-2 opacity-40 group-hover/header:opacity-100 transition-opacity duration-300">
            <div className="text-[var(--text-primary)] scale-75" aria-hidden="true">{icon}</div>
            <span id={`window-title-${id}`} className="text-[13px] font-bold text-[var(--text-primary)] tracking-tight">{title}</span>
          </div>
        </div>
        
        {/* Spacer for symmetry */}
        <div className="w-12" />
      </div>

      {/* Window Content */}
      <div className={`flex-1 overflow-auto bg-white/[0.02] ${MAC_OS.vibrancy}`}>
        {children}
      </div>

      {/* macOS Sequoia Tiling Menu */}
      <TilingMenu
        isOpen={isTilingMenuOpen}
        onClose={() => setIsTilingMenuOpen(false)}
        onSelect={(mode) => {
          if (mode === 'none') {
            setIsMaximized(false);
            onUpdate({ snapMode: 'none' });
          } else if (mode === 'maximize') {
            setIsMaximized(true);
          } else if (onSnap) {
            setIsMaximized(false);
            onSnap(mode);
          }
        }}
        position={tilingMenuPos}
      />
    </motion.div>
  );
};
