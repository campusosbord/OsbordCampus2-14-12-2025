
import { RichTextEditorRobust } from "./RichTextEditorRobust";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  rows?: number;
}

export const RichTextEditor = (props: RichTextEditorProps) => {
  return <RichTextEditorRobust {...props} />;
};
