
import { useRef, useEffect, useCallback, useState, useMemo } from "react";
import { CursorManager } from "./utils/cursorUtils";
import { useUltraFastTypingDetection } from "@/hooks/useUltraFastTypingDetection";
import { setSafeInnerHTML } from "@/lib/htmlSanitizer";
import "./rich-text-styles.css";

interface EditorCoreUltraFastProps {
  value: string;
  placeholder: string;
  onInput: () => void;
  onBlur: () => void;
  onPaste: (e: React.ClipboardEvent) => void;
  onClick: (e: React.MouseEvent) => void;
  editorRef: React.RefObject<HTMLDivElement>;
  isPasting?: boolean;
}

export const EditorCoreUltraFast = ({
  value,
  placeholder,
  onInput,
  onBlur,
  onPaste,
  onClick,
  editorRef,
  isPasting = false
}: EditorCoreUltraFastProps) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [lastSyncedValue, setLastSyncedValue] = useState('');
  const updateTimeoutRef = useRef<NodeJS.Timeout>();

  // Ultra-fast typing detection
  const { 
    isUserTyping, 
    timeSinceLastInput, 
    userInputFlag, 
    markUserInput 
  } = useUltraFastTypingDetection({
    enabled: true,
    typingTimeout: isPasting ? 50 : 200,
    inputTimeout: isPasting ? 100 : 400,
    pasteMode: isPasting
  });

  // Ultra-fast input handler with zero delays during paste
  const handleInput = useCallback((e: React.FormEvent<HTMLDivElement>) => {
    markUserInput();
    
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    
    // Zero delay during paste, minimal delay otherwise
    const debounceTime = isPasting ? 0 : 16; // 0ms during paste, 16ms (~60fps) otherwise
    
    if (debounceTime === 0) {
      onInput();
    } else {
      updateTimeoutRef.current = setTimeout(() => {
        onInput();
      }, debounceTime);
    }
  }, [onInput, markUserInput, isPasting]);

  // Ultra-fast content initialization
  const initializeContent = useCallback(() => {
    if (!editorRef.current || !value) {
      return false;
    }
    
    // During paste, be extremely permissive
    if (isPasting) {
      return false;
    }
    
    // Much more aggressive conditions for non-paste scenarios
    if (isUserTyping && timeSinceLastInput < 100) {
      return false;
    }
    
    const currentHTML = editorRef.current.innerHTML;
    const shouldInitialize = !isInitialized || 
                           (value !== currentHTML && 
                            value !== lastSyncedValue && 
                            value.length > 0 &&
                            timeSinceLastInput > 200);

    if (!shouldInitialize) return false;

    const savedCursor = CursorManager.saveCursor(editorRef.current);
    const cursorPercentage = CursorManager.getCursorPercentage(editorRef.current);
    
    setSafeInnerHTML(editorRef.current, value || '');
    setLastSyncedValue(value);
    setIsInitialized(true);
    
    // Process images and links immediately
    const images = editorRef.current.querySelectorAll('img');
    images.forEach((img: Element) => {
      const imageElement = img as HTMLImageElement;
      if (!imageElement.id) {
        imageElement.id = `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      }
      imageElement.onclick = () => {
        const event = new CustomEvent('imageClick', { detail: { imageId: imageElement.id } });
        editorRef.current?.dispatchEvent(event);
      };
    });

    const links = editorRef.current.querySelectorAll('a');
    links.forEach((link: Element) => {
      const linkElement = link as HTMLAnchorElement;
      if (!linkElement.target) {
        linkElement.target = '_blank';
        linkElement.rel = 'noopener noreferrer';
      }
    });

    if (savedCursor && !CursorManager.restoreCursor(editorRef.current, savedCursor)) {
      CursorManager.setCursorByPercentage(editorRef.current, cursorPercentage);
    }
    
    return true;
  }, [value, editorRef, isInitialized, lastSyncedValue, isUserTyping, timeSinceLastInput, isPasting]);

  // Ultra-fast initialization effect
  useEffect(() => {
    if (!value || isPasting) return;
    
    // Use requestAnimationFrame for ultra-fast updates
    if (!isUserTyping && !userInputFlag && timeSinceLastInput > 100) {
      requestAnimationFrame(() => {
        initializeContent();
      });
      return;
    }

    if (!isUserTyping && !userInputFlag) {
      const timeoutId = setTimeout(() => {
        initializeContent();
      }, 16); // 60fps updates
      
      return () => clearTimeout(timeoutId);
    }
  }, [value, initializeContent, isUserTyping, userInputFlag, timeSinceLastInput, isPasting]);

  // Cleanup timeouts on unmount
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
    wordBreak: 'break-word' as const
  }), []);

  return (
    <>
      {/* Enhanced CSS styles for the editor */}
      <style>
        {`
          .visual-editor[contenteditable]:empty:before {
            content: attr(data-placeholder);
            color: #9ca3af;
            pointer-events: none;
          }
          
          .visual-editor[contenteditable] img {
            cursor: pointer;
            border: 2px solid transparent;
            border-radius: 8px;
            margin: 16px 0;
            transition: all 0.2s ease;
          }
          
          .visual-editor[contenteditable] img:hover {
            border-color: hsl(var(--primary));
            box-shadow: 0 0 0 2px hsl(var(--primary) / 0.1);
          }
          
          .visual-editor[contenteditable] img.editor-image-selected {
            border-color: hsl(var(--primary));
            box-shadow: 0 0 0 3px hsl(var(--primary) / 0.2);
          }
        `}
      </style>

      {/* Visual Editor */}
      <div 
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onBlur={onBlur}
        onPaste={onPaste}
        onClick={onClick}
        className="visual-editor rich-text-content min-h-[200px] p-4 border rounded-md bg-white prose max-w-none focus:outline-none focus:ring-2 focus:ring-blue-500"
        style={editorStyles}
        suppressContentEditableWarning
        data-placeholder={placeholder}
      />
    </>
  );
};
