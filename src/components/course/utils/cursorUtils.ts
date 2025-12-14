
export interface CursorPosition {
  node: Node;
  offset: number;
}

export interface SelectionRange {
  start: CursorPosition;
  end: CursorPosition;
}

export class CursorManager {
  static saveCursor(container: Element): SelectionRange | null {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return null;

    const range = selection.getRangeAt(0);
    
    // Only save if selection is within the container
    if (!container.contains(range.commonAncestorContainer)) return null;

    return {
      start: {
        node: range.startContainer,
        offset: range.startOffset
      },
      end: {
        node: range.endContainer,
        offset: range.endOffset
      }
    };
  }

  static restoreCursor(container: Element, savedRange: SelectionRange): boolean {
    try {
      const selection = window.getSelection();
      if (!selection) return false;

      // Check if saved nodes still exist in the DOM and are connected
      if (!savedRange.start.node.isConnected || 
          !savedRange.end.node.isConnected ||
          !container.contains(savedRange.start.node) || 
          !container.contains(savedRange.end.node)) {
        // Try to restore using text offset as fallback
        const textOffset = CursorManager.getTextOffset(container);
        if (textOffset > 0) {
          CursorManager.setTextOffset(container, textOffset);
          return true;
        }
        return false;
      }

      const range = document.createRange();
      
      // Ensure offsets are within bounds
      const startOffset = Math.min(
        savedRange.start.offset, 
        savedRange.start.node.textContent?.length || 0
      );
      const endOffset = Math.min(
        savedRange.end.offset, 
        savedRange.end.node.textContent?.length || 0
      );

      range.setStart(savedRange.start.node, startOffset);
      range.setEnd(savedRange.end.node, endOffset);

      selection.removeAllRanges();
      selection.addRange(range);
      return true;
    } catch (error) {
      // Enhanced error handling with fallback
      console.debug('Cursor restoration failed, attempting fallback:', error);
      
      try {
        // Fallback: place cursor at end of content
        const selection = window.getSelection();
        if (selection && container.lastChild) {
          const range = document.createRange();
          range.selectNodeContents(container);
          range.collapse(false); // Collapse to end
          selection.removeAllRanges();
          selection.addRange(range);
          return true;
        }
      } catch (fallbackError) {
        console.debug('Cursor fallback also failed:', fallbackError);
      }
      
      return false;
    }
  }

  static getTextOffset(container: Element): number {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return 0;

    const range = selection.getRangeAt(0);
    if (!container.contains(range.startContainer)) return 0;

    try {
      // Create a range from start of container to cursor position
      const tempRange = document.createRange();
      tempRange.setStart(container.firstChild || container, 0);
      tempRange.setEnd(range.startContainer, range.startOffset);
      
      return tempRange.toString().length;
    } catch (error) {
      console.debug('Failed to get text offset:', error);
      return 0;
    }
  }

  static setTextOffset(container: Element, offset: number): boolean {
    try {
      const walker = document.createTreeWalker(
        container,
        NodeFilter.SHOW_TEXT,
        null
      );

      let currentOffset = 0;
      let node: Node | null;

      while (node = walker.nextNode()) {
        const nodeLength = node.textContent?.length || 0;
        
        if (currentOffset + nodeLength >= offset) {
          const selection = window.getSelection();
          if (selection) {
            const range = document.createRange();
            const targetOffset = Math.min(offset - currentOffset, nodeLength);
            range.setStart(node, targetOffset);
            range.setEnd(node, targetOffset);
            selection.removeAllRanges();
            selection.addRange(range);
            return true;
          }
          return false;
        }
        
        currentOffset += nodeLength;
      }
      
      return false;
    } catch (error) {
      console.debug('Failed to set text offset:', error);
      return false;
    }
  }

  // New method: Get cursor position as percentage of content
  static getCursorPercentage(container: Element): number {
    const totalLength = container.textContent?.length || 0;
    if (totalLength === 0) return 0;
    
    const offset = CursorManager.getTextOffset(container);
    return offset / totalLength;
  }

  // New method: Set cursor position by percentage
  static setCursorByPercentage(container: Element, percentage: number): boolean {
    const totalLength = container.textContent?.length || 0;
    const targetOffset = Math.floor(totalLength * Math.max(0, Math.min(1, percentage)));
    return CursorManager.setTextOffset(container, targetOffset);
  }
}
