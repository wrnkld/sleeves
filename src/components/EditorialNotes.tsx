import { useState } from "react";
import { Button } from "@/components/ui/button";
import DOMPurify from "dompurify";

interface EditorialNotesProps {
  content: string;
}

const EditorialNotes = ({ content }: EditorialNotesProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const sanitizedContent = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: ['p', 'strong', 'em', 'br', 'a', 'i', 'b'],
    ALLOWED_ATTR: ['href', 'target', 'rel']
  });

  return (
    <div className="space-y-2">
      <div
        className={`text-muted-foreground leading-relaxed text-sm ${
          !isExpanded ? "line-clamp-3" : ""
        }`}
        dangerouslySetInnerHTML={{ __html: sanitizedContent }}
      />
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsExpanded(!isExpanded)}
        className="h-6 px-2 text-xs"
      >
        {isExpanded ? "Show less" : "Read more"}
      </Button>
    </div>
  );
};

export default EditorialNotes;
