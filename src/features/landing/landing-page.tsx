import { Text } from "@/features/i18n/language";
import Link from "next/link";
import { ChristmasTree } from "./christmas-tree";
import Image from "next/image";
import { Box, LockKeyhole } from "lucide-react";
import { Help, TreeActions } from "./previews";
import { KeepsakeStory } from "./keepsake-story";

export function LandingPage() {
  return (
    <div className="[overflow-wrap:anywhere] bg-[radial-gradient(ellipse_at_50%_22%,#ffedc9,transparent_38%)] lg:bg-[radial-gradient(ellipse_at_75%_28%,#ffedc9,transparent_46%)]">
      <a
        href="#welcome"
        className="sr-only focus-visible:not-sr-only focus-visible:mx-4"
      >
        <Text copy="Skip to content" />
      </a>
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-2 px-4 py-1 sm:px-10 lg:py-5">
        <div
          translate="no"
          className="flex items-center gap-1 font-heading text-2xl min-[370px]:gap-2 min-[370px]:text-3xl font-bold tracking-tight sm:text-4xl"
        >
          <Image
            src="/parol.svg"
            width={40}
            height={47}
            alt=""
            className="w-6 min-[370px]:w-8 sm:w-10"
          />
          Ornami
        </div>
        <nav className="flex items-center gap-2 text-xs font-semibold min-[370px]:gap-4 min-[370px]:text-sm sm:gap-8 sm:text-base">
          <a
            href="#how-it-works"
            className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
          >
            <Text copy="How it works" />
          </a>
          <Help />
        </nav>
      </header>
      <main id="welcome" tabIndex={-1}>
        <section className="mx-auto grid max-w-7xl justify-items-center gap-2 px-4 pt-2 pb-6 text-center sm:px-10 lg:grid-cols-[48%_52%] lg:items-center lg:justify-items-start lg:gap-0 lg:pt-4 lg:pb-16 lg:text-left">
          <div className="min-w-0 lg:self-end">
            <p
              lang="fil"
              className="hidden items-center justify-center gap-3 [@media(min-height:820px)]:flex lg:justify-start text-xs font-bold tracking-[0.21em] text-primary uppercase lg:flex"
            >
              <span aria-hidden className="text-xl text-gold">
                ✦
              </span>
              Maligayang Pasko
              <span aria-hidden className="text-xl text-gold">
                ✦
              </span>
            </p>
            <h1 className="font-heading text-[clamp(2rem,11vw,3.5rem)] leading-[1.03] tracking-[-0.05em] text-balance lg:my-5 lg:text-[clamp(4rem,5.6vw,4.8rem)]">
              <Text copy="A Christmas tree" />{" "}
              <em className="block text-primary [html:lang(fil)_&]:text-[0.88em]">
                <Text copy="full of love." />
              </em>
            </h1>
          </div>
          <div className="w-full max-w-[clamp(9rem,calc(68svh-13rem),26rem)] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-w-xl lg:justify-self-center">
            <ChristmasTree />
          </div>
          <div className="w-full min-w-0 max-w-md lg:self-start">
            <p className="mx-auto mb-4 max-w-sm leading-snug text-pretty text-muted-foreground sm:text-lg lg:mx-0 lg:mb-7 lg:max-w-md lg:leading-relaxed">
              <Text copy="Decorate your tree and invite friends to leave gifts with secret messages. Open each one on Christmas Day." />
            </p>
            <TreeActions />
            <p className="mt-1 flex flex-wrap items-center justify-center gap-x-2 text-sm text-muted-foreground lg:mt-3 lg:justify-start">
              <LockKeyhole size={15} aria-hidden />
              <Text copy="No account needed." />
              <a
                href="/trees"
                className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:text-primary"
              >
                <Text copy="My trees" />
              </a>
            </p>
          </div>
          <Link
            href="/preview"
            prefetch={false}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-foreground/40 bg-background px-5 text-sm font-semibold hover:bg-muted lg:col-start-2 lg:justify-self-center"
          >
            <Box size={18} aria-hidden /> <Text copy="Preview in 3D" />
          </Link>
        </section>
        <KeepsakeStory />
      </main>
    </div>
  );
}
