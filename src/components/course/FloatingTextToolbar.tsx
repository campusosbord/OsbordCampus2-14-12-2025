
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { 
  Bold, 
  Italic, 
  Underline, 
  AlignLeft, 
  AlignCenter, 
  AlignRight,
  Link,
  Type,
  Code
} from 'lucide-react';

interface FloatingTextToolbarProps {
  position: { x: number; y: number; width: number; height: number };
  onBold: () => void;
  onItalic: () => void;
  onUnderline: () => void;
  onAlignLeft: () => void;
  onAlignCenter: () => void;
  onAlignRight: () => void;
  onHeading: (level: string) => void;
  onFontSize: (size: string) => void;
  onLinkClick: () => void;
  onCodeBlock?: (lang: string) => void;
  onRemoveCodeBlock?: () => void;
  onClose: () => void;
}

export const FloatingTextToolbar = ({
  position,
  onBold,
  onItalic,
  onUnderline,
  onAlignLeft,
  onAlignCenter,
  onAlignRight,
  onHeading,
  onFontSize,
  onLinkClick,
  onCodeBlock,
  onRemoveCodeBlock,
  onClose
}: FloatingTextToolbarProps) => {
  const [toolbarPosition, setToolbarPosition] = useState({ top: 0, left: 0 });
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toolbar = document.getElementById('floating-text-toolbar');
    if (!toolbar) return;

    const toolbarRect = toolbar.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    // Calculate optimal position
    let top = position.y - toolbarRect.height - 10; // 10px gap above selection
    let left = position.x - toolbarRect.width / 2;

    // If toolbar would be above viewport, place it below selection
    if (top < 10) {
      top = position.y + position.height + 10;
    }

    // Keep toolbar within viewport horizontally
    if (left < 10) left = 10;
    if (left + toolbarRect.width > viewportWidth - 10) {
      left = viewportWidth - toolbarRect.width - 10;
    }

    setToolbarPosition({ top, left });
    setIsVisible(true);
  }, [position]);

  // Modified handleAction to NOT close the toolbar automatically
  const handleAction = (action: () => void) => {
    action();
    // Removed onClose() call - toolbar stays open after actions
  };

  return createPortal(
    <div
      id="floating-text-toolbar"
      className={`fixed z-50 bg-white border border-gray-200 rounded-lg shadow-lg p-2 transition-all duration-200 ${
        isVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
      }`}
      style={{
        top: toolbarPosition.top,
        left: toolbarPosition.left,
        transform: isVisible ? 'none' : 'scale(0.95)'
      }}
      onMouseDown={(e) => {
        // Prevent toolbar from losing focus when clicking on it
        e.preventDefault();
      }}
    >
      <div className="flex items-center gap-1">
        {/* Text formatting */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleAction(onBold)}
          className="h-8 w-8 p-0"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleAction(onItalic)}
          className="h-8 w-8 p-0"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleAction(onUnderline)}
          className="h-8 w-8 p-0"
        >
          <Underline className="h-4 w-4" />
        </Button>

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* Headings */}
        <select
          onChange={(e) => {
            if (e.target.value) {
              handleAction(() => onHeading(e.target.value));
              e.target.value = '';
            }
          }}
          className="text-xs border rounded px-2 py-1 bg-white"
          defaultValue=""
          onMouseDown={(e) => e.stopPropagation()}
        >
          <option value="">H</option>
          <option value="1">H1</option>
          <option value="2">H2</option>
          <option value="3">H3</option>
        </select>

        {/* Font size */}
        <select
          onChange={(e) => {
            if (e.target.value) {
              handleAction(() => onFontSize(e.target.value));
              e.target.value = '';
            }
          }}
          className="text-xs border rounded px-2 py-1 bg-white"
          defaultValue=""
          onMouseDown={(e) => e.stopPropagation()}
        >
          <option value="">Size</option>
          <option value="1">Pequeño</option>
          <option value="3">Normal</option>
          <option value="4">Grande</option>
          <option value="5">Muy Grande</option>
        </select>

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* Alignment */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleAction(onAlignLeft)}
          className="h-8 w-8 p-0"
        >
          <AlignLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleAction(onAlignCenter)}
          className="h-8 w-8 p-0"
        >
          <AlignCenter className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleAction(onAlignRight)}
          className="h-8 w-8 p-0"
        >
          <AlignRight className="h-4 w-4" />
        </Button>

        <Separator orientation="vertical" className="h-6 mx-1" />

        {/* Link */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => handleAction(onLinkClick)}
          className="h-8 w-8 p-0"
        >
          <Link className="h-4 w-4" />
        </Button>

        {/* Code block with language */}
        {onCodeBlock && (
          <select
            onChange={(e) => {
              if (e.target.value) {
                handleAction(() => onCodeBlock(e.target.value));
                e.target.value = '';
              }
            }}
            className="text-xs border rounded px-2 py-1 bg-white ml-1"
            defaultValue=""
            onMouseDown={(e) => e.stopPropagation()}
            title="Insertar bloque de código"
          >
            <option value="">Code</option>
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
            <option value="jsx">JSX</option>
            <option value="tsx">TSX</option>
            <option value="python">Python</option>
            <option value="java">Java</option>
            <option value="c">C</option>
            <option value="cpp">C++</option>
            <option value="csharp">C#</option>
            <option value="php">PHP</option>
            <option value="ruby">Ruby</option>
            <option value="go">Go</option>
            <option value="rust">Rust</option>
            <option value="bash">Bash</option>
            <option value="json">JSON</option>
            <option value="css">CSS</option>
            <option value="markup">HTML</option>
            <option value="sql">SQL</option>
          </select>
        )}

        {/* Remove code formatting */}
        {onRemoveCodeBlock && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleAction(onRemoveCodeBlock)}
            className="h-8 px-2"
            title="Quitar formato de código"
          >
            <Code className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>,
    document.body
  );
};
