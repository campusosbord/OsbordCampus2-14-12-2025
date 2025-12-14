import { useState, useRef } from "react";
import { FloatingTextToolbar } from "./FloatingTextToolbar";
import { FloatingImageToolbar } from "./FloatingImageToolbar";
import { EditorCoreInstant } from "./EditorCoreInstant";
import { LinkInsertDialog } from "./LinkInsertDialog";
import { ImageUploadDialog } from "./ImageUploadDialog";
import { SelectionManager } from "./utils/selectionUtils";
import { handleInstantPaste } from "./utils/instantPasteUtils";
import { handleImageSelection, resizeImage, alignImage, generateUniqueImageId } from "./utils/imageUtils";
import { useTextSelection } from "@/hooks/useTextSelection";
import { useInstantPasteState } from "@/hooks/useInstantPasteState";

interface VisualContentEditorInstantProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export const VisualContentEditorInstant = ({
  value,
  onChange,
  placeholder = "Contenido de la lección..."
}: VisualContentEditorInstantProps) => {
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const selectionManager = useRef(new SelectionManager()).current;
  
  // Use text selection hook
  const { hasSelection, selectionPosition, clearSelection } = useTextSelection();
  
  // Use instant paste state hook
  const { 
    isPasting, 
    startPasteOperation,
    completePasteOperation 
  } = useInstantPasteState();

  const handleInput = () => {
    if (editorRef.current) {
      const content = editorRef.current.innerHTML;
      onChange(content);
    }
  };

  const execCommand = (command: string, value?: string) => {
    selectionManager.execCommand(command, value);
    handleInput();
  };

  // Basic formatting commands
  const handleBold = () => execCommand('bold');
  const handleItalic = () => execCommand('italic');
  const handleUnderline = () => execCommand('underline');

  // Text alignment commands
  const handleAlignLeft = () => execCommand('justifyLeft');
  const handleAlignCenter = () => execCommand('justifyCenter');
  const handleAlignRight = () => execCommand('justifyRight');

  // Heading commands
  const handleHeading = (level: string) => {
    execCommand('formatBlock', `<h${level}>`);
  };

  // Font size command
  const handleFontSize = (size: string) => {
    execCommand('fontSize', size);
  };

  // Instant paste handling
  const handlePaste = (e: React.ClipboardEvent) => {
    handleInstantPaste(
      e,
      selectionManager.getCurrentRange(),
      editorRef,
      handleImageClick,
      handleInput,
      {
        startPasteOperation,
        completePasteOperation
      }
    );
  };

  const handleLinkInsert = (linkHtml: string) => {
    selectionManager.restoreSelection();
    const currentRange = selectionManager.getCurrentRange();
    if (currentRange) {
      currentRange.deleteContents();
      const temp = document.createElement('div');
      temp.innerHTML = linkHtml;
      const linkElement = temp.firstChild;
      if (linkElement) {
        currentRange.insertNode(linkElement);
      }
    }
    handleInput();
  };

  const handleImageInsert = (imageHtml: string) => {
    selectionManager.restoreSelection();
    const currentRange = selectionManager.getCurrentRange();
    if (currentRange) {
      currentRange.deleteContents();
      const temp = document.createElement('div');
      temp.innerHTML = imageHtml;
      const imageElement = temp.firstChild as HTMLImageElement;
      if (imageElement) {
        const uniqueId = generateUniqueImageId();
        imageElement.id = uniqueId;
        imageElement.classList.add('align-center');
        imageElement.onclick = () => handleImageClick(uniqueId);
        currentRange.insertNode(imageElement);
      }
    }
    handleInput();
  };

  const handleImageClick = (imageId: string) => {
    clearSelection();
    handleImageSelection(imageId, selectedImageId, setSelectedImageId);
  };

  const handleImageResize = (size: 'small' | 'medium' | 'large') => {
    if (selectedImageId) {
      resizeImage(selectedImageId, size);
      handleInput();
    }
  };

  const handleImageAlign = (align: 'left' | 'center' | 'right') => {
    if (selectedImageId) {
      alignImage(selectedImageId, align);
      handleInput();
    }
  };

  const handleDeselectImage = () => {
    if (selectedImageId) {
      const img = document.getElementById(selectedImageId);
      if (img) {
        img.classList.remove('editor-image-selected');
      }
      setSelectedImageId(null);
    }
  };

  // Click outside to deselect image and clear text selection
  const handleEditorClick = (e: React.MouseEvent) => {
    if (e.target !== e.currentTarget && !(e.target as HTMLElement).closest('img')) {
      handleDeselectImage();
    }
  };

  // Handle custom image click events from EditorCore
  const handleEditorCoreClick = (e: React.MouseEvent) => {
    handleEditorClick(e);
    
    // Listen for custom image click events
    if (editorRef.current) {
      editorRef.current.addEventListener('imageClick', ((event: CustomEvent) => {
        handleImageClick(event.detail.imageId);
      }) as EventListener);
    }
  };

  const handleTextToolbarClose = () => {
    clearSelection();
  };

  return (
    <div className="space-y-3">
      {/* Instant paste indicator - minimal and fast */}
      {isPasting && (
        <div className="fixed top-4 right-4 bg-primary text-primary-foreground rounded-lg shadow-lg p-2 z-50">
          <div className="flex items-center space-x-2">
            <div className="animate-pulse rounded-full h-2 w-2 bg-primary-foreground"></div>
            <span className="text-xs">Pegando...</span>
          </div>
        </div>
      )}

      {/* Editor Core - Instant version */}
      <EditorCoreInstant
        value={value}
        placeholder={placeholder}
        onInput={handleInput}
        onBlur={selectionManager.saveSelection}
        onPaste={handlePaste}
        onClick={handleEditorCoreClick}
        editorRef={editorRef}
        isPasting={isPasting}
      />

      {/* Floating Text Toolbar */}
      {hasSelection && selectionPosition && (
        <FloatingTextToolbar
          position={selectionPosition}
          onBold={handleBold}
          onItalic={handleItalic}
          onUnderline={handleUnderline}
          onAlignLeft={handleAlignLeft}
          onAlignCenter={handleAlignCenter}
          onAlignRight={handleAlignRight}
          onHeading={handleHeading}
          onFontSize={handleFontSize}
          onLinkClick={() => {
            selectionManager.saveSelection();
            setShowLinkDialog(true);
          }}
          onClose={handleTextToolbarClose}
        />
      )}

      {/* Floating Image Toolbar */}
      {selectedImageId && (
        <FloatingImageToolbar
          imageId={selectedImageId}
          onImageResize={handleImageResize}
          onImageAlign={handleImageAlign}
          onDeselectImage={handleDeselectImage}
        />
      )}

      {/* Dialogs */}
      <LinkInsertDialog
        open={showLinkDialog}
        onOpenChange={setShowLinkDialog}
        onInsert={handleLinkInsert}
      />
      
      <ImageUploadDialog
        open={showImageDialog}
        onOpenChange={setShowImageDialog}
        onInsert={handleImageInsert}
      />

      {/* Floating button for inserting images */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => {
            selectionManager.saveSelection();
            setShowImageDialog(true);
          }}
          className="bg-primary text-primary-foreground rounded-full w-12 h-12 flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors"
          title="Insertar imagen"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
      </div>
    </div>
  );
};
