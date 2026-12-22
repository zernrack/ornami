import { Text } from "@/features/i18n/language";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Viewer } from "@/features/tree/viewer";

export const metadata = { title: "Decorate a Tree | Ornami" };

export default function PreviewPage() {
  return (
    <div className="min-h-svh bg-[radial-gradient(ellipse_at_65%_47%,#ffe6ae,transparent_54%)]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-1 sm:px-10 sm:py-4">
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
          <ArrowLeft aria-hidden size={17} /> <Text copy="Back home" />
        </Link>
      </header>
      <main className="mx-auto grid max-w-7xl grid-cols-1 items-center pb-4 lg:grid-cols-[40%_60%] lg:grid-rows-[1fr_2fr] lg:px-10">
        <div className="mx-auto w-full max-w-md px-3 text-center lg:self-end lg:text-left">
          <p className="text-xs font-bold tracking-[0.2em] text-primary uppercase">
            <span aria-hidden className="text-gold">
              ✦{" "}
            </span>
            <Text copy="Local 3D preview" />
          </p>
          <h1 className="mt-1 font-heading text-3xl tracking-[-0.045em] sm:text-4xl lg:my-5 lg:text-5xl">
            <Text copy="Decorate" />{" "}
            <em className="text-primary">
              <Text copy="your tree" />
            </em>
          </h1>
        </div>
        <Viewer />
      </main>
    </div>
  );
}
