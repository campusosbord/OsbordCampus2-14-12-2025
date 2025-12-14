
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { VisualContentEditorRobust } from "./VisualContentEditorRobust";
import { createSafeHtml } from "@/lib/htmlSanitizer";
import "./rich-text-styles.css";
import Prism from "prismjs";
import "prismjs/themes/prism-okaidia.css";
import "prismjs/plugins/line-numbers/prism-line-numbers.css";
import "prismjs/plugins/line-numbers/prism-line-numbers.js";
import "prismjs/components/prism-markup-templating";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-tsx";
import "prismjs/components/prism-python";
import "prismjs/components/prism-java";
import "prismjs/components/prism-c";
import "prismjs/components/prism-cpp";
import "prismjs/components/prism-csharp";
import "prismjs/components/prism-php";
import "prismjs/components/prism-ruby";
import "prismjs/components/prism-go";
import "prismjs/components/prism-rust";
import "prismjs/components/prism-bash";
import "prismjs/components/prism-json";
import "prismjs/components/prism-css";
import "prismjs/components/prism-markup";

interface RichTextEditorRobustProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}

export const RichTextEditorRobust = ({
  value,
  onChange,
  placeholder = "Contenido de la lección...",
  rows = 10
}: RichTextEditorRobustProps) => {
  // JSON builder state
  const exampleJson = `{
  "blocks": [
    { "type": "heading", "level": 1, "text": "Ejemplo Completo de Lección de Python" },
    {
      "type": "paragraph",
      "text": "Esta lección combina todos los elementos: listas, código, párrafos e imágenes para mostrar un ejemplo funcional para tu LMS."
    },
    {
      "type": "list",
      "style": "ordered",
      "items": [
        "Aprender a declarar y usar variables",
        "Entender tipos de datos básicos",
        "Escribir funciones simples",
        "Usar condicionales y bucles",
        "Agregar imágenes y contenido visual",
        "Practicar buenas prácticas en Python"
      ]
    },
    {
      "type": "code",
      "language": "python",
      "lines": [
        "# Variables y tipos de datos",
        "nombre = \"Nino\"",
        "edad = 25",
        "altura = 1.75",
        "es_estudiante = True",
        "",
        "# Función simple",
        "def saludar(nombre):",
        "    return f\"Hola, {nombre}!\"",
        "",
        "# Condicional",
        "if es_estudiante:",
        "    print(saludar(nombre) + \" Eres estudiante.\")",
        "else:",
        "    print(saludar(nombre) + \" No eres estudiante.\")",
        "",
        "# Bucle",
        "for i in range(3):",
        "    print(f\"Iteración {i+1}\")"
      ]
    },
    {
      "type": "image",
      "src": "https://images.unsplash.com/photo-1742505709415-76b15647ae64?q=80&w=1974&auto=format&fit=crop&ixlib=rb-4.1.0",
      "alt": "Imagen ilustrativa de programación en Python"
    }
  ]
}`;
  const [jsonText, setJsonText] = useState<string>(exampleJson);
  const [jsonError, setJsonError] = useState<string | null>(null);

  const escapeHtml = (unsafe: string) =>
    (unsafe || '')
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#039;");

  const buildHtmlFromJson = (obj: any): string => {
    if (!obj || !Array.isArray(obj.blocks)) return '';
    const parts: string[] = [];
    for (const block of obj.blocks) {
      if (!block || !block.type) continue;
      switch (block.type) {
        case 'heading': {
          const level = Math.min(Math.max(Number(block.level) || 2, 1), 6);
          parts.push(`<h${level}>${escapeHtml(String(block.text || ''))}</h${level}>`);
          break;
        }
        case 'paragraph': {
          parts.push(`<p>${escapeHtml(String(block.text || ''))}</p>`);
          break;
        }
        case 'code': {
          const lang = String(block.language || 'javascript');
          const code = Array.isArray(block.lines)
            ? block.lines.map((l: any) => String(l ?? '')).join('\n')
            : Array.isArray(block.content_lines)
              ? block.content_lines.map((l: any) => String(l ?? '')).join('\n')
              : String(block.content || '');
          parts.push(`<pre class="line-numbers"><code class="language-${escapeHtml(lang)}">${escapeHtml(code)}</code></pre>`);
          break;
        }
        case 'list': {
          const isOrdered = String(block.style).toLowerCase() === 'ordered';
          const tag = isOrdered ? 'ol' : 'ul';
          const items = Array.isArray(block.items) ? block.items : [];
          const sanitizeItem = (raw: any) => {
            const text = typeof raw === 'object' && raw !== null ? String(raw.text ?? '') : String(raw ?? '');
            if (!isOrdered) return text;
            // Remove manual numbering like "1 ", "1- ", "1. ", "1) " or with multiple digits
            return text.replace(/^\s*\d+[\.)\-:]\s+/, '');
          };
          const lis = items.map((it: any) => `<li>${escapeHtml(sanitizeItem(it))}</li>`).join('');
          // Support optional start value e.g., block.start = 3
          const startAttr = isOrdered && Number.isInteger(block.start) ? ` start="${Number(block.start)}"` : '';
          const classAttr = isOrdered ? ' class="rt-list rt-ol"' : ' class="rt-list rt-ul"';
          const styleAttr = isOrdered ? ' style="list-style-type: decimal; list-style-position: outside; padding-left: 1.5rem;"' : ' style="list-style-type: disc; list-style-position: outside; padding-left: 1.5rem;"';
          parts.push(`<${tag}${startAttr}${classAttr}${styleAttr}>${lis}</${tag}>`);
          break;
        }
        case 'image': {
          const src = String(block.src || '');
          const alt = String(block.alt || '');
          parts.push(`<p><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" /></p>`);
          break;
        }
        case 'quote': {
          parts.push(`<blockquote>${escapeHtml(String(block.text || ''))}</blockquote>`);
          break;
        }
        default: {
          // Unknown types fall back to paragraph
          if (block.text) parts.push(`<p>${escapeHtml(String(block.text))}</p>`);
        }
      }
    }
    return parts.join("\n");
  };

  const handleApplyJson = () => {
    setJsonError(null);
    try {
      const parsed = JSON.parse(jsonText);
      const html = buildHtmlFromJson(parsed);
      if (!html) {
        setJsonError('El JSON no contiene bloques válidos.');
        return;
      }
      onChange(html);
      // Trigger highlight after applying
      requestAnimationFrame(() => Prism.highlightAll());
    } catch (e: any) {
      setJsonError('JSON inválido: ' + (e?.message || 'Error al parsear'));
    }
  };
  // Tabs state to know when Preview/JSON are visible
  const [activeTab, setActiveTab] = useState<string>("visual");

  // Highlight code blocks when preview/json is visible and content changes
  useEffect(() => {
    if (activeTab === 'preview' || activeTab === 'json') {
      Prism.highlightAll();
    }
  }, [value, jsonText, activeTab]);
  return (
    <div className="space-y-3 constrain-width">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="constrain-width">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="visual" className="text-xs md:text-sm">Editor Visual</TabsTrigger>
          <TabsTrigger value="preview" className="text-xs md:text-sm">Vista Previa</TabsTrigger>
          <TabsTrigger value="json" className="text-xs md:text-sm">JSON</TabsTrigger>
        </TabsList>
        
        <TabsContent value="visual" className="mt-2 constrain-width">
          <VisualContentEditorRobust
            value={value}
            onChange={onChange}
            placeholder={placeholder}
          />
        </TabsContent>
        
        <TabsContent value="preview" className="mt-2 constrain-width">
          <div className="prose max-w-none responsive-body constrain-width w-full max-w-full overflow-hidden">
            <div 
              className="rich-text-content break-anywhere w-full max-w-full overflow-hidden"
              style={{ wordBreak: 'break-word', overflowWrap: 'anywhere', maxWidth: '100%' }}
              dangerouslySetInnerHTML={createSafeHtml(value || '<p class="text-gray-500">No hay contenido para mostrar</p>')}
            />
          </div>
        </TabsContent>

        <TabsContent value="json" className="mt-2 constrain-width">
          <div className="space-y-3">
            <div className="text-xs text-gray-600">
              Pega un JSON con el contenido de la lección. Soporta bloques: heading, paragraph, code, list (ordered/unordered), image, quote.
            </div>
            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              rows={rows}
              className="w-full font-mono text-xs p-3 border rounded-md bg-white min-h-[220px]"
            />
            {jsonError && (
              <div className="text-xs text-red-600">{jsonError}</div>
            )}
            <div className="flex gap-2">
              <Button size="sm" onClick={handleApplyJson}>Aplicar JSON</Button>
              <Button size="sm" variant="outline" onClick={() => setJsonText(exampleJson)}>Cargar Ejemplo</Button>
            </div>
            <div className="text-xs text-gray-500">
              Ejemplo mínimo:
              <pre className="line-numbers"><code className="language-json">{exampleJson}</code></pre>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
