"use client";

import React, { useState } from "react";
import { Copy, Check } from "lucide-react";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export default function MarkdownRenderer({ content, className = "" }: MarkdownRendererProps) {
  if (!content) return null;

  const lines = content.split("\n");
  const blocks: React.ReactNode[] = [];

  let inCodeBlock = false;
  let codeBlockLang = "";
  let codeBlockLines: string[] = [];

  let listItems: string[] = [];
  let isNumberedList = false;

  let inTable = false;
  let tableRows: string[][] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      const items = [...listItems];
      const numbered = isNumberedList;
      blocks.push(
        numbered ? (
          <ol
            key={`list-${blocks.length}`}
            className="my-3 space-y-2 list-decimal list-inside pl-1 text-[#201515] text-[15px] leading-[24px]"
          >
            {items.map((item, idx) => (
              <li key={idx} className="marker:font-bold marker:text-[#ff4f00]">
                {parseInline(item)}
              </li>
            ))}
          </ol>
        ) : (
          <ul
            key={`list-${blocks.length}`}
            className="my-3 space-y-2 text-[#201515] text-[15px] leading-[24px]"
          >
            {items.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ff4f00] mt-2.5 shrink-0" />
                <span className="flex-1">{parseInline(item)}</span>
              </li>
            ))}
          </ul>
        )
      );
      listItems = [];
    }
  };

  const flushTable = () => {
    if (tableRows.length > 0) {
      const rows = [...tableRows];
      const header = rows[0];
      const body = rows.slice(1).filter((r) => !r.every((c) => c.match(/^:?-+:?$/)));

      blocks.push(
        <div
          key={`table-${blocks.length}`}
          className="my-4 overflow-x-auto rounded-[12px] border border-[#c5c0b1]"
        >
          <table className="w-full text-left text-[14px] border-collapse">
            {header && (
              <thead className="bg-[#f8f4f0] border-b border-[#c5c0b1] text-[#201515] font-semibold">
                <tr>
                  {header.map((col, i) => (
                    <th key={i} className="p-3">
                      {parseInline(col.trim())}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-[#c5c0b1] bg-[#fffefb]">
              {body.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#f8f4f0]">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="p-3 text-[#605d52]">
                      {parseInline(cell.trim())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      tableRows = [];
      inTable = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) {
      flushList();
      flushTable();
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeBlockLang = trimmed.replace("```", "").trim() || "text";
        codeBlockLines = [];
      } else {
        inCodeBlock = false;
        const code = codeBlockLines.join("\n");
        blocks.push(
          <CodeBlockItem key={`code-${blocks.length}`} code={code} lang={codeBlockLang} />
        );
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockLines.push(line);
      continue;
    }

    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      flushList();
      inTable = true;
      const cells = trimmed
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim());
      tableRows.push(cells);
      continue;
    } else if (inTable) {
      flushTable();
    }

    if (trimmed === "") {
      flushList();
      continue;
    }

    if (trimmed.startsWith("# ")) {
      flushList();
      blocks.push(
        <h1
          key={`h1-${blocks.length}`}
          className="font-display font-medium text-[#201515] text-[24px] mt-5 mb-2.5 pb-1.5 border-b border-[#c5c0b1]"
        >
          {parseInline(trimmed.replace(/^#\s+/, ""))}
        </h1>
      );
      continue;
    }
    if (trimmed.startsWith("## ")) {
      flushList();
      blocks.push(
        <h2
          key={`h2-${blocks.length}`}
          className="font-semibold text-[#201515] text-[19px] mt-4 mb-2"
        >
          {parseInline(trimmed.replace(/^##\s+/, ""))}
        </h2>
      );
      continue;
    }
    if (trimmed.startsWith("### ")) {
      flushList();
      blocks.push(
        <h3
          key={`h3-${blocks.length}`}
          className="font-semibold text-[#201515] text-[16px] mt-3 mb-1.5"
        >
          {parseInline(trimmed.replace(/^###\s+/, ""))}
        </h3>
      );
      continue;
    }
    if (trimmed.startsWith("#### ")) {
      flushList();
      blocks.push(
        <h4
          key={`h4-${blocks.length}`}
          className="font-semibold text-[#201515] text-[14px] mt-3 mb-1"
        >
          {parseInline(trimmed.replace(/^####\s+/, ""))}
        </h4>
      );
      continue;
    }

    if (trimmed.startsWith("> ")) {
      flushList();
      blocks.push(
        <blockquote
          key={`quote-${blocks.length}`}
          className="my-3 pl-4 py-2 border-l-4 border-[#ff4f00] bg-[#fffefb] rounded-r-[12px] text-[14px] text-[#605d52] italic"
        >
          {parseInline(trimmed.replace(/^>\s+/, ""))}
        </blockquote>
      );
      continue;
    }

    const bulletMatch = trimmed.match(/^[*•-]\s+(.+)/);
    if (bulletMatch) {
      isNumberedList = false;
      listItems.push(bulletMatch[1]);
      continue;
    }

    const numberMatch = trimmed.match(/^\d+\.\s+(.+)/);
    if (numberMatch) {
      isNumberedList = true;
      listItems.push(numberMatch[1]);
      continue;
    }

    if (trimmed === "---" || trimmed === "***" || trimmed === "___") {
      flushList();
      blocks.push(<hr key={`hr-${blocks.length}`} className="my-5 border-[#c5c0b1]" />);
      continue;
    }

    flushList();
    blocks.push(
      <p key={`p-${blocks.length}`} className="text-[15px] text-[#201515] leading-[24px] my-2">
        {parseInline(line)}
      </p>
    );
  }

  flushList();
  flushTable();

  return <div className={`space-y-1.5 ${className}`}>{blocks}</div>;
}

function parseInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  let remaining = text;
  let keyIdx = 0;

  while (remaining.length > 0) {
    const codeMatch = remaining.match(/^(.*?)`([^`]+)`([\s\S]*)$/);
    const boldMatch = remaining.match(/^(.*?)\*\*([^*]+)\*\*([\s\S]*)$/);
    const italicMatch = remaining.match(/^(.*?)\*([^*]+)\*([\s\S]*)$/);
    const linkMatch = remaining.match(/^(.*?)\[([^\]]+)\]\(([^)]+)\)([\s\S]*)$/);

    const candidates = [
      codeMatch ? { type: "code", index: codeMatch[1].length, match: codeMatch } : null,
      boldMatch ? { type: "bold", index: boldMatch[1].length, match: boldMatch } : null,
      italicMatch ? { type: "italic", index: italicMatch[1].length, match: italicMatch } : null,
      linkMatch ? { type: "link", index: linkMatch[1].length, match: linkMatch } : null,
    ].filter(Boolean) as { type: string; index: number; match: RegExpMatchArray }[];

    if (candidates.length === 0) {
      parts.push(remaining);
      break;
    }

    candidates.sort((a, b) => a.index - b.index);
    const earliest = candidates[0];

    const prefix = earliest.match[1];
    if (prefix) {
      parts.push(prefix);
    }

    if (earliest.type === "code") {
      parts.push(
        <code
          key={`code-${keyIdx++}`}
          className="px-1.5 py-0.5 rounded-[6px] bg-[#fffefb] border border-[#c5c0b1] text-[#201515] font-mono text-[12px]"
        >
          {earliest.match[2]}
        </code>
      );
      remaining = earliest.match[3];
    } else if (earliest.type === "bold") {
      parts.push(
        <strong key={`bold-${keyIdx++}`} className="font-semibold text-[#201515]">
          {earliest.match[2]}
        </strong>
      );
      remaining = earliest.match[3];
    } else if (earliest.type === "italic") {
      parts.push(
        <em key={`italic-${keyIdx++}`} className="italic text-[#201515]">
          {earliest.match[2]}
        </em>
      );
      remaining = earliest.match[3];
    } else if (earliest.type === "link") {
      parts.push(
        <a
          key={`link-${keyIdx++}`}
          href={earliest.match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#ff4f00] hover:underline font-medium"
        >
          {earliest.match[2]}
        </a>
      );
      remaining = earliest.match[4];
    }
  }

  return parts;
}

function CodeBlockItem({ code, lang }: { code: string; lang: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-3 rounded-[12px] bg-[#201515] overflow-hidden text-[12px] font-mono">
      <div className="flex items-center justify-between px-4 py-2 bg-[#2f2a26] text-[#c5c0b1]">
        <span className="uppercase text-[11px] tracking-[0.5px] font-semibold text-[#ff4f00]">
          {lang}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-[11px] hover:text-[#fffefb] transition-colors cursor-pointer"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-[#ff4f00]" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre
        data-lenis-prevent
        className="p-4 overflow-auto custom-scrollbar overscroll-contain text-[#fffefb] leading-[20px] max-h-72"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
