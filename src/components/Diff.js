import { diffWords } from "@/lib/diff";

/** Words taken out are struck through and words put in are underlined, so colour isn't the only clue. */
export default function Diff({ before, after }) {
  return (
    <p className="whitespace-pre-wrap break-words">
      {diffWords(before, after).map((part, i) => {
        if (part.kind === "cut") return <del key={i} className="bg-danger/10 text-danger">{part.text}</del>;
        if (part.kind === "add") return <ins key={i} className="bg-good/15 text-good underline">{part.text}</ins>;
        return <span key={i}>{part.text}</span>;
      })}
    </p>
  );
}
