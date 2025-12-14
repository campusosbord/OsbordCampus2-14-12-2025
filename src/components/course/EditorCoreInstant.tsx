
import { useRef, useEffect, useCallback, useState, useMemo } from "react";
import { CursorManager } from "./utils/cursorUtils";
import { useInstantTypingDetection } from "@/hooks/useInstantTypingDetection";
import { setSafeInnerHTML } from "@/lib/htmlSanitizer";
import "./rich-text-styles.css";

interface EditorCoreInstantProps {
  value: string;
  placeholder: string;
  onInput: () => void;
  onBlur: () => void;
  onPaste: (e: React.ClipboardEvent) => void;
  onClick: (e: React.MouseEvent) => void;
  editorRef: React.RefObject<HTMLDivElement>;
  isPasting?: boolean;
}

export const EditorCoreInstant = ({
  value,
  placeholder,
  onInput,
  onBlur,
  onPaste,
  onClick,
  editorRef,
  isPasting = false
}: EditorCoreInstantProps) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [lastSyncedValue, setLastSyncedValue] = useState('');
  const updateTimeoutRef = useRef<NodeJS.Timeout>();
  const syncTimeoutRef = useRef<NodeJS.Timeout>();

  // Ultra-fast typing detection during paste
  const { 
    isUserTyping, 
    timeSinceLastInput, 
    userInputFlag, 
    markUserInput 
  } = useInstantTypingDetection({
    enabled: true,
    typingTimeout: isPasting ? 200 : 500,
    inputTimeout: isPasting ? 400 : 1000,
    pasteMode: isPasting
  });

  // Instant input handler
  const handleInput = useCallback((e: React.FormEvent<HTMLDivElement>) => {
    markUserInput();
    
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    
    // Immediate during paste, very fast otherwise
    const debounceTime = isPasting ? 0 : 100;
    
    updateTimeoutRef.current = setTimeout(() => {
      onInput();
    }, debounceTime);
  }, [onInput, markUserInput, isPasting]);

  // Fast content initialization
  const initializeContent = useCallback(() => {
    if (!editorRef.current || !value) {
      return false;
    }
    
    // Don't sync during active paste operations
    if (isPasting || (isUserTyping && timeSinceLastInput < 200)) {
      return false;
    }
    
    const currentHTML = editorRef.current.innerHTML;
    const shouldInitialize = !isInitialized || 
                           (value !== currentHTML && 
                            value !== lastSyncedValue && 
                            value.length > 0 &&
                            timeSinceLastInput > 300);

    if (!shouldInitialize) return false;

    const savedCursor = CursorManager.saveCursor(editorRef.current);
    const cursorPercentage = CursorManager.getCursorPercentage(editorRef.current);
    
    setSafeInnerHTML(editorRef.current, value || '');
    setLastSyncedValue(value);
    setIsInitialized(true);
    
    // Process images and links instantly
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

  // Optimized sync conditions
  const shouldSyncContent = useMemo(() => {
    if (!editorRef.current || !value || isPasting) return false;
    if (isUserTyping || userInputFlag) return false;
    if (timeSinceLastInput < 300) return false;
    
    const currentHTML = editorRef.current.innerHTML;
    return value !== currentHTML && 
           value !== lastSyncedValue &&
           value.length > 0;
  }, [value, isUserTyping, userInputFlag, timeSinceLastInput, lastSyncedValue, editorRef, isPasting]);

  // Fast initialization effect
  useEffect(() => {
    if (!value || isPasting) return;
    
    if (!isUserTyping && !userInputFlag && timeSinceLastInput > 200) {
      const initialized = initializeContent();
      if (initialized) return;
    }

    if (!isUserTyping && !userInputFlag) {
      const initDelay = Math.max(50, 200 - timeSinceLastInput);
      const timeoutId = setTimeout(() => {
        initializeContent();
      }, initDelay);
      
      return () => clearTimeout(timeoutId);
    }
  }, [value, initializeContent, isUserTyping, userInputFlag, timeSinceLastInput, isPasting]);

  // Fast synchronization effect
  useEffect(() => {
    if (!shouldSyncContent || isPasting) return;

    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }

    // Much faster sync
    const syncDelay = 200;
    syncTimeoutRef.current = setTimeout(() => {
      if (!isUserTyping && !userInputFlag && timeSinceLastInput > 300 && !isPasting) {
        initializeContent();
      }
    }, syncDelay);

    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [shouldSyncContent, initializeContent, isUserTyping, userInputFlag, timeSinceLastInput, isPasting]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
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
