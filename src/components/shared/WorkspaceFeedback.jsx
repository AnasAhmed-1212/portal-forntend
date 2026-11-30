import { createContext, useContext, useRef, useState } from "react";
import { AlertDialog, Dialog } from "radix-ui";
import { Clipboard, X } from "lucide-react";
import { toast, Toaster } from "sonner";
import { Button } from "@/components/ui/button";

const FeedbackContext = createContext(null);
const overlay = "fixed inset-0 z-50 bg-slate-950/45 data-[state=open]:animate-in data-[state=open]:fade-in-0";
const panel = "fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border bg-card p-6 text-card-foreground shadow-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95";

export function WorkspaceFeedback({ children }) {
  const [confirmation, setConfirmation] = useState(null);
  const [details, setDetails] = useState(null);
  const pending = useRef(null);
  const focused = useRef(null);

  function confirm(message, { action = "Delete", destructive = true } = {}) {
    pending.current?.(false);
    focused.current = document.activeElement;
    setConfirmation({ message, action, destructive });
    return new Promise((resolve) => { pending.current = resolve; });
  }

  function finish(accepted) {
    pending.current?.(accepted);
    pending.current = null;
    setConfirmation(null);
  }

  function showDetails({ title, message, text }) {
    focused.current = document.activeElement;
    setDetails({ title, message, text });
  }

  function restoreFocus(event) {
    if (focused.current?.isConnected) {
      event.preventDefault();
      focused.current.focus();
    }
  }

  async function copyDetails() {
    try {
      await navigator.clipboard.writeText(details.text);
      toast.success("Details copied");
    } catch {
      toast.error("Unable to copy. Select the text to copy it manually.");
    }
  }

  return (
    <FeedbackContext.Provider value={{ confirm, showDetails }}>
      {children}
      <Toaster position="top-right" closeButton richColors />
      <AlertDialog.Root open={Boolean(confirmation)} onOpenChange={(open) => { if (!open) finish(false); }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className={overlay} />
          <AlertDialog.Content className={`${panel} max-w-md`} onCloseAutoFocus={restoreFocus}>
            <AlertDialog.Title className="text-lg font-semibold">{confirmation?.action}?</AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm leading-relaxed text-muted-foreground">{confirmation?.message}</AlertDialog.Description>
            <div className="mt-6 flex justify-end gap-2">
              <AlertDialog.Cancel asChild><Button type="button" variant="outline">Cancel</Button></AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button type="button" variant={confirmation?.destructive ? "destructive" : "default"} onClick={() => finish(true)}>
                  {confirmation?.action}
                </Button>
              </AlertDialog.Action>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
      <Dialog.Root open={Boolean(details)} onOpenChange={(open) => { if (!open) setDetails(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className={overlay} />
          <Dialog.Content className={`${panel} max-w-3xl`} onCloseAutoFocus={restoreFocus}>
            <Dialog.Title className="pr-8 text-lg font-semibold">{details?.title}</Dialog.Title>
            <Dialog.Description className="mt-2 whitespace-pre-line text-sm text-muted-foreground">{details?.message}</Dialog.Description>
            <Dialog.Close asChild><Button type="button" variant="ghost" size="icon-sm" className="absolute right-4 top-4" aria-label="Close details"><X /></Button></Dialog.Close>
            {details?.text && <pre className="mt-4 max-h-[52svh] overflow-auto rounded-lg border bg-muted/60 p-4 text-xs leading-relaxed">{details.text}</pre>}
            <div className="mt-5 flex justify-end gap-2">
              {details?.text && <Button type="button" variant="outline" onClick={copyDetails}><Clipboard /> Copy details</Button>}
              <Dialog.Close asChild><Button type="button">Close</Button></Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </FeedbackContext.Provider>
  );
}

export const useWorkspaceFeedback = () => useContext(FeedbackContext);
