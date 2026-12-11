"use client";
import { useEffect } from "react";

// Guard actual navigation controls. Blank space never acts as a navigation target.
export default function useUnsavedAdminChanges(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    let leaving = false;
    const confirmLeave = () => {
      if (leaving) return true;
      leaving = window.confirm("You have unsaved admin changes. Leave this page and discard them?");
      return leaving;
    };
    const click = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      const logout = event.target.closest("[data-admin-logout]");
      if (!link && !logout) return;
      if (link) {
        if (link.download || link.target === "_blank" || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const destination = new URL(link.href, location.href);
        if (destination.href === location.href || (destination.origin === location.origin && destination.pathname === location.pathname && destination.search === location.search && destination.hash)) return;
      }
      if (!confirmLeave()) { event.preventDefault(); event.stopImmediatePropagation(); }
    };
    const submit = (event: SubmitEvent) => {
      if (event.target instanceof HTMLFormElement && !event.target.closest(".raf-admin") && !confirmLeave()) { event.preventDefault(); event.stopImmediatePropagation(); }
    };
    const unload = (event: BeforeUnloadEvent) => { if (!leaving) { event.preventDefault(); event.returnValue = ""; } };
    window.addEventListener("click", click, true);
    window.addEventListener("submit", submit, true);
    window.addEventListener("beforeunload", unload);
    return () => {
      window.removeEventListener("click", click, true);
      window.removeEventListener("submit", submit, true);
      window.removeEventListener("beforeunload", unload);
    };
  }, [dirty]);
}
