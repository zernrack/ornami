import { Notice } from "./notice";
import Link from "next/link";

export const metadata = {
  title: "Privacy and terms | Ornami",
  referrer: "no-referrer",
} as const;

const support = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "rackhold@proton.me";

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-10 leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:font-heading [&_h2]:text-2xl [&_p]:mb-3">
      <Link href="/">
        <Notice name="back" />
      </Link>
      <h1 className="mt-8 font-heading text-4xl">
        <Notice name="title" />
      </h1>
      <h2>
        <Notice name="visibility" />
      </h2>
      <p>
        <Notice name="invite" />
      </p>
      <p>
        <Notice name="message" />
      </p>
      <p>
        <Notice name="cards" />
      </p>
      <h2>
        <Notice name="storage" />
      </h2>
      <p>
        <Notice name="cookies" />
      </p>
      <p>
        <Notice name="email" />
      </p>
      <p>
        <Notice name="services" />
      </p>
      <h2 id="analytics">
        <Notice name="analytics" />
      </h2>
      <p>
        <Notice name="counts" />
      </p>
      <p>
        <Notice name="preferences" />
      </p>
      <h2>
        <Notice name="removal" />
      </h2>
      <p>
        <Notice name="retention" />
      </p>
      <h2>
        <Notice name="terms" />
      </h2>
      <p>
        <Notice name="usage" />
      </p>
      <p>
        <Notice name="participation" />
      </p>
      <h2 id="support">
        <Notice name="help" />
      </h2>
      <p>
        <Notice name="contact" />{" "}
        <a className="[overflow-wrap:anywhere]" href={"mailto:" + support}>
          {support}
        </a>{" "}
        <Notice name="report" />
      </p>
    </main>
  );
}
