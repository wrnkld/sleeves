import DOMPurify from "dompurify";

interface EditorialNotesProps {
  content: string;
}

const EditorialNotes = ({ content }: EditorialNotesProps) => {
  // Convert <br> sequences into paragraph breaks for proper spacing
  const withParagraphs = content
    .replace(/<br\s*\/?>\s*<br\s*\/?>/gi, '</p><p>')  // double br → paragraph break
    .replace(/<br\s*\/?>/gi, '</p><p>');                // single br → paragraph break too

  // Wrap in <p> if not already
  const wrapped = withParagraphs.startsWith('<p>') ? withParagraphs : `<p>${withParagraphs}</p>`;

  const sanitizedContent = DOMPurify.sanitize(wrapped, {
    ALLOWED_TAGS: ['p', 'strong', 'em', 'a', 'i', 'b'],
    ALLOWED_ATTR: ['href', 'target', 'rel']
  });

  return (
    <div
      className="text-muted-foreground leading-relaxed text-sm [&>p]:mb-4 [&>p:last-child]:mb-0"
      dangerouslySetInnerHTML={{ __html: sanitizedContent }}
    />
  );
};

export default EditorialNotes;
