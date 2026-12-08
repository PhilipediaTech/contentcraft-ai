"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, useTransition } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";

const Errors = createContext({});

/** Runs a server action, keeping what was typed and showing messages beside the fields. */
export function ActionForm({ action, submit, busy = "Please wait…", onDone, extra, children, className = "space-y-4" }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState({});
  function send(event) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    start(async () => {
      const answer = await action(new FormData(form));
      if (!answer) return;
      setResult(answer);
      if (answer.message) toast.success(answer.message);
      if (answer.ok) onDone?.(form);
    });
  }
  return (
    <Errors.Provider value={result.fields ?? {}}>
      <form onSubmit={send} noValidate className={className}>
        {children}
        {result.error && <p role="alert" className={result.fields ? "sr-only" : "text-danger"}>{result.error}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <button className="btn-main" disabled={pending}>{pending ? busy : submit}</button>
          {extra}
        </div>
      </form>
    </Errors.Provider>
  );
}

export function Field({ label, name, hint, options, as, className = "", ...props }) {
  const id = useId();
  const error = useContext(Errors)[name];
  const Tag = as ?? (options ? "select" : "input");
  const about = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block font-medium">{label}</label>
      <Tag id={id} name={name} className="input" aria-invalid={Boolean(error)} aria-describedby={about} {...props}>
        {options?.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </Tag>
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-soft">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}

export function ActionButton({ action, children, busy = "Please wait…", className = "btn-plain", ...props }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className={className}
      disabled={pending}
      onClick={() => start(async () => {
        const answer = await action();
        if (answer?.error) toast.error(answer.error);
        if (answer?.message) toast.success(answer.message);
      })}
      {...props}
    >
      {pending ? busy : children}
    </button>
  );
}

/** Asks first: "Delete", then "Yes, delete". */
export function DeleteButton({ action, label = "Delete" }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className="btn text-danger hover:bg-danger/10" onClick={() => setAsking(true)}>{label}</button>;
  return <ActionButton autoFocus className="btn-danger" busy="Deleting…" action={action}>Yes, delete</ActionButton>;
}

export function Dialog({ title, onClose, wide, children }) {
  const ref = useRef(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(event) => { event.preventDefault(); onClose(); }} className={`m-auto ${wide ? "w-[min(46rem,calc(100vw-2rem))]" : "w-[min(28rem,calc(100vw-2rem))]"} max-h-[90vh] overflow-auto rounded-2xl bg-card p-6 text-ink shadow-xl backdrop:bg-black/60`}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id={id} className="text-xl">{title}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="-mr-2 grid h-11 w-11 place-items-center rounded-lg hover:bg-brand-50"><X size={20} aria-hidden /></button>
      </div>
      {children}
    </dialog>
  );
}
