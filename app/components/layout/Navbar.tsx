"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Menu, Search, ShoppingCart, UserRound, X } from "lucide-react";
import { useCart } from "@/app/context/CartContext";
const sections = [
  { label: "Beats", href: "/beats", links: [{ label: "Beat Store", href: "/beats/store" }, { label: "Beat Services", href: "/beats/services" }, { label: "Audio Examples", href: "/beats/services/examples" }, { label: "Booking", href: "/beats/services/book" }, { label: "How It Works", href: "/beats/services/how-it-works" }] },
  { label: "Music", href: "/music" },
  { label: "Clothing", href: "/clothing", links: [{ label: "HipHop100", href: "/clothing/hiphop100" }] },
  { label: "Design", href: "/design", links: [{ label: "Design Services", href: "/design/services" }, { label: "Gallery", href: "/design/gallery" }, { label: "Booking", href: "/design/book" }, { label: "How It Works", href: "/design/services/how-it-works" }] },
  { label: "All About RAF", href: "/all-about-raf", links: [{ label: "About Us", href: "/about" }, { label: "News & updates", href: "/news" }, { label: "What We Offer", href: "/what-we-offer" }, { label: "Showcase", href: "/showcase" }, { label: "How It Works", href: "/how-it-works" }] },
  { label: "Contact", href: "/contact" },
];
const control = "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 text-zinc-200 transition hover:border-red-400 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-300";
export default function Navbar() {
  const pathname = usePathname(), router = useRouter(), nav = useRef<HTMLElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false), [searchOpen, setSearchOpen] = useState(false), [query, setQuery] = useState(""), [openMenu, setOpenMenu] = useState<string | null>(null);
  const { cart } = useCart();
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const hiphop = pathname.startsWith("/clothing/hiphop100");
  useEffect(() => { setMobileOpen(false); setSearchOpen(false); setOpenMenu(null); }, [pathname]);
  useEffect(() => {
    function escape(event: KeyboardEvent) { if (event.key === "Escape") { setMobileOpen(false); setSearchOpen(false); setOpenMenu(null); } }
    function outside(event: PointerEvent) { if (!nav.current?.contains(event.target as Node)) { setMobileOpen(false); setSearchOpen(false); setOpenMenu(null); } }
    document.addEventListener("keydown", escape); document.addEventListener("pointerdown", outside);
    return () => { document.removeEventListener("keydown", escape); document.removeEventListener("pointerdown", outside); };
  }, []);
  const active = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href + "/"));
  function search(event: React.FormEvent) { event.preventDefault(); if (query.trim()) { router.push(`/search?q=${encodeURIComponent(query.trim())}`); setSearchOpen(false); setQuery(""); } }
  return <nav ref={nav} aria-label="Main navigation" className="fixed inset-x-0 top-0 z-50 border-b border-white/15 bg-black/95 shadow-lg backdrop-blur-md">
    <div className="mx-auto flex h-24 max-w-[1600px] items-center justify-between gap-3 px-3 sm:px-6">
      <div className="flex min-w-0 shrink-0 items-center gap-3"><Link href="/" aria-label="RAF By Design home" className="flex shrink-0 items-center gap-2 sm:gap-3"><img src="/images/mascot.png" alt="" className="h-10 w-12 object-contain sm:h-14 sm:w-16" /><img src="/images/logo.png" alt="RAF" className="h-10 w-10 object-contain sm:h-12 sm:w-12" /><span className="hidden whitespace-nowrap font-raf text-base text-white sm:block 2xl:text-lg">RAF BY DESIGN</span></Link>{hiphop && <Link href="/clothing/hiphop100" aria-label="HipHop100 home" className="hidden border-l border-white/20 pl-3 2xl:block"><img src="https://res.cloudinary.com/dcrkpsnn9/image/upload/v1787679478/hiphop100_logo_salvage_uibqte.png" alt="HipHop100" className="h-12 w-14 object-contain" /></Link>}</div>
      <div className="ml-auto hidden items-center gap-4 xl:flex 2xl:gap-5">{sections.map(section => <div key={section.href} className="relative" onMouseEnter={() => section.links && setOpenMenu(section.href)} onMouseLeave={() => setOpenMenu(null)}><div className="flex items-center gap-0.5"><Link href={section.href} aria-current={active(section.href) ? "page" : undefined} className={`whitespace-nowrap py-3 text-sm font-bold transition hover:text-red-300 ${active(section.href) ? "text-red-300" : "text-zinc-200"}`}>{section.label}</Link>{section.links && <button type="button" aria-label={`${section.label} pages`} aria-expanded={openMenu === section.href} aria-controls={`nav-${section.href.slice(1)}`} onClick={() => setOpenMenu(openMenu === section.href ? null : section.href)} className="flex h-10 w-6 items-center justify-center rounded focus-visible:outline focus-visible:outline-red-300"><ChevronDown size={14} /></button>}</div>{section.links && openMenu === section.href && <div id={`nav-${section.href.slice(1)}`} className="absolute right-0 top-full min-w-56 rounded-xl border border-white/20 bg-zinc-950 p-2 shadow-2xl">{section.links.map(link => <Link key={link.href} href={link.href} className={`block rounded-lg px-4 py-3 text-sm hover:bg-white/10 ${active(link.href) ? "text-red-300" : "text-zinc-200"}`}>{link.label}</Link>)}</div>}</div>)}</div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2"><button type="button" onClick={() => { setSearchOpen(!searchOpen); setMobileOpen(false); setOpenMenu(null); }} aria-label="Search site" aria-expanded={searchOpen} aria-controls="site-search" className={control}><Search size={19} /></button><Link href="/account/orders" aria-label="Open my account" className={control}><UserRound size={19} /></Link><Link href="/cart" aria-label={`Open cart${count ? `, ${count} items` : ""}`} className={`${control} relative`}><ShoppingCart size={19} />{count > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-500 px-1 text-center text-sm font-bold leading-5 text-white">{count}</span>}</Link><button type="button" onClick={() => { setMobileOpen(!mobileOpen); setSearchOpen(false); }} aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={mobileOpen} aria-controls="mobile-navigation" className={`${control} xl:hidden`}>{mobileOpen ? <X size={21} /> : <Menu size={21} />}</button></div>
    </div>
    {searchOpen && <div id="site-search" className="border-t border-white/15 bg-zinc-950 px-4 py-4"><form onSubmit={search} className="mx-auto flex max-w-3xl gap-2"><input type="search" aria-label="Search RAF By Design" placeholder="Search RAF By Design" maxLength={100} value={query} onChange={e => setQuery(e.target.value)} autoFocus className="min-h-11 min-w-0 flex-1 rounded-lg border border-white/25 bg-black px-4 text-base text-white focus:border-red-300 focus:outline-none" /><button className="rounded-lg bg-red-600 px-4 text-base font-bold text-white">Search</button><button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)} className={control}><X size={19} /></button></form></div>}
    {mobileOpen && <div id="mobile-navigation" className="max-h-[calc(100dvh-6rem)] overflow-y-auto border-t border-white/15 bg-zinc-950 px-4 py-4 xl:hidden"><div className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2">{sections.map(section => <div key={section.href} className="rounded-xl border border-white/10 p-3"><Link href={section.href} className={`block px-2 py-2 text-base font-bold ${active(section.href) ? "text-red-300" : "text-white"}`}>{section.label}</Link>{section.links?.map(link => <Link key={link.href} href={link.href} className="block rounded-lg px-2 py-3 text-base text-zinc-300 hover:bg-white/5">{link.label}</Link>)}</div>)}</div></div>}
  </nav>;
}
