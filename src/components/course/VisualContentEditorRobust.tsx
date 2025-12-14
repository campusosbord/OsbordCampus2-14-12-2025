import { useRef, useCallback, useState, useEffect } from "react";
import Prism from "prismjs";
import "prismjs/plugins/line-numbers/prism-line-numbers.js";
import { EditorCoreRobust } from "./EditorCoreRobust";
import { FloatingTextToolbar } from "./FloatingTextToolbar";
import { FloatingImageToolbar } from "./FloatingImageToolbar";
import { SelectionManager } from "./utils/selectionUtils";
import { handleRobustPaste } from "./utils/robustPasteUtils";
import { useRobustPasteState } from "@/hooks/useRobustPasteState";
import { processImages, resizeImage, alignImage } from "./utils/imageUtils";
import { useDebounceUpdate } from "@/hooks/useDebounceUpdate";

interface VisualContentEditorRobustProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export const VisualContentEditorRobust = ({
  value,
  onChange,
  placeholder = "Escribe tu contenido aquí..."
}: VisualContentEditorRobustProps) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const selectionManager = useRef(new SelectionManager());
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [showTextToolbar, setShowTextToolbar] = useState(false);
  const [showImageToolbar, setShowImageToolbar] = useState(false);
  const [toolbarPosition, setToolbarPosition] = useState({ x: 0, y: 0, width: 0, height: 0 });

  // Robust paste state management
  const {
    isPasting,
    pasteProgress,
    pasteStatus,
    startPasteOperation,
    updatePasteProgress,
    setPasteStatus,
    completePasteOperation,
    errorPasteOperation,
    retryPasteOperation
  } = useRobustPasteState();

  // Debounced update for performance
  const { debouncedUpdate } = useDebounceUpdate({
    delay: isPasting ? 100 : 500,
    onUpdate: onChange,
    enableTypingDetection: true
  });

  // Handle content changes - force immediate update for image changes
  const handleContentChange = useCallback((immediate: boolean = false) => {
    if (editorRef.current) {
      const content = editorRef.current.innerHTML;
      if (immediate) {
        // Force immediate update for image changes
        onChange(content);
      } else {
        debouncedUpdate(content);
      }
    }
  }, [debouncedUpdate, onChange]);

  // Handle paste events with robust error handling
  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const currentRange = selectionManager.current.getCurrentRange();
    
    handleRobustPaste(
      e,
      currentRange,
      editorRef,
      handleImageClick,
      handleContentChange,
      {
        startPasteOperation,
        updatePasteProgress,
        setPasteStatus,
        completePasteOperation,
        errorPasteOperation
      }
    );
  }, [handleContentChange, startPasteOperation, updatePasteProgress, setPasteStatus, completePasteOperation, errorPasteOperation]);

  // Handle image clicks
  const handleImageClick = useCallback((imageId: string) => {
    console.log('Image clicked:', imageId);
    
    // Clear previous selection
    if (selectedImageId) {
      const prevImg = document.getElementById(selectedImageId);
      if (prevImg) {
        prevImg.classList.remove('editor-image-selected');
      }
    }
    
    // Set new selection
    const img = document.getElementById(imageId);
    if (img) {
      img.classList.add('editor-image-selected');
      setSelectedImageId(imageId);
      
      // Show image toolbar
      const rect = img.getBoundingClientRect();
      setToolbarPosition({
        x: rect.left + rect.width / 2,
        y: rect.top - 10,
        width: rect.width,
        height: rect.height
      });
      setShowImageToolbar(true);
      setShowTextToolbar(false);
    }
  }, [selectedImageId]);

  // Handle editor clicks
  const handleEditorClick = useCallback((e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    
    if (target.tagName === 'IMG') {
      const imageId = target.id;
      if (imageId) {
        handleImageClick(imageId);
      }
    } else {
      // Clear image selection
      if (selectedImageId) {
        const prevImg = document.getElementById(selectedImageId);
        if (prevImg) {
          prevImg.classList.remove('editor-image-selected');
        }
        setSelectedImageId(null);
        setShowImageToolbar(false);
      }
    }
    
    // Save selection for paste operations
    selectionManager.current.saveSelection();
  }, [selectedImageId, handleImageClick]);

  // Handle text selection for toolbar
  const handleMouseUp = useCallback(() => {
    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      
      setToolbarPosition({
        x: rect.left + rect.width / 2,
        y: rect.top - 10,
        width: rect.width,
        height: rect.height
      });
      setShowTextToolbar(true);
      setShowImageToolbar(false);
    }
    // Don't automatically close toolbar when selection is lost
  }, []);

  // Handle click outside to close toolbars - improved logic
  const handleClickOutside = useCallback((e: MouseEvent) => {
    const target = e.target as HTMLElement;
    const toolbar = document.getElementById('floating-text-toolbar');
    const imageToolbar = document.getElementById('floating-image-toolbar');
    
    // Don't close if clicking on toolbar or its children
    if (toolbar && (toolbar.contains(target) || toolbar === target)) {
      return;
    }
    if (imageToolbar && (imageToolbar.contains(target) || imageToolbar === target)) {
      return;
    }
    
    // Don't close if clicking on editor content (but check if text selection exists)
    if (editorRef.current && editorRef.current.contains(target)) {
      // Only close text toolbar if there's no text selection
      setTimeout(() => {
        const selection = window.getSelection();
        if (!selection || selection.toString().length === 0) {
          setShowTextToolbar(false);
        }
      }, 10); // Small delay to allow selection to complete
      return;
    }
    
    // Close toolbars when clicking outside editor
    setShowTextToolbar(false);
    setShowImageToolbar(false);
  }, []);

  // Handle blur events - improved logic
  const handleBlur = useCallback(() => {
    // Small delay to check if focus moved to toolbar
    setTimeout(() => {
      const activeElement = document.activeElement;
      const toolbar = document.getElementById('floating-text-toolbar');
      const imageToolbar = document.getElementById('floating-image-toolbar');
      
      // Don't close if focus is on any toolbar or its children
      if (toolbar && (toolbar.contains(activeElement) || toolbar === activeElement)) {
        return;
      }
      if (imageToolbar && (imageToolbar.contains(activeElement) || imageToolbar === activeElement)) {
        return;
      }
      
      // Don't close if focus is still on editor
      if (editorRef.current && editorRef.current.contains(activeElement)) {
        return;
      }
      
      // Check if there's still a text selection
      const selection = window.getSelection();
      if (selection && selection.toString().length > 0) {
        return; // Keep toolbar open if text is still selected
      }
      
      // Close toolbars if focus has moved away and no selection
      setShowTextToolbar(false);
      setShowImageToolbar(false);
    }, 150); // Increased delay for better UX
  }, []);

  // Handle image resize with immediate content update
  const handleImageResize = useCallback((size: 'small' | 'medium' | 'large') => {
    if (!selectedImageId) {
      console.warn('No image selected for resize');
      return;
    }
    
    console.log('=== HANDLING IMAGE RESIZE ===');
    console.log('Selected image ID:', selectedImageId);
    console.log('Requested size:', size);
    
    // Use the utility function from imageUtils
    resizeImage(selectedImageId, size);
    
    // Force immediate content update to persist changes
    handleContentChange(true);
    
    // Ensure the image stays selected and toolbar remains visible
    setTimeout(() => {
      const img = document.getElementById(selectedImageId);
      if (img) {
        // Re-apply selection class
        img.classList.add('editor-image-selected');
        
        // Update toolbar position
        const rect = img.getBoundingClientRect();
        setToolbarPosition({
          x: rect.left + rect.width / 2,
          y: rect.top - 10,
          width: rect.width,
          height: rect.height
        });
        
        console.log('Image selection and toolbar updated after resize');
      } else {
        console.error('Could not find image after resize:', selectedImageId);
      }
    }, 50);
    
    console.log('=== END HANDLING IMAGE RESIZE ===');
  }, [selectedImageId, handleContentChange]);

  // Insert code block around current selection
  const handleInsertCodeBlock = useCallback((lang: string) => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!editorRef.current || !editorRef.current.contains(range.commonAncestorContainer)) return;

    // Extract plain text from selection
    const selectedContent = range.cloneContents();
    const tempDiv = document.createElement('div');
    tempDiv.appendChild(selectedContent);
    const text = tempDiv.textContent || '';

    // Create <pre><code class="language-xxx">...</code></pre>
    const pre = document.createElement('pre');
    pre.classList.add('line-numbers');
    const code = document.createElement('code');
    code.className = `language-${lang || 'javascript'}`;
    code.textContent = text;
    pre.appendChild(code);

    // Replace selection with the code block
    range.deleteContents();
    range.insertNode(pre);

    // Move caret after the inserted block
    range.setStartAfter(pre);
    range.setEndAfter(pre);
    sel.removeAllRanges();
    sel.addRange(range);

    // Persist content immediately
    handleContentChange(true);

    // Light, targeted highlighting for the inserted block only
    // This avoids running Prism.highlightAll() on each keystroke
    setTimeout(() => {
      try {
        const codeEl = pre.querySelector('code');
        if (codeEl) {
          Prism.highlightElement(codeEl as Element);
        }
      } catch {}
    }, 0);
  }, [handleContentChange]);

  // Remove code formatting from current selection (unwrap <pre><code>..)
  const handleRemoveCodeBlock = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!editorRef.current) return;

    // Find nearest <pre> ancestor
    let node: Node | null = range.commonAncestorContainer as Node;
    while (node && node !== editorRef.current && (node as HTMLElement).tagName !== 'PRE') {
      node = (node as HTMLElement).parentNode;
    }
    if (!node || node === editorRef.current) return; // Not inside a code block

    const preEl = node as HTMLPreElement;
    // extract text from code/pre
    const text = preEl.textContent || '';
    const p = document.createElement('p');
    p.textContent = text;

    // Replace pre with paragraph
    preEl.replaceWith(p);

    // Restore caret after inserted paragraph
    const newRange = document.createRange();
    newRange.setStartAfter(p);
    newRange.setEndAfter(p);
    sel.removeAllRanges();
    sel.addRange(newRange);

    // Persist content
    handleContentChange(true);
  }, [handleContentChange]);

  // Handle image alignment with immediate content update using alignImage utility
  const handleImageAlign = useCallback((align: 'left' | 'center' | 'right') => {
    if (!selectedImageId) return;
    
    console.log('Aligning image:', selectedImageId, 'to:', align);
    
    // Use the utility function from imageUtils
    alignImage(selectedImageId, align);
    
    // Force immediate content update to persist changes
    handleContentChange(true);
    
    // Keep the image selected after alignment change
    setTimeout(() => {
      const img = document.getElementById(selectedImageId);
      if (img) {
        img.classList.add('editor-image-selected');
      }
    }, 10);
  }, [selectedImageId, handleContentChange]);

  // Handle image deselection
  const handleDeselectImage = useCallback(() => {
    if (selectedImageId) {
      const img = document.getElementById(selectedImageId);
      if (img) {
        img.classList.remove('editor-image-selected');
      }
      setSelectedImageId(null);
      setShowImageToolbar(false);
    }
  }, [selectedImageId]);

  // Handle text formatting - maintain selection after applying changes
  const handleTextFormatting = useCallback((command: string, value?: string) => {
    selectionManager.current.execCommand(command, value);
    handleContentChange();
    
    // Re-save selection after formatting to maintain toolbar position
    setTimeout(() => {
      selectionManager.current.saveSelection();
    }, 10);
  }, [handleContentChange]);

  // Process images when content changes
  useEffect(() => {
    if (editorRef.current && value) {
      processImages(editorRef.current, handleImageClick);
    }
  }, [value, handleImageClick]);

  // Custom image click handler for editor events
  useEffect(() => {
    const handleImageClickEvent = (e: CustomEvent) => {
      const { imageId } = e.detail;
      handleImageClick(imageId);
    };

    const editor = editorRef.current;
    if (editor) {
      editor.addEventListener('imageClick', handleImageClickEvent as EventListener);
      editor.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        editor.removeEventListener('imageClick', handleImageClickEvent as EventListener);
        editor.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [handleImageClick, handleMouseUp]);

  // Add click outside listener
  useEffect(() => {
    document.addEventListener('mousedown', handleClickOutside);
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [handleClickOutside]);

  // Render error state
  const renderErrorState = () => {
    if (pasteStatus !== 'error') return null;

    return (
      <div className="absolute top-2 right-2 bg-red-500 text-white px-3 py-1 rounded-md text-sm shadow-lg z-10">
        <div className="flex items-center gap-2">
          <span>Error al pegar</span>
          <button 
            onClick={retryPasteOperation}
            className="text-xs bg-red-600 hover:bg-red-700 px-2 py-1 rounded"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="relative">
      {renderErrorState()}
      
      <EditorCoreRobust
        value={value}
        placeholder={placeholder}
        onInput={() => handleContentChange()}
        onBlur={handleBlur}
        onPaste={handlePaste}
        onClick={handleEditorClick}
        editorRef={editorRef}
        isPasting={isPasting}
        pasteProgress={pasteProgress}
        pasteStatus={pasteStatus}
      />

      {showTextToolbar && (
        <FloatingTextToolbar
          position={toolbarPosition}
          onBold={() => handleTextFormatting('bold')}
          onItalic={() => handleTextFormatting('italic')}
          onUnderline={() => handleTextFormatting('underline')}
          onAlignLeft={() => handleTextFormatting('justifyLeft')}
          onAlignCenter={() => handleTextFormatting('justifyCenter')}
          onAlignRight={() => handleTextFormatting('justifyRight')}
          onHeading={(level) => handleTextFormatting('formatBlock', `h${level}`)}
          onFontSize={(size) => handleTextFormatting('fontSize', size)}
          onLinkClick={() => {
            const url = prompt('Ingresa la URL:');
            if (url) handleTextFormatting('createLink', url);
          }}
          onCodeBlock={(lang) => handleInsertCodeBlock(lang)}
          onRemoveCodeBlock={handleRemoveCodeBlock}
          onClose={() => setShowTextToolbar(false)}
        />
      )}

      {showImageToolbar && selectedImageId && (
        <FloatingImageToolbar
          imageId={selectedImageId}
          onImageResize={handleImageResize}
          onImageAlign={handleImageAlign}
          onDeselectImage={handleDeselectImage}
        />
      )}
    </div>
  );
};
