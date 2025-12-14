
import { processLinks, processLinksInContainer } from './textProcessingUtils';

interface RobustPasteState {
  startPasteOperation: () => void;
  updatePasteProgress: (progress: number) => void;
  setPasteStatus: (status: 'idle' | 'processing-text' | 'processing-images' | 'completed' | 'error') => void;
  completePasteOperation: () => void;
  errorPasteOperation: (error: string) => void;
}

export const handleRobustPaste = (
  e: React.ClipboardEvent,
  currentRange: Range | null,
  editorRef: React.RefObject<HTMLDivElement>,
  onImageClick: (id: string) => void,
  onInput: () => void,
  pasteState: RobustPasteState
): void => {
  const items = e.clipboardData?.items;
  if (!items) return;

  e.preventDefault();
  pasteState.startPasteOperation();

  try {
    // Check for direct image files first
    const imageFiles = Array.from(items).filter(item => item.type.indexOf('image') !== -1);
    if (imageFiles.length > 0) {
      handleImageFilesPaste(imageFiles, currentRange, onImageClick, onInput, pasteState);
      return;
    }

    // Handle HTML/text paste
    const htmlData = e.clipboardData?.getData('text/html');
    const textData = e.clipboardData?.getData('text/plain');
    
    if (htmlData) {
      handleHtmlPasteRobust(htmlData, currentRange, editorRef, onImageClick, onInput, pasteState);
    } else if (textData) {
      handleTextPasteRobust(textData, currentRange, editorRef, onImageClick, onInput, pasteState);
    } else {
      pasteState.errorPasteOperation('No valid content found to paste');
    }
  } catch (error) {
    pasteState.errorPasteOperation(`Paste operation failed: ${error}`);
  }
};

const handleImageFilesPaste = (
  imageFiles: DataTransferItem[],
  currentRange: Range | null,
  onImageClick: (id: string) => void,
  onInput: () => void,
  pasteState: RobustPasteState
): void => {
  if (!currentRange) {
    pasteState.errorPasteOperation('No cursor position found');
    return;
  }

  pasteState.setPasteStatus('processing-images');
  pasteState.updatePasteProgress(20);

  const processedImages: Promise<void>[] = [];

  imageFiles.forEach((item, index) => {
    const file = item.getAsFile();
    if (file) {
      const promise = insertImageFileRobust(file, currentRange, onImageClick, index, imageFiles.length);
      processedImages.push(promise);
    }
  });

  Promise.all(processedImages)
    .then(() => {
      pasteState.updatePasteProgress(100);
      onInput();
      pasteState.completePasteOperation();
    })
    .catch((error) => {
      pasteState.errorPasteOperation(`Image processing failed: ${error}`);
    });
};

const handleHtmlPasteRobust = async (
  htmlData: string,
  currentRange: Range | null,
  editorRef: React.RefObject<HTMLDivElement>,
  onImageClick: (id: string) => void,
  onInput: () => void,
  pasteState: RobustPasteState
): Promise<void> => {
  if (!currentRange) {
    pasteState.errorPasteOperation('No cursor position found');
    return;
  }

  try {
    pasteState.setPasteStatus('processing-text');
    pasteState.updatePasteProgress(10);

    // Create temporary container for processing
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlData;
    
    // Process text content first
    const textContent = tempDiv.textContent || '';
    if (textContent.trim()) {
      insertTextImmediate(textContent, currentRange);
      pasteState.updatePasteProgress(30);
    }

    // Find and process images
    const images = tempDiv.querySelectorAll('img');
    if (images.length > 0) {
      pasteState.setPasteStatus('processing-images');
      pasteState.updatePasteProgress(40);

      const imagePromises = Array.from(images).map((img, index) => 
        processImageElementRobust(img as HTMLImageElement, index, onImageClick, images.length)
      );

      // Process images in batches of 3 to avoid overwhelming the browser
      const batchSize = 3;
      for (let i = 0; i < imagePromises.length; i += batchSize) {
        const batch = imagePromises.slice(i, i + batchSize);
        await Promise.allSettled(batch);
        
        const progress = 40 + ((i + batchSize) / imagePromises.length) * 50;
        pasteState.updatePasteProgress(progress);
      }

      // Insert processed content
      await insertProcessedContentRobust(tempDiv, currentRange, editorRef, onImageClick);
    } else {
      // No images, insert HTML content directly
      await insertProcessedContentRobust(tempDiv, currentRange, editorRef, onImageClick);
    }

    pasteState.updatePasteProgress(100);
    onInput();
    pasteState.completePasteOperation();

  } catch (error) {
    pasteState.errorPasteOperation(`HTML processing failed: ${error}`);
  }
};

const handleTextPasteRobust = (
  textData: string,
  currentRange: Range | null,
  editorRef: React.RefObject<HTMLDivElement>,
  onImageClick: (id: string) => void,
  onInput: () => void,
  pasteState: RobustPasteState
): void => {
  if (!currentRange) {
    pasteState.errorPasteOperation('No cursor position found');
    return;
  }

  try {
    pasteState.setPasteStatus('processing-text');
    pasteState.updatePasteProgress(50);

    insertTextImmediate(textData, currentRange);
    
    if (editorRef.current) {
      processLinks(editorRef.current);
      processLinksInContainer(editorRef.current);
    }

    pasteState.updatePasteProgress(100);
    onInput();
    pasteState.completePasteOperation();

  } catch (error) {
    pasteState.errorPasteOperation(`Text processing failed: ${error}`);
  }
};

const insertImageFileRobust = (
  file: File,
  currentRange: Range,
  onImageClick: (id: string) => void,
  index: number,
  totalImages: number
): Promise<void> => {
  return new Promise((resolve, reject) => {
    const uniqueId = `img-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 9)}`;
    
    try {
      // Create blob URL for instant display
      const blobUrl = URL.createObjectURL(file);
      
      // Create image element
      const img = document.createElement('img');
      img.src = blobUrl;
      img.alt = `Imagen ${index + 1}`;
      img.id = uniqueId;
      img.className = 'align-center';
      img.style.maxWidth = '400px';
      img.style.height = 'auto';
      img.style.display = 'block';
      img.style.cursor = 'pointer';
      img.onclick = () => onImageClick(uniqueId);
      
      // Insert immediately
      currentRange.insertNode(img);
      
      // Convert to base64 in background
      const reader = new FileReader();
      reader.onload = (event) => {
        img.src = event.target?.result as string;
        URL.revokeObjectURL(blobUrl);
        resolve();
      };
      reader.onerror = () => {
        URL.revokeObjectURL(blobUrl);
        reject(new Error(`Failed to convert image ${index + 1} to base64`));
      };
      reader.readAsDataURL(file);
      
    } catch (error) {
      reject(error);
    }
  });
};

const processImageElementRobust = (
  img: HTMLImageElement,
  index: number,
  onImageClick: (id: string) => void,
  totalImages: number
): Promise<void> => {
  return new Promise((resolve) => {
    const uniqueId = `img-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 9)}`;
    
    // Set basic properties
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
    
    // Handle different image sources
    if (img.src.startsWith('data:') || img.src.startsWith('blob:')) {
      resolve();
      return;
    }
    
    // For external URLs, try to convert with proper error handling
    if (img.src.startsWith('http')) {
      const originalSrc = img.src;
      
      // Set a timeout for fetch operations
      const fetchTimeout = setTimeout(() => {
        resolve(); // Continue with original URL if fetch takes too long
      }, 10000); // 10 seconds timeout
      
      fetch(originalSrc)
        .then(response => {
          clearTimeout(fetchTimeout);
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          return response.blob();
        })
        .then(blob => {
          const reader = new FileReader();
          reader.onload = (event) => {
            img.src = event.target?.result as string;
            resolve();
          };
          reader.onerror = () => resolve(); // Keep original URL on error
          reader.readAsDataURL(blob);
        })
        .catch(() => {
          resolve(); // Keep original URL on error
        });
    } else {
      resolve();
    }
  });
};

const insertProcessedContentRobust = (
  tempDiv: HTMLDivElement,
  currentRange: Range,
  editorRef: React.RefObject<HTMLDivElement>,
  onImageClick: (id: string) => void
): Promise<void> => {
  return new Promise((resolve, reject) => {
    try {
      currentRange.deleteContents();
      
      // Create document fragment for efficient insertion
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
      
      resolve();
    } catch (error) {
      reject(error);
    }
  });
};

const insertTextImmediate = (textData: string, currentRange: Range): void => {
  const textNode = document.createTextNode(textData);
  currentRange.deleteContents();
  currentRange.insertNode(textNode);
};
