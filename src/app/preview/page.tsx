import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Viewer } from "@/features/tree/viewer";

export const metadata = { title: "3D Tree Preview | Ornami" };

export default function PreviewPage() {
  return (
    <div className="min-h-svh bg-[radial-gradient(ellipse_at_65%_47%,#ffe6ae,transparent_54%)]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-10 sm:py-5">
        <Link
          href="/"
          className="flex items-center gap-2 font-heading text-3xl font-bold tracking-tight"
        >
          <Image src="/parol.svg" width={32} height={38} alt="" /> Ornami
        </Link>
        <Link
          href="/"
          className="flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline"
        >
          <ArrowLeft aria-hidden size={17} /> Back home
        </Link>
      </header>
      <main className="mx-auto grid max-w-7xl grid-cols-1 items-center pb-6 lg:grid-cols-[37%_63%] lg:px-10">
        <div className="px-4 pt-3 text-center lg:pl-5 lg:text-left">
          <p className="text-xs font-bold tracking-[0.2em] text-primary uppercase">
            <span aria-hidden className="text-gold">
              ✦{" "}
            </span>
            3D tree preview
          </p>
          <h1
            lang="fil"
            className="my-2 font-heading text-5xl leading-none tracking-[-0.05em] lg:my-6 lg:text-[clamp(4.5rem,7vw,6rem)]"
          >
            Paskong <em className="text-primary">Pinoy</em>
          </h1>
          <p className="text-sm text-muted-foreground lg:text-lg">
            <span className="hidden lg:block">
              Explore every angle of the tree.
            </span>
            Nothing is saved or shared.
          </p>
        </div>
        <section
          className="relative flex min-h-80 min-w-0 flex-col"
          aria-label="Interactive tree"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 text-gold"
          >
            <span className="absolute top-[16%] left-[16%] text-xl">✦</span>
            <span className="absolute top-[31%] right-[12%] text-2xl">✧</span>
            <span className="absolute top-[9%] right-[27%] text-sm">✦</span>
            <span className="absolute top-[41%] left-[10%] text-sm">✧</span>
          </div>
          <Viewer />
        </section>
      </main>
    </div>
  );
}
