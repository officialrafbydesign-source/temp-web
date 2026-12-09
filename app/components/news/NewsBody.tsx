// React escapes the article text. Raw HTML and executable Markdown are never rendered.
export default function NewsBody({ body }: { body: string }) {
  return <div className="space-y-6 text-base leading-8 text-zinc-200 sm:text-lg">{body.replace(/\r\n/g, "\n").split(/\n\s*\n/).filter(Boolean).map((block, index) => {
    if (/^##\s+/.test(block)) return <h2 key={index} className="pt-3 text-2xl font-bold leading-snug text-white">{block.replace(/^##\s+/, "")}</h2>;
    if (block.split("\n").every(line => /^-\s+/.test(line))) return <ul key={index} className="list-disc space-y-2 pl-6">{block.split("\n").map((line, i) => <li key={i}>{line.replace(/^-\s+/, "")}</li>)}</ul>;
    return <p key={index} className="whitespace-pre-line break-words">{block}</p>;
  })}</div>;
}
