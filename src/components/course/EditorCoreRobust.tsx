
import { useRef, useEffect, useCallback, useState, useMemo } from "react";
import { CursorManager } from "./utils/cursorUtils";
import { useInstantTypingDetection } from "@/hooks/useInstantTypingDetection";
import { setSafeInnerHTML } from "@/lib/htmlSanitizer";
import "./rich-text-styles.css";

interface EditorCoreRobustProps {
  value: string;
  placeholder: string;
  onInput: () => void;
  onBlur: () => void;
  onPaste: (e: React.ClipboardEvent) => void;
  onClick: (e: React.MouseEvent) => void;
  editorRef: React.RefObject<HTMLDivElement>;
  isPasting?: boolean;
  pasteProgress?: number;
  pasteStatus?: 'idle' | 'processing-text' | 'processing-images' | 'completed' | 'error';
}

export const EditorCoreRobust = ({
  value,
  placeholder,
  onInput,
  onBlur,
  onPaste,
  onClick,
  editorRef,
  isPasting = false,
  pasteProgress = 0,
  pasteStatus = 'idle'
}: EditorCoreRobustProps) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [lastSyncedValue, setLastSyncedValue] = useState('');
  const updateTimeoutRef = useRef<NodeJS.Timeout>();

  // Adaptive typing detection based on paste state
  const { 
    isUserTyping, 
    timeSinceLastInput, 
    userInputFlag, 
    markUserInput 
  } = useInstantTypingDetection({
    enabled: true,
    typingTimeout: isPasting ? 100 : 300,
    inputTimeout: isPasting ? 200 : 600,
    pasteMode: isPasting
  });

  // Robust input handler with paste awareness
  const handleInput = useCallback((e: React.FormEvent<HTMLDivElement>) => {
    markUserInput();
    
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    
    // Immediate response during paste, fast otherwise
    const debounceTime = isPasting ? 0 : 50;
    
    if (debounceTime === 0) {
      onInput();
    } else {
      updateTimeoutRef.current = setTimeout(() => {
        onInput();
      }, debounceTime);
    }
  }, [onInput, markUserInput, isPasting]);

  // Robust content initialization
  const initializeContent = useCallback(() => {
    if (!editorRef.current || !value) {
      return false;
    }
    
    // Be very conservative during paste operations
    if (isPasting || pasteStatus === 'processing-text' || pasteStatus === 'processing-images') {
      return false;
    }
    
    // Only sync if user is not actively typing
    if (isUserTyping && timeSinceLastInput < 200) {
      return false;
    }
    
    const currentHTML = editorRef.current.innerHTML;
    const shouldInitialize = !isInitialized || 
                           (value !== currentHTML && 
                            value !== lastSyncedValue && 
                            value.length > 0 &&
                            timeSinceLastInput > 300);

    if (!shouldInitialize) return false;

    // Save cursor position
    const savedCursor = CursorManager.saveCursor(editorRef.current);
    const cursorPercentage = CursorManager.getCursorPercentage(editorRef.current);
    
    // Set content safely
    setSafeInnerHTML(editorRef.current, value || '');
    setLastSyncedValue(value);
    setIsInitialized(true);
    
    // Process images immediately
    const images = editorRef.current.querySelectorAll('img');
    images.forEach((img: Element) => {
      const imageElement = img as HTMLImageElement;
      if (!imageElement.id) {
        imageElement.id = `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      }
      if (!imageElement.onclick) {
        imageElement.onclick = () => {
          const event = new CustomEvent('imageClick', { detail: { imageId: imageElement.id } });
          editorRef.current?.dispatchEvent(event);
        };
      }
    });

    // Process links immediately
    const links = editorRef.current.querySelectorAll('a');
    links.forEach((link: Element) => {
      const linkElement = link as HTMLAnchorElement;
      if (!linkElement.target) {
        linkElement.target = '_blank';
        linkElement.rel = 'noopener noreferrer';
      }
    });

    // Restore cursor position
    if (savedCursor && !CursorManager.restoreCursor(editorRef.current, savedCursor)) {
      CursorManager.setCursorByPercentage(editorRef.current, cursorPercentage);
    }
    
    return true;
  }, [value, editorRef, isInitialized, lastSyncedValue, isUserTyping, timeSinceLastInput, isPasting, pasteStatus]);

  // Smart synchronization effect
  useEffect(() => {
    if (!value || isPasting || pasteStatus !== 'idle') return;
    
    // Use requestAnimationFrame for smooth updates
    if (!isUserTyping && !userInputFlag && timeSinceLastInput > 200) {
      requestAnimationFrame(() => {
        initializeContent();
      });
      return;
    }

    // Fallback timeout for edge cases
    if (!isUserTyping && !userInputFlag) {
      const timeoutId = setTimeout(() => {
        initializeContent();
      }, 100);
      
      return () => clearTimeout(timeoutId);
    }
  }, [value, initializeContent, isUserTyping, userInputFlag, timeSinceLastInput, isPasting, pasteStatus]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
    };
  }, []);

  // Memoized styles
  const editorStyles = useMemo(() => ({
    whiteSpace: 'pre-wrap' as const,
    wordBreak: 'break-word' as const,
    opacity: isPasting ? 0.7 : 1,
    transition: 'opacity 0.2s ease'
  }), [isPasting]);

  // Render paste progress indicator
  const renderPasteProgress = () => {
    if (!isPasting || pasteStatus === 'idle') return null;

    const getStatusText = () => {
      switch (pasteStatus) {
        case 'processing-text':
          return 'Procesando texto...';
        case 'processing-images':
          return 'Procesando imágenes...';
        case 'completed':
          return 'Completado';
        case 'error':
          return 'Error al pegar';
        default:
          return 'Pegando...';
      }
    };

    return (
      <div className="absolute top-2 right-2 bg-blue-500 text-white px-3 py-1 rounded-md text-sm shadow-lg z-10">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
          <span>{getStatusText()}</span>
          <span className="text-xs">({pasteProgress}%)</span>
        </div>
      </div>
    );
  };

  return (
    <>
      <style>
        {`
          .robust-editor[contenteditable]:empty:before {
            content: attr(data-placeholder);
            color: #9ca3af;
            pointer-events: none;
          }
          
          .robust-editor[contenteditable] img {
            cursor: pointer;
            border: 2px solid transparent;
            border-radius: 8px;
            transition: all 0.2s ease;
          }
          
          .robust-editor[contenteditable] img:not(.align-left):not(.align-center):not(.align-right) {
            margin: 16px 0;
          }
          
          .robust-editor[contenteditable] img:hover {
            border-color: hsl(var(--primary));
            box-shadow: 0 0 0 2px hsl(var(--primary) / 0.1);
          }
          
          .robust-editor[contenteditable] img.editor-image-selected {
            border-color: hsl(var(--primary));
            box-shadow: 0 0 0 3px hsl(var(--primary) / 0.2);
          }
        `}
      </style>

      <div className="relative">
        {renderPasteProgress()}
        
        <div 
          ref={editorRef}
          contentEditable
          onInput={handleInput}
          onBlur={onBlur}
          onPaste={onPaste}
          onClick={onClick}
          className="robust-editor rich-text-content min-h-[200px] p-4 border rounded-md bg-white prose max-w-none focus:outline-none focus:ring-2 focus:ring-blue-500"
          style={editorStyles}
          suppressContentEditableWarning
          data-placeholder={placeholder}
        />
      </div>
    </>
  );
};
