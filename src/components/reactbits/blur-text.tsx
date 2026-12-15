type BlurTextProps = {
  text: string;
  className?: string;
  delayMs?: number;
};

export function BlurText({ text, className = "", delayMs = 0 }: BlurTextProps) {
  const words = text.split(" ");

  return (
    <span aria-label={text} className={className}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          aria-hidden="true"
          className="inline-block overflow-hidden pb-[0.08em]"
        >
          <span
            className="inline-block motion-safe:animate-blur-rise motion-reduce:animate-none"
            style={{ animationDelay: `${delayMs + index * 70}ms` }}
          >
            {word}
            {index < words.length - 1 ? "\u00A0" : ""}
          </span>
        </span>
      ))}
    </span>
  );
}
