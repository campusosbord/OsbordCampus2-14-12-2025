import { processLinks, processLinksInContainer } from './textProcessingUtils';

export const handleInstantPaste = (
  e: React.ClipboardEvent,
  currentRange: Range | null,
  editorRef: React.RefObject<HTMLDivElement>,
  onImageClick: (id: string) => void,
  onInput: () => void,
  pasteState?: {
    startPasteOperation: () => void;
    completePasteOperation: () => void;
  }
): void => {
  const items = e.clipboardData?.items;
  if (!items) return;

  // Check for direct image files first
  for (let i = 0; i < items.length; i++) {
    if (items[i].type.indexOf('image') !== -1) {
      e.preventDefault();
      const file = items[i].getAsFile();
      if (file) {
        pasteState?.startPasteOperation();
        insertImageInstantly(file, currentRange, onImageClick, onInput, pasteState);
      }
      return;
    }
  }

  // Handle HTML/text paste with instant insertion
  const htmlData = e.clipboardData?.getData('text/html');
  const textData = e.clipboardData?.getData('text/plain');
  
  if (htmlData) {
    e.preventDefault();
    pasteState?.startPasteOperation();
    insertHtmlInstantly(htmlData, currentRange, editorRef, onImageClick, onInput, pasteState);
  } else if (textData) {
    e.preventDefault();
    pasteState?.startPasteOperation();
    insertTextInstantly(textData, currentRange, editorRef, onImageClick, onInput, pasteState);
  }
};

const insertImageInstantly = (
  file: File,
  currentRange: Range | null,
  onImageClick: (id: string) => void,
  onInput: () => void,
  pasteState?: {
    completePasteOperation: () => void;
  }
): void => {
  const uniqueId = `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  if (currentRange) {
    try {
      // Create blob URL for instant display
      const blobUrl = URL.createObjectURL(file);
      
      // Create and insert image element immediately
      const img = document.createElement('img');
      img.src = blobUrl;
      img.alt = 'Imagen pegada';
      img.id = uniqueId;
      img.className = 'align-center';
      img.style.maxWidth = '400px';
      img.style.height = 'auto';
      img.style.display = 'block';
      img.style.cursor = 'pointer';
      img.onclick = () => onImageClick(uniqueId);
      
      // Insert immediately without waiting
      currentRange.insertNode(img);
      
      // Update immediately
      onInput();
      
      // Convert to base64 in background (non-blocking)
      setTimeout(() => {
        const reader = new FileReader();
        reader.onload = (event) => {
          img.src = event.target?.result as string;
          URL.revokeObjectURL(blobUrl);
          onInput(); // Update again after conversion
        };
        reader.readAsDataURL(file);
      }, 0);
      
      // Complete paste operation immediately
      pasteState?.completePasteOperation();
      
    } catch (error) {
      console.error('Error inserting image:', error);
      pasteState?.completePasteOperation();
    }
  } else {
    pasteState?.completePasteOperation();
  }
};

const insertHtmlInstantly = (
  htmlData: string,
  currentRange: Range | null,
  editorRef: React.RefObject<HTMLDivElement>,
  onImageClick: (id: string) => void,
  onInput: () => void,
  pasteState?: {
    completePasteOperation: () => void;
  }
): void => {
  if (!currentRange) {
    pasteState?.completePasteOperation();
    return;
  }

  try {
    // Create temporary container
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlData;
    
    // Process images for instant display
    const images = tempDiv.querySelectorAll('img');
    images.forEach((img, index) => {
      const uniqueId = `img-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 9)}`;
      
      img.id = uniqueId;
      img.removeAttribute('width');
      img.removeAttribute('height');
      img.removeAttribute('style');
      img.style.maxWidth = '400px';
      img.style.height = 'auto';
      img.style.display = 'block';
      img.style.cursor = 'pointer';
      img.className = 'align-center';
      img.onclick = () => onImageClick(uniqueId);
      
      // If it's an external URL, convert to blob in background
      if (img.src.startsWith('http')) {
        const originalSrc = img.src;
        
        // Keep original src for immediate display
        setTimeout(() => {
          fetch(originalSrc)
            .then(response => response.blob())
            .then(blob => {
              const reader = new FileReader();
              reader.onload = (event) => {
                img.src = event.target?.result as string;
                onInput(); // Update after conversion
              };
              reader.readAsDataURL(blob);
            })
            .catch(() => {
              // Keep original URL if fetch fails
            });
        }, 0);
      }
    });
    
    // Insert content immediately
    currentRange.deleteContents();
    
    const fragment = document.createDocumentFragment();
    while (tempDiv.firstChild) {
      fragment.appendChild(tempDiv.firstChild);
    }
    
    currentRange.insertNode(fragment);
    
    // Process links immediately
    if (editorRef.current) {
      processLinks(editorRef.current);
      processLinksInContainer(editorRef.current);
    }
    
    // Update immediately
    onInput();
    
    // Complete paste operation immediately
    pasteState?.completePasteOperation();
    
  } catch (error) {
    console.error('Error processing HTML content:', error);
    pasteState?.completePasteOperation();
  }
};

const insertTextInstantly = (
  textData: string,
  currentRange: Range | null,
  editorRef: React.RefObject<HTMLDivElement>,
  onImageClick: (id: string) => void,
  onInput: () => void,
  pasteState?: {
    completePasteOperation: () => void;
  }
): void => {
  if (!currentRange) {
    pasteState?.completePasteOperation();
    return;
  }

  try {
    // Insert text immediately
    const textNode = document.createTextNode(textData);
    currentRange.insertNode(textNode);
    
    // Process content immediately
    if (editorRef.current) {
      processLinks(editorRef.current);
      processLinksInContainer(editorRef.current);
    }
    
    // Update immediately
    onInput();
    
    // Complete paste operation immediately
    pasteState?.completePasteOperation();
    
  } catch (error) {
    console.error('Error inserting text:', error);
    pasteState?.completePasteOperation();
  }
};
