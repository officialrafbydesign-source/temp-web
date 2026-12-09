"use client";
import { useState } from "react";
import NewsletterSignup from "@/components/forms/NewsletterSignup";
export default function PreorderNotifications() {
  const [open, setOpen] = useState(false);
  return <section aria-label="Pre-order email updates" className="mt-5 rounded-xl border border-white/20 p-4">
    <button type="button" aria-expanded={open} aria-controls="preorder-email-signup" onClick={() => setOpen(!open)} className="min-h-11 w-full rounded-lg border border-amber-300/50 px-4 py-3 font-bold text-amber-200">Get email updates</button>
    {open && <div id="preorder-email-signup" className="mt-4 space-y-4"><p className="text-sm leading-6 text-zinc-300">Join RAF’s mailing list for HipHop100 news and pre-order announcements, alongside music, design and other RAF updates. This is a general mailing list; it does not reserve this item or send an automatic individual stock alert. Unsubscribe at any time.</p><NewsletterSignup variant="footer" /><p className="text-sm"><a href="/all-about-raf/legal/privacy" className="text-zinc-300 underline">Privacy information</a></p></div>}
  </section>;
}
