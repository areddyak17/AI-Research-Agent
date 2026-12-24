import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// "[Source 1]", "[Source 1, Source 2]", "[Source 1, 2]" -> clickable numbered chips.
const CITATION = /\[((?:Sources?\s*)?\d+(?:\s*,\s*(?:Sources?\s*)?\d+)*)\]/g;

function linkCitations(text) {
  return (text || "").replace(CITATION, (_, inner) =>
    inner
      .match(/\d+/g)
      .map((n) => `[${n}](#cite-${n})`)
      .join("")
  );
}

/**
 * Renders model output as formatted text with citation chips.
 * sources: [{ title, url }] in citation order (Source 1 = sources[0]).
 * active / onActive: lets a side panel highlight the source being hovered.
 */
export default function Markdown({ text, sources = [], active, onActive = () => {} }) {
  const components = {
    a({ href = "", children }) {
      if (href.startsWith("#cite-")) {
        const n = href.slice(6);
        const source = sources[Number(n) - 1];
        return (
          <a
            className={`cite${active === n ? " is-active" : ""}`}
            href={source ? source.url : undefined}
            target="_blank"
            rel="noopener noreferrer"
            title={source ? source.title : `Source ${n}`}
            onMouseEnter={() => onActive(n)}
            onMouseLeave={() => onActive(null)}
          >
            {n}
          </a>
        );
      }
      return (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      );
    },
  };

  return (
    <div className="md">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {linkCitations(text)}
      </ReactMarkdown>
    </div>
  );
}
