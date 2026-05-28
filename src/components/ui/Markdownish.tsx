interface MarkdownishProps {
  text: string;
  className?: string;
}

export function Markdownish({ text, className = '' }: MarkdownishProps) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span className={className}>
      {parts.map((part, i) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <strong key={i}>{part.slice(2, -2)}</strong>
        ) : (
          <span key={i}>
            {part.split('\n').map((line, j, arr) => (
              <span key={j}>{line}{j < arr.length - 1 ? <br /> : null}</span>
            ))}
          </span>
        )
      )}
    </span>
  );
}
