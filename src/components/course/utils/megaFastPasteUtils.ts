export const handleMegaFastPaste = (
  e: React.ClipboardEvent,
  currentRange: Range | null,
  editorRef: React.RefObject<HTMLDivElement>,
  onImageClick: (id: string) => void,
  onInput: () => void
): void => {
  const items = e.clipboardData?.items;
  if (!items) return;

  e.preventDefault();

  // Check for direct image files first - INSTANT insertion
  for (let i = 0; i < items.length; i++) {
    if (items[i].type.indexOf('image') !== -1) {
      const file = items[i].getAsFile();
      if (file) {
        insertImageMegaFast(file, currentRange, onImageClick);
        // Call onInput ONCE at the very end
        requestAnimationFrame(() => onInput());
      }
      return;
    }
  }

  // Handle HTML/text paste with INSTANT insertion
  const htmlData = e.clipboardData?.getData('text/html');
  const textData = e.clipboardData?.getData('text/plain');
  
  if (htmlData) {
    insertHtmlMegaFast(htmlData, currentRange, onImageClick);
  } else if (textData) {
    insertTextMegaFast(textData, currentRange);
  }
  
  // Call onInput ONCE at the very end
  requestAnimationFrame(() => onInput());
};

const insertImageMegaFast = (
  file: File,
  currentRange: Range | null,
  onImageClick: (id: string) => void
): void => {
  if (!currentRange) return;

  const uniqueId = `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  // Create blob URL for INSTANT display
  const blobUrl = URL.createObjectURL(file);
  
  // Create and insert image IMMEDIATELY with minimal processing
  const img = document.createElement('img');
  img.src = blobUrl;
  img.alt = 'Imagen';
  img.id = uniqueId;
  img.className = 'align-center';
  img.style.cssText = 'max-width:400px;height:auto;display:block;cursor:pointer;margin:16px 0;';
  img.onclick = () => onImageClick(uniqueId);
  
  // Insert IMMEDIATELY - no delays
  currentRange.insertNode(img);
  
  // Background conversion - no blocking
  setTimeout(() => {
    const reader = new FileReader();
    reader.onload = (event) => {
      img.src = event.target?.result as string;
      URL.revokeObjectURL(blobUrl);
    };
    reader.readAsDataURL(file);
  }, 0);
};

const insertHtmlMegaFast = (
  htmlData: string,
  currentRange: Range | null,
  onImageClick: (id: string) => void
): void => {
  if (!currentRange) return;

  // MEGA FAST processing - minimal operations
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = htmlData;
  
  // Process ONLY essential image attributes
  const images = tempDiv.querySelectorAll('img');
  let imageIndex = 0;
  for (const img of images) {
    const uniqueId = `img-${Date.now()}-${imageIndex++}`;
    img.id = uniqueId;
    img.style.cssText = 'max-width:400px;height:auto;display:block;cursor:pointer;margin:16px 0;';
    img.className = 'align-center';
    img.onclick = () => onImageClick(uniqueId);
  }
  
  // INSTANT insertion
  currentRange.deleteContents();
  const fragment = document.createDocumentFragment();
  while (tempDiv.firstChild) {
    fragment.appendChild(tempDiv.firstChild);
  }
  currentRange.insertNode(fragment);
  
  // Background processing for links - completely async
  setTimeout(() => {
    const links = fragment.querySelectorAll?.('a') || [];
    for (const link of links) {
      const linkElement = link as HTMLAnchorElement;
      linkElement.target = '_blank';
      linkElement.rel = 'noopener noreferrer';
    }
  }, 0);
};

const insertTextMegaFast = (
  textData: string,
  currentRange: Range | null
): void => {
  if (!currentRange) return;

  // INSTANT text insertion - no processing
  const textNode = document.createTextNode(textData);
  currentRange.insertNode(textNode);
};