import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel: string;
}
type AskConfirm = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<AskConfirm>(() => Promise.resolve(false));

/** An in-page confirmation dialog (replaces the browser's window.confirm). Focus starts on Cancel,
    Tab stays inside the dialog, Escape cancels, and focus returns to whatever opened it. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const ask = useCallback<AskConfirm>(
    (options) =>
      new Promise<boolean>((resolve) => {
        opener.current = document.activeElement as HTMLElement | null;
        setRequest({ ...options, resolve });
      }),
    [],
  );

  const close = (ok: boolean) => {
    request?.resolve(ok);
    setRequest(null);
    opener.current?.focus?.();
  };

  useEffect(() => {
    if (request) cancelRef.current?.focus();
  }, [request]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") close(false);
    if (e.key === "Tab") {
      // Keep focus on the two buttons while the dialog is open.
      e.preventDefault();
      (document.activeElement === cancelRef.current ? confirmRef : cancelRef).current?.focus();
    }
  };

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      {request && (
        <div className="confirm-backdrop" onMouseDown={(e) => e.target === e.currentTarget && close(false)}>
          <div
            className="card confirm"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            onKeyDown={onKeyDown}
          >
            <h2 id="confirm-title" className="confirm__title">
              {request.title}
            </h2>
            <p id="confirm-message" className="muted">
              {request.message}
            </p>
            <div className="form-actions">
              <button ref={cancelRef} className="btn btn--ghost btn--sm" onClick={() => close(false)}>
                Cancel
              </button>
              <button ref={confirmRef} className="btn btn--primary btn--sm" onClick={() => close(true)}>
                {request.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export const useConfirm = (): AskConfirm => useContext(ConfirmContext);
