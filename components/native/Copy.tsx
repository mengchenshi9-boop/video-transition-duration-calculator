import type { ReactNode } from "react";

// Small renderers for the frozen copy's inline markdown: [text](href) links
// and **bold**. Everything else is left as plain text.

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const BOLD = /\*\*([^*]+)\*\*/g;

function inlineWith(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  LINK.lastIndex = 0;
  while ((match = LINK.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index));
    out.push(
      <a key={`${keyBase}-${match.index}`} href={match[2]}>
        {match[1]}
      </a>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** One paragraph's worth of inline markup (links, bold). */
export function Inline({ text }: { text: string }): ReactNode {
  const out: ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  BOLD.lastIndex = 0;
  while ((match = BOLD.exec(text)) !== null) {
    if (match.index > last) out.push(...inlineWith(text.slice(last, match.index), `a${match.index}`));
    out.push(<strong key={`b${match.index}`}>{inlineWith(match[1], `bi${match.index}`)}</strong>);
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(...inlineWith(text.slice(last), `a${last}`));
  return <>{out}</>;
}

/** A body string split on blank lines into paragraphs. */
export function Paragraphs({ text, className }: { text: string; className?: string }): ReactNode {
  const parts = text.split(/\n\n+/).filter((p) => p.trim().length > 0);
  return (
    <>
      {parts.map((p, i) => (
        <p key={i} className={className}>
          <Inline text={p.replace(/\n/g, " ")} />
        </p>
      ))}
    </>
  );
}
