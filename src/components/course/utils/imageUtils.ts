
export const generateUniqueImageId = (): string => {
  return `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export const processImages = (container: HTMLElement, onImageClick: (id: string) => void): void => {
  const allImages = container.querySelectorAll('img');
  
  allImages.forEach((img: Element) => {
    const imageElement = img as HTMLImageElement;
    
    // Ensure every image has a unique ID
    if (!imageElement.id || imageElement.id === '') {
      const uniqueId = generateUniqueImageId();
      imageElement.id = uniqueId;
    }
    
    // Apply our standard styles programmatically only if not already set
    if (!imageElement.style.maxWidth) {
      imageElement.style.maxWidth = '400px';
    }
    if (!imageElement.style.height) {
      imageElement.style.height = 'auto';
    }
    if (!imageElement.style.display) {
      imageElement.style.display = 'block';
    }
    if (!imageElement.style.cursor) {
      imageElement.style.cursor = 'pointer';
    }
    
    // Ensure proper alignment class
    if (!imageElement.classList.contains('align-left') && 
        !imageElement.classList.contains('align-center') && 
        !imageElement.classList.contains('align-right')) {
      imageElement.classList.add('align-center');
    }
    
    // Ensure click handler is attached
    imageElement.onclick = () => onImageClick(imageElement.id);
  });
};

export const insertImageFromPaste = (
  file: File, 
  currentRange: Range | null, 
  onImageClick: (id: string) => void,
  onInput: () => void,
  pasteState?: {
    completePasteOperation: () => void;
  }
): void => {
  const uniqueId = generateUniqueImageId();
  
  if (currentRange) {
    try {
      // Create blob URL for instant display
      const blobUrl = URL.createObjectURL(file);
      
      // Create image element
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
        URL.revokeObjectURL(blobUrl);
      };
      reader.readAsDataURL(file);
      
      pasteState?.completePasteOperation();
      
    } catch (error) {
      console.error('Error inserting pasted image:', error);
      pasteState?.completePasteOperation();
    }
  } else {
    pasteState?.completePasteOperation();
  }
};

export const handleImageSelection = (
  imageId: string, 
  selectedImageId: string | null,
  setSelectedImageId: (id: string | null) => void
): void => {
  // Remove selection from previously selected image
  if (selectedImageId) {
    const prevImg = document.getElementById(selectedImageId);
    if (prevImg) {
      prevImg.classList.remove('editor-image-selected');
    }
  }
  
  // Add selection to new image
  const img = document.getElementById(imageId);
  if (img) {
    img.classList.add('editor-image-selected');
    setSelectedImageId(imageId);
    
    // Scroll the image into view if it's not visible
    img.scrollIntoView({ 
      behavior: 'smooth', 
      block: 'center',
      inline: 'nearest'
    });
  }
};

export const resizeImage = (imageId: string, size: 'small' | 'medium' | 'large'): void => {
  console.log('=== RESIZE IMAGE DEBUG ===');
  console.log('Attempting to resize image:', imageId, 'to size:', size);
  
  const img = document.getElementById(imageId) as HTMLImageElement;
  if (!img) {
    console.error('Image not found with ID:', imageId);
    // Log all images in the document to debug
    const allImages = document.querySelectorAll('img');
    console.log('All images found in document:', Array.from(allImages).map(i => ({ id: i.id, src: i.src.substring(0, 50) })));
    return;
  }
  
  console.log('Image found successfully');
  console.log('Current image styles before resize:', {
    width: img.style.width,
    height: img.style.height,
    maxWidth: img.style.maxWidth,
    display: img.style.display
  });
  
  // Clear conflicting attributes but preserve essential ones
  img.removeAttribute('width');
  img.removeAttribute('height');
  
  // Set base properties that will persist in HTML
  img.style.height = 'auto';
  img.style.display = 'block';
  img.style.cursor = 'pointer';
  
  // Apply the new size with specific pixel values that will persist
  const sizeMap = {
    small: '200px',
    medium: '400px',
    large: '600px'
  };
  
  const newSize = sizeMap[size];
  img.style.maxWidth = newSize;
  
  console.log('New size applied:', newSize);
  console.log('Image styles after resize:', {
    width: img.style.width,
    height: img.style.height,
    maxWidth: img.style.maxWidth,
    display: img.style.display
  });
  
  // Force a reflow to ensure the change is applied
  img.offsetHeight;
  
  // Verify the change was applied
  const computedStyle = window.getComputedStyle(img);
  console.log('Computed max-width after resize:', computedStyle.maxWidth);
  console.log('=== END RESIZE DEBUG ===');
};

export const alignImage = (imageId: string, align: 'left' | 'center' | 'right'): void => {
  console.log('Attempting to align image:', imageId, 'to:', align);
  
  const img = document.getElementById(imageId) as HTMLImageElement;
  if (!img) {
    console.error('Image not found:', imageId);
    return;
  }
  
  console.log('Image found, applying alignment:', align);
  
  // Remove existing alignment classes
  img.classList.remove('align-left', 'align-center', 'align-right');
  
  // Add new alignment class
  img.classList.add(`align-${align}`);
  
  // Clear any inline margin styles that might conflict
  img.style.marginLeft = '';
  img.style.marginRight = '';
  img.style.float = '';
  
  console.log('Image aligned to:', align, 'classes:', img.className);
};
