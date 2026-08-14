import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy } from "lucide-react";

export default function MarkdownRenderer({ content }) {
  const [copied, setCopied] = useState(false);

  function handleCopyCode(code) {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre({ children, ...props }) {
            let codeText = "";
            if (children?.props?.children) {
              codeText = Array.isArray(children.props.children)
                ? children.props.children.join("")
                : String(children.props.children);
            }
            return (
              <div className="relative group">
                <button type="button" onClick={() => handleCopyCode(codeText)}
                  className="absolute right-2 top-2 z-10 rounded-lg border border-jarvis-border bg-jarvis-panel/80 p-1.5 text-jarvis-text-dim opacity-0 transition group-hover:opacity-100 hover:text-jarvis-cyan"
                  title="Copy code">
                  {copied ? <Check size={12} className="text-jarvis-green" /> : <Copy size={12} />}
                </button>
                <pre {...props}>{children}</pre>
              </div>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
