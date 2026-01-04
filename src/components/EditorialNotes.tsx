import { useMemo, useState } from "react";
import DOMPurify from "dompurify";

interface EditorialNotesProps {
  content: string;
}

const EditorialNotes = ({ content }: EditorialNotesProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const sanitizedContent = useMemo(
    () =>
      DOMPurify.sanitize(content, {
        ALLOWED_TAGS: ["p", "strong", "em", "br", "a", "i", "b"],
        ALLOWED_ATTR: ["href", "target", "rel"],
      }),
    [content]
  );

  return (
    <div className="space-y-2">
      <div className="relative">
        <div
          className={`text-muted-foreground leading-relaxed text-sm ${
            !isExpanded ? "line-clamp-3" : ""
          }`}
          dangerouslySetInnerHTML={{ __html: sanitizedContent }}
        />

        {!isExpanded && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-background to-transparent"
            aria-hidden="true"
          />
        )}
      </div>

      <button
        type="button"
        onClick={() => setIsExpanded((v) => !v)}
        className="text-xs text-muted-foreground hover:text-foreground transition-colors story-link"
      >
        {isExpanded ? "Show less" : "Read more"}
      </button>
    </div>
  );
};

export default EditorialNotes;

