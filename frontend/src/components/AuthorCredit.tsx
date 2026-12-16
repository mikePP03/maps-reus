const AUTHOR_URL = "https://michael-porcel.netlify.app/";

/** Enlace discreto a la página personal del autor. */
export default function AuthorCredit({ className = "" }: { className?: string }) {
  return (
    <a
      href={AUTHOR_URL}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1 text-[0.7rem] text-muted-foreground transition-colors hover:text-primary ${className}`}
    >
      Hecho por <span className="font-semibold">Michael Porcel</span>
      <svg
        viewBox="0 0 24 24"
        className="size-3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M7 17 17 7M8 7h9v9" />
      </svg>
      <span className="sr-only">(se abre en una pestaña nueva)</span>
    </a>
  );
}
