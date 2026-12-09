import type { ReactNode } from "react";
type Props = { title: string; description?: string; eyebrow?: string; accent?: "red" | "yellow" | "green" | "blue"; children?: ReactNode };
const accents = { red: "text-red-300", yellow: "text-amber-300", green: "text-emerald-300", blue: "text-blue-300" };
export default function PageHeader({ title, description, eyebrow, accent = "red", children }: Props) {
  return <header className="w-full border-b border-white/15 bg-black/80 backdrop-blur-sm"><div className="mx-auto flex w-full max-w-7xl flex-wrap items-end justify-between gap-4 px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
    <div className="min-w-0 max-w-3xl">{eyebrow && <p className={`mb-2 text-xs font-bold uppercase tracking-[0.15em] ${accents[accent]}`}>{eyebrow}</p>}<h1 className="font-raf break-words text-2xl leading-tight tracking-wide text-white sm:text-3xl lg:text-4xl">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm leading-6 sm:text-base text-zinc-300">{description}</p>}</div>{children && <div className="flex shrink-0 flex-wrap gap-3">{children}</div>}
  </div></header>;
}
