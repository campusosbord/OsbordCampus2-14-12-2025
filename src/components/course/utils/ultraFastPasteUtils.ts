export const handleUltraFastPaste = (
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

  e.preventDefault();
  pasteState?.startPasteOperation();

  // Check for direct image files first - instant insertion
  for (let i = 0; i < items.length; i++) {
    if (items[i].type.indexOf('image') !== -1) {
      const file = items[i].getAsFile();
      if (file) {
        insertImageUltraFast(file, currentRange, onImageClick, onInput);
      }
      pasteState?.completePasteOperation();
      return;
    }
  }

  // Handle HTML/text paste with instant insertion
  const htmlData = e.clipboardData?.getData('text/html');
  const textData = e.clipboardData?.getData('text/plain');
  
  if (htmlData) {
    insertHtmlUltraFast(htmlData, currentRange, editorRef, onImageClick, onInput);
  } else if (textData) {
    insertTextUltraFast(textData, currentRange, editorRef, onImageClick, onInput);
  }
  
  // Complete immediately - no waiting
  pasteState?.completePasteOperation();
};

const insertImageUltraFast = (
  file: File,
  currentRange: Range | null,
  onImageClick: (id: string) => void,
  onInput: () => void
): void => {
  if (!currentRange) return;

  const uniqueId = `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  // Create blob URL for instant display
  const blobUrl = URL.createObjectURL(file);
  
  // Create and insert image immediately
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
  onInput();
  
  // Convert to base64 in background using requestIdleCallback
  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => {
      convertImageToBase64(file, img, blobUrl, onInput);
    });
  } else {
    // Fallback for browsers without requestIdleCallback
    setTimeout(() => {
      convertImageToBase64(file, img, blobUrl, onInput);
    }, 0);
  }
};

const insertHtmlUltraFast = (
  htmlData: string,
  currentRange: Range | null,
  editorRef: React.RefObject<HTMLDivElement>,
  onImageClick: (id: string) => void,
  onInput: () => void
): void => {
  if (!currentRange) return;

  // Create temporary container for ultra-fast processing
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = htmlData;
  
  // Process images for instant display - no async operations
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
    
    // For external URLs, process in background without blocking
    if (img.src.startsWith('http')) {
      const originalSrc = img.src;
      // Process in background using requestIdleCallback
      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
          processExternalImage(img, originalSrc, onInput);
        });
      }
    }
  });
  
  // Insert content immediately - no delays
  currentRange.deleteContents();
  
  const fragment = document.createDocumentFragment();
  while (tempDiv.firstChild) {
    fragment.appendChild(tempDiv.firstChild);
  }
  
  currentRange.insertNode(fragment);
  
  // Update immediately
  onInput();
  
  // Process links in background
  if (editorRef.current && 'requestIdleCallback' in window) {
    requestIdleCallback(() => {
      processLinksLazy(editorRef.current!);
    });
  }
};

const insertTextUltraFast = (
  textData: string,
  currentRange: Range | null,
  editorRef: React.RefObject<HTMLDivElement>,
  onImageClick: (id: string) => void,
  onInput: () => void
): void => {
  if (!currentRange) return;

  // Insert text immediately
  const textNode = document.createTextNode(textData);
  currentRange.insertNode(textNode);
  
  // Update immediately
  onInput();
  
  // Process content in background
  if (editorRef.current && 'requestIdleCallback' in window) {
    requestIdleCallback(() => {
      processLinksLazy(editorRef.current!);
    });
  }
};

// Background processing functions
const convertImageToBase64 = (
  file: File,
  img: HTMLImageElement,
  blobUrl: string,
  onInput: () => void
): void => {
  const reader = new FileReader();
  reader.onload = (event) => {
    img.src = event.target?.result as string;
    URL.revokeObjectURL(blobUrl);
    onInput();
  };
  reader.readAsDataURL(file);
};

const processExternalImage = (
  img: HTMLImageElement,
  originalSrc: string,
  onInput: () => void
): void => {
  fetch(originalSrc)
    .then(response => response.blob())
    .then(blob => {
      const reader = new FileReader();
      reader.onload = (event) => {
        img.src = event.target?.result as string;
        onInput();
      };
      reader.readAsDataURL(blob);
    })
    .catch(() => {
      // Keep original URL if fetch fails
    });
};

const processLinksLazy = (container: HTMLElement): void => {
  // Lazy link processing - only when needed
  const links = container.querySelectorAll('a');
  links.forEach((link: Element) => {
    const linkElement = link as HTMLAnchorElement;
    if (!linkElement.target) {
      linkElement.target = '_blank';
      linkElement.rel = 'noopener noreferrer';
    }
  });
};
