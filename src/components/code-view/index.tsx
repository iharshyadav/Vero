"use client";

import { useMemo } from "react";
import Prism from "prismjs";
import "prismjs/components/prism-markup";
import "prismjs/components/prism-css";
import "prismjs/components/prism-javascript";
import "prismjs/components/prism-jsx";
import "prismjs/components/prism-typescript";
import "prismjs/components/prism-tsx";
import "prismjs/components/prism-json";
import "prismjs/components/prism-markdown";

import "./code-theme.css";

const LANGUAGES: Record<string, string> = {
  ts: "typescript",
  tsx: "tsx",
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  jsx: "jsx",
  css: "css",
  json: "json",
  html: "markup",
  svg: "markup",
  md: "markdown",
};

export function languageFor(filename: string) {
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  return LANGUAGES[extension] ?? "plain";
}

interface Props {
  code: string;
  lang: string;
}

export const CodeView = ({ code, lang }: Props) => {
  // Prism.highlight escapes the source, so the HTML is safe to inject.
  const html = useMemo(() => {
    const grammar = Prism.languages[lang];
    return grammar ? Prism.highlight(code, grammar, lang) : null;
  }, [code, lang]);

  const lineCount = code.split("\n").length;

  return (
    <div className="flex min-w-max font-mono text-[12.5px] leading-[1.6]">
      <div
        aria-hidden
        className="sticky left-0 select-none border-r bg-sheet px-3 py-3 text-right text-muted-foreground/60 tabular-nums"
      >
        {Array.from({ length: lineCount }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
      <pre className="m-0 flex-1 bg-transparent px-4 py-3">
        {html ? (
          <code
            className={`language-${lang}`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        ) : (
          <code>{code}</code>
        )}
      </pre>
    </div>
  );
};
