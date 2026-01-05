import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import DOMPurify from "dompurify";

interface EditorialNotesProps {
  content: string;
}

const EditorialNotes = ({ content }: EditorialNotesProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  const sanitizedContent = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: ['p', 'strong', 'em', 'br', 'a', 'i', 'b'],
    ALLOWED_ATTR: ['href', 'target', 'rel']
  });

  useEffect(() => {
    const el = contentRef.current;
    if (el) {
      setIsTruncated(el.scrollHeight > el.clientHeight);
    }
  }, [sanitizedContent]);

  return (
    <div className="space-y-2">
      <div
        ref={contentRef}
        className={`text-muted-foreground leading-relaxed text-sm ${
          !isExpanded ? "line-clamp-3" : ""
        }`}
        dangerouslySetInnerHTML={{ __html: sanitizedContent }}
      />
      {(isTruncated || isExpanded) && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
          className="h-6 px-2 text-[10px]"
        >
          {isExpanded ? "Show less" : "Show more"}
        </Button>
      )}
    </div>
  );
};

export default EditorialNotes;
