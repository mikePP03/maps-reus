import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { sendSuggestion, type SuggestionInput } from "@/lib/reus-api";
import Spinner from "@/components/Spinner";

const MAX_LENGTH = 1000;

const CATEGORIES: Array<{ value: SuggestionInput["category"]; label: string }> = [
  { value: "idea", label: "Idea" },
  { value: "error", label: "Error" },
  { value: "otro", label: "Otro" },
];

/** Botón «Sugerencias» que abre un pequeño formulario para mandar ideas o avisar de errores. */
export default function SuggestionBox({ network }: { network: SuggestionInput["network"] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 text-[0.7rem] font-medium text-primary hover:underline"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z" />
        </svg>
        Sugerencias
      </button>
      {open && <SuggestionDialog network={network} onClose={() => setOpen(false)} />}
    </>
  );
}

function SuggestionDialog({
  network,
  onClose,
}: {
  network: SuggestionInput["network"];
  onClose: () => void;
}) {
  const titleId = useId();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [category, setCategory] = useState<SuggestionInput["category"]>("idea");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const send = useMutation({ mutationFn: sendSuggestion });

  useEffect(() => {
    textRef.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    send.mutate({
      category,
      message: message.trim(),
      email: email.trim() || undefined,
      network,
      website: website || undefined,
    });
  };

  return (
    <div
      className="ui-fade-up fixed inset-0 z-[3000] flex items-end justify-center bg-black/60 p-3 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 shadow-2xl"
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="text-base font-semibold">
              Buzón de sugerencias
            </h2>
            <p className="text-xs text-muted-foreground">
              ¿Una idea, un error o algo que mejorar? Cuéntanoslo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        {send.isSuccess ? (
          <div className="space-y-3 py-2 text-center">
            <p className="text-sm font-medium">¡Gracias! Hemos recibido tu sugerencia.</p>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              Cerrar
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div role="radiogroup" aria-label="Tipo" className="flex gap-1.5">
              {CATEGORIES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="radio"
                  aria-checked={category === item.value}
                  onClick={() => setCategory(item.value)}
                  className={`flex-1 rounded-full border px-2 py-1 text-xs font-medium transition ${
                    category === item.value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div>
              <label htmlFor={`${titleId}-message`} className="sr-only">
                Tu sugerencia
              </label>
              <textarea
                ref={textRef}
                id={`${titleId}-message`}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                maxLength={MAX_LENGTH}
                rows={4}
                required
                minLength={5}
                placeholder="Escribe aquí tu sugerencia…"
                className="w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
              <p className="text-right text-[0.65rem] text-muted-foreground">
                {message.length}/{MAX_LENGTH}
              </p>
            </div>

            <div>
              <label
                htmlFor={`${titleId}-email`}
                className="mb-1 block text-xs text-muted-foreground"
              >
                Tu correo (opcional, si quieres respuesta)
              </label>
              <input
                id={`${titleId}-email`}
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={120}
                autoComplete="email"
                className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/30"
              />
            </div>

            {/* Campo trampa: oculto para las personas; si se rellena, el backend rechaza el envío. */}
            <input
              type="text"
              name="website"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="absolute -left-[9999px] h-0 w-0 opacity-0"
            />

            {send.isError && <p className="text-xs text-destructive">{send.error.message}</p>}

            <button
              type="submit"
              disabled={send.isPending || message.trim().length < 5}
              className="flex w-full items-center justify-center rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
            >
              {send.isPending ? <Spinner label="Enviando…" /> : "Enviar"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
