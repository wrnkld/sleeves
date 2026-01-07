import DOMPurify from "dompurify";

interface EditorialNotesProps {
  content: string;
}

const EditorialNotes = ({ content }: EditorialNotesProps) => {
  const sanitizedContent = DOMPurify.sanitize(content, {
    ALLOWED_TAGS: ['p', 'strong', 'em', 'br', 'a', 'i', 'b'],
    ALLOWED_ATTR: ['href', 'target', 'rel']
  });

  return (
    <div
      className="text-muted-foreground leading-relaxed text-sm"
      dangerouslySetInnerHTML={{ __html: sanitizedContent }}
    />
  );
};

export default EditorialNotes;
