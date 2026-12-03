import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";

export function Brand({
  compact = false,
  workspace = false,
}: {
  compact?: boolean;
  workspace?: boolean;
}) {
  return (
    <Link
      to={workspace ? "/workspace" : "/"}
      className="brand"
      aria-label={workspace ? "NEXTWARD workspace" : "NEXTWARD home"}
    >
      <img src="/nextward.svg" width="36" height="36" alt="" />
      {!compact && (
        <span>
          NEXTWARD<span className="brand-stop">.</span>
        </span>
      )}
    </Link>
  );
}
export function PageTitle({
  label,
  title,
  description,
  action,
}: {
  label: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-title">
      <div>
        <p className="eyebrow">{label}</p>
        <h1>{title}</h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {action}
    </header>
  );
}
export function Chip({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "blue" | "sage" | "peach";
}) {
  return <span className={"chip chip-" + tone}>{children}</span>;
}
export function External({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      className="text-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <ArrowUpRight size={14} aria-hidden="true" />
    </a>
  );
}
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="notice" role="status">
      {children}
    </p>
  );
}
export function Modal({
  title,
  children,
  close,
  wide = false,
  variant,
  initialFocus,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  wide?: boolean;
  variant?: "drawer" | "palette";
  initialFocus?: RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog?.showModal();
    initialFocus?.current?.focus({ preventScroll: true });
    return () => {
      dialog?.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, [initialFocus]);
  return (
    <dialog
      className={
        "modal" +
        (wide ? " modal-wide" : "") +
        (variant ? " modal-" + variant : "")
      }
      ref={ref}
      aria-label={title}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          close();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="modal-top">
        <h2>{title}</h2>
        <button
          type="button"
          className="button button-small button-secondary"
          onClick={close}
        >
          Close
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <img src="/nextward.svg" width="28" height="28" alt="" />
      {children}
    </div>
  );
}
