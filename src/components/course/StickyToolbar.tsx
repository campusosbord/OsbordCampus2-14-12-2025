
import { useState, useEffect, useRef } from "react";
import { TextFormattingToolbar } from "./TextFormattingToolbar";

interface StickyToolbarProps {
  onBold: () => void;
  onItalic: () => void;
  onUnderline: () => void;
  onAlignLeft: () => void;
  onAlignCenter: () => void;
  onAlignRight: () => void;
  onHeading: (level: string) => void;
  onFontSize: (size: string) => void;
  onLinkClick: () => void;
  onImageClick: () => void;
}

export const StickyToolbar = (props: StickyToolbarProps) => {
  const [isSticky, setIsSticky] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsSticky(!entry.isIntersecting);
      },
      { 
        threshold: 0,
        rootMargin: '-60px 0px 0px 0px' // Offset from top to avoid overlapping with navigation
      }
    );

    if (sentinelRef.current) {
      observer.observe(sentinelRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Sentinel element to detect when toolbar should become sticky */}
      <div ref={sentinelRef} className="h-1 -mb-1" />
      
      <div
        ref={toolbarRef}
        className={`transition-all duration-300 ease-in-out z-50 ${
          isSticky 
            ? 'sticky top-16 shadow-lg bg-white border-b backdrop-blur-sm bg-white/95' 
            : 'relative'
        }`}
      >
        {/* Collapse/Expand button when sticky */}
        {isSticky && (
          <div className="flex justify-between items-center px-3 py-1 bg-gray-50 border-b border-gray-200">
            <span className="text-xs text-gray-600 font-medium">
              Herramientas de edición
            </span>
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="text-xs text-blue-600 hover:text-blue-800 transition-colors px-2 py-1 rounded hover:bg-blue-50"
            >
              {isCollapsed ? 'Expandir' : 'Contraer'}
            </button>
          </div>
        )}
        
        {/* Main toolbar content */}
        <div className={`transition-all duration-300 overflow-hidden ${
          isSticky && isCollapsed ? 'max-h-0 opacity-0' : 'max-h-none opacity-100'
        }`}>
          <TextFormattingToolbar {...props} />
        </div>
        
        {/* Visual indicator when toolbar is sticky */}
        {isSticky && !isCollapsed && (
          <div className="absolute -bottom-1 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-purple-500 opacity-40" />
        )}
      </div>
    </>
  );
};
