import SyntaxHighlighter from "react-syntax-highlighter";
import { atomOneDark } from "react-syntax-highlighter/dist/esm/styles/hljs";
import type { SyntaxHighlighterProps } from "react-syntax-highlighter";

interface JsonViewer {
  data: any;
  style?: SyntaxHighlighterProps["customStyle"];
}

export default function JsonViewer({ data, style }: JsonViewer) {
  return (
    <SyntaxHighlighter
      language="json"
      style={atomOneDark}
      customStyle={{
        borderRadius: "var(--radius-sm)",
        ...style,
      }}
      wrapLongLines
    >
      {JSON.stringify(data, null, 2)}
    </SyntaxHighlighter>
  );
}
