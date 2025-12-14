
import { useRef, useEffect, useCallback, useState, useMemo } from "react";
import { CursorManager } from "./utils/cursorUtils";
import { useUserTypingDetection } from "@/hooks/useUserTypingDetection";
import "./rich-text-styles.css";

interface EditorCoreProps {
  value: string;
  placeholder: string;
  onInput: () => void;
  onBlur: () => void;
  onPaste: (e: React.ClipboardEvent) => void;
  onClick: (e: React.MouseEvent) => void;
  editorRef: React.RefObject<HTMLDivElement>;
  isPasting?: boolean;
}

export const EditorCoreOptimized = ({
  value,
  placeholder,
  onInput,
  onBlur,
  onPaste,
  onClick,
  editorRef,
  isPasting = false
}: EditorCoreProps) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [lastSyncedValue, setLastSyncedValue] = useState('');
  const updateTimeoutRef = useRef<NodeJS.Timeout>();
  const initializationTimeoutRef = useRef<NodeJS.Timeout>();
  const syncTimeoutRef = useRef<NodeJS.Timeout>();

  // Use faster typing detection during paste
  const { 
    isUserTyping, 
    timeSinceLastInput, 
    userInputFlag, 
    markUserInput 
  } = useUserTypingDetection({
    enabled: true,
    typingTimeout: isPasting ? 1000 : 2000,  // Faster during paste
    inputTimeout: isPasting ? 2000 : 5000    // Faster during paste
  });

  // Fast input handler with paste-aware debouncing
  const handleInput = useCallback((e: React.FormEvent<HTMLDivElement>) => {
    markUserInput();
    
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    
    // Much faster debounce during paste
    const debounceTime = isPasting ? 300 : (isUserTyping ? 1000 : 500);
    
    updateTimeoutRef.current = setTimeout(() => {
      onInput();
    }, debounceTime);
  }, [onInput, isUserTyping, markUserInput, isPasting]);

  // Initialize editor content with minimal delays
  const initializeContent = useCallback(() => {
    if (!editorRef.current || !value || isPasting) {
      return false;
    }
    
    // During paste, be much less aggressive about initialization
    if (isPasting || isUserTyping || userInputFlag) {
      return false;
    }
    
    const currentHTML = editorRef.current.innerHTML;
    const shouldInitialize = !isInitialized || 
                           (value !== currentHTML && 
                            value !== lastSyncedValue && 
                            value.length > 0 &&
                            timeSinceLastInput > 1000); // Reduced from 4000ms

    if (!shouldInitialize) return false;

    const savedCursor = CursorManager.saveCursor(editorRef.current);
    const cursorPercentage = CursorManager.getCursorPercentage(editorRef.current);
    
    editorRef.current.innerHTML = value || '';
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
  }, [value, editorRef, isInitialized, lastSyncedValue, isUserTyping, userInputFlag, timeSinceLastInput, isPasting]);

  // Much less aggressive sync conditions
  const shouldSyncContent = useMemo(() => {
    if (!editorRef.current || !value || isPasting) return false;
    if (isUserTyping || userInputFlag) return false;
    if (timeSinceLastInput < 1000) return false; // Reduced from 4000ms
    
    const currentHTML = editorRef.current.innerHTML;
    return value !== currentHTML && 
           value !== lastSyncedValue &&
           value.length > 0;
  }, [value, isUserTyping, userInputFlag, timeSinceLastInput, lastSyncedValue, editorRef, isPasting]);

  // Faster sync function
  const syncContent = useCallback(() => {
    if (!shouldSyncContent || !editorRef.current || isPasting) return;
    
    const savedCursor = CursorManager.saveCursor(editorRef.current);
    const cursorPercentage = CursorManager.getCursorPercentage(editorRef.current);
    
    editorRef.current.innerHTML = value || '';
    setLastSyncedValue(value);
    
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

    if (savedCursor) {
      if (!CursorManager.restoreCursor(editorRef.current, savedCursor)) {
        CursorManager.setCursorByPercentage(editorRef.current, cursorPercentage);
      }
    }
  }, [shouldSyncContent, value, editorRef, isPasting]);

  // Initialize content with faster timeouts
  useEffect(() => {
    if (!value || isPasting) return;
    
    if (initializationTimeoutRef.current) {
      clearTimeout(initializationTimeoutRef.current);
    }

    if (!isUserTyping && !userInputFlag && timeSinceLastInput > 500) {
      const initialized = initializeContent();
      if (initialized) return;
    }

    if (!isUserTyping && !userInputFlag) {
      initializationTimeoutRef.current = setTimeout(() => {
        initializeContent();
      }, Math.max(300, 1000 - timeSinceLastInput)); // Much faster
    }
  }, [value, initializeContent, isUserTyping, userInputFlag, timeSinceLastInput, isPasting]);

  // Faster synchronization
  useEffect(() => {
    if (!shouldSyncContent || isPasting) return;

    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }

    // Much faster sync during and after paste
    const syncDelay = isPasting ? 2000 : 1000; // Reduced from 4000-8000ms
    syncTimeoutRef.current = setTimeout(() => {
      if (!isUserTyping && !userInputFlag && timeSinceLastInput > 1000 && !isPasting) {
        syncContent();
      }
    }, syncDelay);

    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [shouldSyncContent, syncContent, isUserTyping, userInputFlag, timeSinceLastInput, isPasting]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
      if (initializationTimeoutRef.current) {
        clearTimeout(initializationTimeoutRef.current);
      }
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, []);

  // Memoized styles to prevent recreation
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
