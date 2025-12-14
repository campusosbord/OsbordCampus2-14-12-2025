
import { useState, useEffect, useCallback } from 'react';

interface SelectionPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface UseTextSelectionReturn {
  hasSelection: boolean;
  selectedText: string;
  selectionPosition: SelectionPosition | null;
  clearSelection: () => void;
}

export const useTextSelection = (): UseTextSelectionReturn => {
  const [hasSelection, setHasSelection] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [selectionPosition, setSelectionPosition] = useState<SelectionPosition | null>(null);

  const getSelectionPosition = useCallback((selection: Selection): SelectionPosition | null => {
    if (selection.rangeCount === 0) return null;
    
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    
    return {
      x: rect.left + rect.width / 2,
      y: rect.top,
      width: rect.width,
      height: rect.height
    };
  }, []);

  const handleSelectionChange = useCallback(() => {
    const selection = window.getSelection();
    
    if (!selection || selection.isCollapsed || selection.toString().trim() === '') {
      setHasSelection(false);
      setSelectedText('');
      setSelectionPosition(null);
      return;
    }

    // Check if selection is within the editor
    const range = selection.getRangeAt(0);
    const container = range.commonAncestorContainer;
    const editorElement = (container.nodeType === Node.TEXT_NODE ? container.parentElement : container as Element)?.closest('.visual-editor');
    
    if (!editorElement) {
      setHasSelection(false);
      setSelectedText('');
      setSelectionPosition(null);
      return;
    }

    const text = selection.toString();
    const position = getSelectionPosition(selection);
    
    setHasSelection(true);
    setSelectedText(text);
    setSelectionPosition(position);
  }, [getSelectionPosition]);

  const clearSelection = useCallback(() => {
    const selection = window.getSelection();
    selection?.removeAllRanges();
    setHasSelection(false);
    setSelectedText('');
    setSelectionPosition(null);
  }, []);

  useEffect(() => {
    document.addEventListener('selectionchange', handleSelectionChange);
    
    return () => {
      document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, [handleSelectionChange]);

  return {
    hasSelection,
    selectedText,
    selectionPosition,
    clearSelection
  };
};
