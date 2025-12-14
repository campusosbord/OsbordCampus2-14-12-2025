import { processLinks, processLinksInContainer } from './textProcessingUtils';
import { processImages } from './imageUtils';

export const handlePasteEvent = (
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
        insertImageFileInstantly(file, currentRange, onImageClick, onInput, pasteState);
      }
      return;
    }
  }

  // Handle HTML/text paste
  const htmlData = e.clipboardData?.getData('text/html');
  const textData = e.clipboardData?.getData('text/plain');
  
  if (htmlData) {
    e.preventDefault();
    pasteState?.startPasteOperation();
    insertHtmlContentInstantly(htmlData, currentRange, editorRef, onImageClick, onInput, pasteState);
  } else if (textData) {
    e.preventDefault();
    pasteState?.startPasteOperation();
    insertTextContentInstantly(textData, currentRange, editorRef, onImageClick, onInput, pasteState);
  }
};

const insertImageFileInstantly = (
  file: File,
  currentRange: Range | null,
  onImageClick: (id: string) => void,
  onInput: () => void,
  pasteState?: {
    completePasteOperation: () => void;
  }
): void => {
  const uniqueId = `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  // Create blob URL for instant display
  const blobUrl = URL.createObjectURL(file);
  
  if (currentRange) {
    try {
      // Create image element with blob URL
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
      
      // Insert immediately
      currentRange.insertNode(img);
      
      // Auto-select and update
      onImageClick(uniqueId);
      onInput();
      
      // Convert to base64 in background
      const reader = new FileReader();
      reader.onload = (event) => {
        img.src = event.target?.result as string;
        URL.revokeObjectURL(blobUrl); // Clean up blob URL
      };
      reader.readAsDataURL(file);
      
      pasteState?.completePasteOperation();
      
    } catch (error) {
      console.error('Error inserting image:', error);
      URL.revokeObjectURL(blobUrl);
      pasteState?.completePasteOperation();
    }
  } else {
    URL.revokeObjectURL(blobUrl);
    pasteState?.completePasteOperation();
  }
};

const insertHtmlContentInstantly = (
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
    
    // Find images and process them
    const images = tempDiv.querySelectorAll('img');
    
    if (images.length > 0) {
      // Process all images in parallel
      const imagePromises = Array.from(images).map((img, index) => {
        return processImageElement(img as HTMLImageElement, index, onImageClick);
      });
      
      // Wait for all images to be processed (this is fast since we're using blob URLs)
      Promise.all(imagePromises).then(() => {
        insertProcessedContent(tempDiv, currentRange, editorRef, onImageClick, onInput, pasteState);
      }).catch((error) => {
        console.error('Error processing images:', error);
        insertProcessedContent(tempDiv, currentRange, editorRef, onImageClick, onInput, pasteState);
      });
    } else {
      // No images, insert immediately
      insertProcessedContent(tempDiv, currentRange, editorRef, onImageClick, onInput, pasteState);
    }
    
  } catch (error) {
    console.error('Error processing HTML content:', error);
    pasteState?.completePasteOperation();
  }
};

const processImageElement = (
  img: HTMLImageElement,
  index: number,
  onImageClick: (id: string) => void
): Promise<void> => {
  return new Promise((resolve) => {
    const uniqueId = `img-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Set ID and basic properties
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
    
    // If it's a data URL or blob URL, keep it as is
    if (img.src.startsWith('data:') || img.src.startsWith('blob:')) {
      resolve();
      return;
    }
    
    // If it's an external URL, try to convert to blob
    if (img.src.startsWith('http')) {
      fetch(img.src)
        .then(response => response.blob())
        .then(blob => {
          const blobUrl = URL.createObjectURL(blob);
          img.src = blobUrl;
          
          // Convert to base64 in background
          const reader = new FileReader();
          reader.onload = (event) => {
            img.src = event.target?.result as string;
            URL.revokeObjectURL(blobUrl);
          };
          reader.readAsDataURL(blob);
          
          resolve();
        })
        .catch(() => {
          // If fetch fails, just keep the original URL
          resolve();
        });
    } else {
      resolve();
    }
  });
};

const insertProcessedContent = (
  tempDiv: HTMLDivElement,
  currentRange: Range,
  editorRef: React.RefObject<HTMLDivElement>,
  onImageClick: (id: string) => void,
  onInput: () => void,
  pasteState?: {
    completePasteOperation: () => void;
  }
): void => {
  try {
    currentRange.deleteContents();
    
    // Create document fragment for efficient insertion
    const fragment = document.createDocumentFragment();
    while (tempDiv.firstChild) {
      fragment.appendChild(tempDiv.firstChild);
    }
    
    currentRange.insertNode(fragment);
    
    // Process content immediately
    if (editorRef.current) {
      processImages(editorRef.current, onImageClick);
      processLinks(editorRef.current);
      processLinksInContainer(editorRef.current);
      onInput();
    }
    
    pasteState?.completePasteOperation();
    
  } catch (error) {
    console.error('Error inserting content:', error);
    pasteState?.completePasteOperation();
  }
};

const insertTextContentInstantly = (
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
    
    // Process content
    if (editorRef.current) {
      processImages(editorRef.current, onImageClick);
      processLinks(editorRef.current);
      processLinksInContainer(editorRef.current);
      onInput();
    }
    
    pasteState?.completePasteOperation();
    
  } catch (error) {
    console.error('Error inserting text:', error);
    pasteState?.completePasteOperation();
  }
};
