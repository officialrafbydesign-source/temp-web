export const UNSAVED_ADMIN_MESSAGE = "You have unsaved music changes. Leave this form without saving? Choose Cancel to keep editing.";

// Capture before React/Next handles links, including the global Admin Home link.
export function protectUnsavedNavigation({ window: win, document: doc, isBlocked, preserveDraft }: {
  window: Window; document: Document; isBlocked: () => boolean; preserveDraft: () => void;
}) {
  let allowedUnload = false;
  const beforeUnload = (event: BeforeUnloadEvent) => {
    if (!isBlocked()) return;
    preserveDraft();
    if (allowedUnload) { allowedUnload = false; return; }
    event.preventDefault();
    event.returnValue = "";
  };
  const click = (event: MouseEvent) => {
    if (!isBlocked() || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const target = event.target instanceof Element ? event.target : event.target instanceof Node ? event.target.parentElement : null;
    const anchor = target?.closest<HTMLAnchorElement>("a[href]");
    if (!anchor || anchor.hasAttribute("download") || (anchor.target && anchor.target.toLowerCase() !== "_self")) return;
    const href = anchor.getAttribute("href") || "";
    if (!href || href.startsWith("#") || /^(mailto:|tel:|javascript:)/i.test(href)) return;
    const destination = new URL(anchor.href, win.location.href);
    const current = new URL(win.location.href);
    if (destination.origin === current.origin && destination.pathname === current.pathname && destination.search === current.search && destination.hash && destination.hash !== current.hash) return;
    preserveDraft();
    if (!win.confirm(UNSAVED_ADMIN_MESSAGE)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    } else {
      allowedUnload = true;
      // Soft navigations unmount the guard. Reset if an unrelated handler cancels.
      win.setTimeout(() => { allowedUnload = false; }, 1000);
    }
  };
  const preserve = () => { if (isBlocked()) preserveDraft(); };
  doc.addEventListener("click", click, true);
  win.addEventListener("beforeunload", beforeUnload);
  win.addEventListener("pagehide", preserve);
  doc.addEventListener("visibilitychange", preserve);
  return () => {
    doc.removeEventListener("click", click, true);
    win.removeEventListener("beforeunload", beforeUnload);
    win.removeEventListener("pagehide", preserve);
    doc.removeEventListener("visibilitychange", preserve);
  };
}
