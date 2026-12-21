import { useEffect, useState } from "react";

export default function CodeView({ path, content }: { path: string; content: string }) {
  const [html, setHtml] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setHtml(null);
    import("../lib/highlight")
      .then(({ getHighlighter, langForPath, SHIKI_THEME }) =>
        getHighlighter().then((highlighter) => {
          if (cancelled) return;
          setHtml(
            highlighter.codeToHtml(content, {
              lang: langForPath(path),
              theme: SHIKI_THEME,
            }),
          );
        }),
      )
      .catch(() => {
        /* fall through to the plain <pre> below */
      });
    return () => {
      cancelled = true;
    };
  }, [path, content]);

  if (!html) {
    return (
      <pre className="whitespace-pre-wrap break-words px-3 py-3 font-mono text-[12px] leading-relaxed text-muted sm:px-4 sm:text-[13px]">
        {content}
      </pre>
    );
  }
  return <div className="code-viewer" dangerouslySetInnerHTML={{ __html: html }} />;
}
