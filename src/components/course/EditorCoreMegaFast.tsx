import { useRef, useEffect, useCallback, useState } from "react";
import { CursorManager } from "./utils/cursorUtils";
import { useMegaFastTypingDetection } from "@/hooks/useMegaFastTypingDetection";
import { setSafeInnerHTML } from "@/lib/htmlSanitizer";
import "./rich-text-styles.css";

interface EditorCoreMegaFastProps {
  value: string;
  placeholder: string;
  onInput: () => void;
  onBlur: () => void;
  onPaste: (e: React.ClipboardEvent) => void;
  onClick: (e: React.MouseEvent) => void;
  editorRef: React.RefObject<HTMLDivElement>;
}

export const EditorCoreMegaFast = ({
  value,
  placeholder,
  onInput,
  onBlur,
  onPaste,
  onClick,
  editorRef
}: EditorCoreMegaFastProps) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const lastValueRef = useRef('');

  // MEGA fast typing detection
  const { isUserTyping, markUserInput } = useMegaFastTypingDetection();

  // MEGA fast input handler - no debouncing
  const handleInput = useCallback((e: React.FormEvent<HTMLDivElement>) => {
    markUserInput();
    onInput();
  }, [onInput, markUserInput]);

  // MEGA fast content initialization
  const initializeContent = useCallback(() => {
    if (!editorRef.current || !value || isUserTyping) {
      return;
    }
    
    // Only update if value actually changed
    if (value === lastValueRef.current) {
      return;
    }

    const currentHTML = editorRef.current.innerHTML;
    if (value === currentHTML) {
      return;
    }

    // Save cursor only if we have selection
    const savedCursor = CursorManager.saveCursor(editorRef.current);
    
    // INSTANT content update
    setSafeInnerHTML(editorRef.current, value || '');
    lastValueRef.current = value;
    setIsInitialized(true);
    
    // MINIMAL image processing
    const images = editorRef.current.querySelectorAll('img');
    for (const img of images) {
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
    }

    // MINIMAL link processing
    const links = editorRef.current.querySelectorAll('a:not([target])');
    for (const link of links) {
      const linkElement = link as HTMLAnchorElement;
      linkElement.target = '_blank';
      linkElement.rel = 'noopener noreferrer';
    }

    // Restore cursor
    if (savedCursor) {
      CursorManager.restoreCursor(editorRef.current, savedCursor);
    }
  }, [value, editorRef, isUserTyping]);

  // MEGA fast initialization effect
  useEffect(() => {
    if (!value) return;
    
    if (!isUserTyping) {
      // Use requestAnimationFrame for immediate updates
      requestAnimationFrame(() => {
        initializeContent();
      });
    }
  }, [value, initializeContent, isUserTyping]);

  return (
    <>
      <style>
        {`
          .mega-fast-editor[contenteditable]:empty:before {
            content: attr(data-placeholder);
            color: #9ca3af;
            pointer-events: none;
          }
          
          .mega-fast-editor[contenteditable] img {
            cursor: pointer;
            border: 2px solid transparent;
            border-radius: 8px;
            margin: 16px 0;
            transition: border-color 0.1s ease;
          }
          
          .mega-fast-editor[contenteditable] img:hover {
            border-color: hsl(var(--primary));
          }
          
          .mega-fast-editor[contenteditable] img.editor-image-selected {
            border-color: hsl(var(--primary));
            box-shadow: 0 0 0 3px hsl(var(--primary) / 0.2);
          }
        `}
      </style>

      <div 
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onBlur={onBlur}
        onPaste={onPaste}
        onClick={onClick}
        className="mega-fast-editor rich-text-content min-h-[200px] p-4 border rounded-md bg-white prose max-w-none focus:outline-none focus:ring-2 focus:ring-blue-500"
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