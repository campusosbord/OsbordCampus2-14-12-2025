
export class SelectionManager {
  private currentRange: Range | null = null;

  saveSelection = (): void => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      this.currentRange = selection.getRangeAt(0);
    }
  };

  restoreSelection = (): void => {
    if (this.currentRange) {
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(this.currentRange);
    }
  };

  getCurrentRange = (): Range | null => {
    return this.currentRange;
  };

  execCommand = (command: string, value?: string): void => {
    this.restoreSelection();
    document.execCommand(command, false, value);
  };
}
