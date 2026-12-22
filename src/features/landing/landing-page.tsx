import { Text } from "@/features/i18n/language";
import Link from "next/link";
import { ChristmasTree } from "./christmas-tree";
import Image from "next/image";
import { Box, Gift, LockKeyhole, Mail, TreePine } from "lucide-react";
import { Help, TreeActions } from "./previews";

const steps = [
  [
    TreePine,
    "Create your tree",
    "Name your tree, choose a glow and save your private recovery code.",
  ],
  [Mail, "Hang a greeting", "Friends can tuck a greeting into an ornament."],
  [
    Gift,
    "Open on Christmas Day",
    "At midnight in Manila, open each ornament and gift to read your greetings.",
  ],
] as const;

export function LandingPage() {
  return (
    <div className="bg-[radial-gradient(ellipse_at_75%_35%,#ffedc9,transparent_50%)]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-3 py-4 min-[370px]:px-5 sm:px-10 lg:py-7">
        <div className="flex items-center gap-1 font-heading text-2xl min-[370px]:gap-2 min-[370px]:text-3xl font-bold tracking-tight sm:text-4xl">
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
            className="py-3 underline-offset-4 hover:underline"
          >
            <Text copy="How it works" />
          </a>
          <Help />
        </nav>
      </header>
      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-9 px-6 pt-7 pb-12 sm:px-10 lg:grid-cols-[48%_52%] lg:gap-0 lg:pt-4 lg:pb-16">
          <div className="text-center lg:text-left">
            <p
              lang="fil"
              className="flex items-center justify-center gap-3 text-xs font-bold tracking-[0.21em] text-primary uppercase lg:justify-start"
            >
              <span aria-hidden className="text-xl text-gold">
                ✦
              </span>
              Maligayang Pasko
              <span aria-hidden className="text-xl text-gold">
                ✦
              </span>
            </p>
            <h1 className="my-5 font-heading text-[clamp(2.5rem,11vw,5rem)] leading-[1.04] tracking-[-0.055em] lg:text-[clamp(4rem,5.6vw,4.8rem)]">
              <Text copy="A Christmas tree" />
              <br />
              <em className="text-primary">
                <Text copy="full of love." />
              </em>
            </h1>
            <p className="mx-auto mb-8 max-w-md text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg lg:mx-0">
              <Text copy="Make a little piece of Christmas your own. Name your tree and fill its branches with lights, parols and keepsakes." />
            </p>
            <TreeActions />
            <p className="mt-5 flex items-center justify-center gap-2 text-sm text-muted-foreground lg:justify-start">
              <LockKeyhole size={15} aria-hidden />{" "}
              <Text copy="No account needed." />{" "}
              <a
                href="/trees"
                className="font-semibold underline underline-offset-4"
              >
                <Text copy="My trees" />
              </a>
            </p>
          </div>
          <div>
            <ChristmasTree />
            <Link
              href="/preview"
              prefetch={false}
              className="mx-auto flex min-h-11 w-fit items-center gap-2 rounded-full border border-foreground/40 bg-background px-5 text-sm font-semibold hover:bg-muted"
            >
              <Box size={18} aria-hidden /> <Text copy="Preview in 3D" />
            </Link>
          </div>
        </section>
        <section
          id="how-it-works"
          className="border-t bg-background px-6 py-14 text-center sm:py-20"
        >
          <h2 className="font-heading text-3xl tracking-tight min-[370px]:text-4xl sm:text-5xl">
            <span aria-hidden className="text-2xl text-gold">
              ✦　
            </span>
            <Text copy="How it works" />
            <span aria-hidden className="text-2xl text-gold">
              　✦
            </span>
          </h2>
          <ol className="mx-auto mt-12 grid max-w-6xl gap-10 md:grid-cols-3">
            {steps.map(([Icon, title, detail]) => (
              <li key={title}>
                <Icon
                  className="mx-auto size-9 text-primary"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <h3 className="mt-4 mb-2 font-heading text-2xl">
                  <Text copy={title} />
                </h3>
                <p className="mx-auto max-w-xs leading-relaxed text-muted-foreground">
                  <Text copy={detail} />
                </p>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}
