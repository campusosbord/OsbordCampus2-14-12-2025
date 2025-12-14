
import { useRef, useEffect, useCallback, useState } from "react";
import { CursorManager, SelectionRange } from "./utils/cursorUtils";
import "./rich-text-styles.css";

interface EditorCoreProps {
  value: string;
  placeholder: string;
  onInput: () => void;
  onBlur: () => void;
  onPaste: (e: React.ClipboardEvent) => void;
  onClick: (e: React.MouseEvent) => void;
  editorRef: React.RefObject<HTMLDivElement>;
}

export const EditorCore = ({
  value,
  placeholder,
  onInput,
  onBlur,
  onPaste,
  onClick,
  editorRef
}: EditorCoreProps) => {
  const [isUserTyping, setIsUserTyping] = useState(false);
  const [lastKnownValue, setLastKnownValue] = useState(value);
  const [isExternalUpdate, setIsExternalUpdate] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();
  const updateTimeoutRef = useRef<NodeJS.Timeout>();
  const lastInputTimeRef = useRef<number>(0);
  const userInputFlagRef = useRef(false);

  // Enhanced input handler with better user input detection
  const handleInput = useCallback((e: React.FormEvent<HTMLDivElement>) => {
    const now = Date.now();
    lastInputTimeRef.current = now;
    userInputFlagRef.current = true;
    
    console.log('EditorCore: User input detected at', now);
    
    setIsUserTyping(true);
    setIsExternalUpdate(false);
    
    if (editorRef.current) {
      const currentContent = editorRef.current.innerHTML;
      setLastKnownValue(currentContent);
      console.log('EditorCore: Updated lastKnownValue from user input');
    }
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Mark as not typing after delay
    typingTimeoutRef.current = setTimeout(() => {
      console.log('EditorCore: User stopped typing');
      setIsUserTyping(false);
      userInputFlagRef.current = false;
    }, 1500);

    // Call the original onInput handler with longer debounce
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    
    updateTimeoutRef.current = setTimeout(() => {
      console.log('EditorCore: Calling onInput after debounce');
      onInput();
    }, 800); // Increased debounce time
  }, [onInput, editorRef]);

  // Much more restrictive content synchronization
  const syncContent = useCallback(() => {
    if (!editorRef.current) {
      console.log('EditorCore: No editor ref, skipping sync');
      return;
    }

    // Never sync while user is actively typing
    if (isUserTyping || userInputFlagRef.current) {
      console.log('EditorCore: User is typing, skipping sync');
      return;
    }

    // Don't sync if user made very recent changes
    const timeSinceLastInput = Date.now() - lastInputTimeRef.current;
    if (timeSinceLastInput < 3000) {
      console.log('EditorCore: Recent user input detected, skipping sync. Time since last input:', timeSinceLastInput);
      return;
    }

    const currentHTML = editorRef.current.innerHTML;
    
    // Only sync if the incoming value is significantly different and not empty
    const shouldSync = value && 
                      value !== currentHTML && 
                      value !== lastKnownValue &&
                      value.length > 0 &&
                      !isExternalUpdate;

    if (!shouldSync) {
      console.log('EditorCore: No sync needed.');
      return;
    }

    console.log('EditorCore: Syncing content from external source');
    setIsExternalUpdate(true);
    
    // Save cursor position before updating
    const savedCursor = CursorManager.saveCursor(editorRef.current);
    const textOffset = CursorManager.getTextOffset(editorRef.current);
    
    // Update content
    editorRef.current.innerHTML = value || '';
    
    // Process images and links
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

    // Restore cursor position
    if (savedCursor) {
      CursorManager.restoreCursor(editorRef.current, savedCursor);
    } else if (textOffset > 0) {
      CursorManager.setTextOffset(editorRef.current, textOffset);
    }
    
    setLastKnownValue(value);
    
    // Reset external update flag
    setTimeout(() => {
      setIsExternalUpdate(false);
    }, 100);
  }, [value, lastKnownValue, isUserTyping, editorRef, isExternalUpdate]);

  // Very conservative content synchronization effect
  useEffect(() => {
    // Don't sync if user is actively typing or made recent changes
    if (isUserTyping || userInputFlagRef.current) {
      console.log('EditorCore: Effect skipped - user is typing');
      return;
    }

    const timeSinceLastInput = Date.now() - lastInputTimeRef.current;
    if (timeSinceLastInput < 3000) {
      console.log('EditorCore: Effect skipped - recent user input');
      return;
    }

    // Only sync if value actually changed from an external source
    if (value !== lastKnownValue && value && value.length > 0) {
      // Very long delay before syncing to ensure user has finished
      const timeoutId = setTimeout(() => {
        if (!isUserTyping && !userInputFlagRef.current) {
          syncContent();
        }
      }, 1000);

      return () => clearTimeout(timeoutId);
    }
  }, [value, syncContent, isUserTyping, lastKnownValue]);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
    };
  }, []);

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
        style={{ 
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word'
        }}
        suppressContentEditableWarning
        data-placeholder={placeholder}
      />
    </>
  );
};
