import Link from "next/link";

export const metadata = {
  title: "Privacy and terms | Ornami",
  referrer: "no-referrer",
} as const;

const support = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "rackhold@proton.me";

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-10 leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:font-heading [&_h2]:text-2xl [&_p]:mb-3">
      <Link href="/">Back to Ornami</Link>
      <h1 className="mt-8 font-heading text-4xl">Privacy and terms</h1>
      <h2>Who can see your tree</h2>
      <p>
        Anyone with an active invite can see the tree name, decorations, gift
        counts and available space. They can forward the link. Social apps can
        store the public name and preview. Use a tree name you’re comfortable
        making public.
      </p>
      <p>
        The owner sees your optional sender name and contribution time right
        away. The message is stored with the decoration and becomes readable by
        the owner at midnight on December 25 in Manila for that tree’s season. A
        greeting sent after that time can be read immediately. Messages are
        access-controlled, not end-to-end encrypted.
      </p>
      <p>
        Story and square images are made on your device. They include public
        tree details, the invite code and greeting count. Disabling an invite
        stops new visits through that link. We can’t recall copies or
        screenshots.
      </p>
      <h2>What we store and why</h2>
      <p>
        We use essential cookies for owner access and to limit repeat guest
        submissions. Cookies last up to 30 days. We store hashes of access
        credentials, recovery links and tree-specific guest identifiers. Anyone
        with your private recovery code can take control of your tree. Keep it
        separate from the public invite.
      </p>
      <p>
        If you request email recovery, we store your address and use Resend to
        deliver private links. Links expire after 15 minutes. Pending addresses
        and expired token hashes can remain until replaced, cleared or deleted
        with the tree.
      </p>
      <p>
        Cloudflare handles traffic and abuse checks, including network and
        browser signals. We use hashed rate-limit keys with 15-minute windows
        and periodic cleanup. Neon hosts the database. Providers may process
        data outside your country and retain operational records under their own
        policies.
      </p>
      <h2>Removal and retention</h2>
      <p>
        Tree data and greetings have no automatic expiry. Owners can remove
        ordinary hanging greetings or delete the whole tree in Tree settings.
        Received gifts cannot be removed individually by owners. Tree deletion
        removes the live tree, decorations, messages and owner record. A list of
        issued public codes remains without a tree association to prevent reuse.
        Backups may persist through the provider’s recovery window.
      </p>
      <h2>Using Ornami</h2>
      <p>
        Only post content you have permission to share. Don’t send threats,
        harassment, spam, sensitive personal information or unlawful material.
        Don’t impersonate others, bypass access controls or automate
        contributions. You retain your content and allow Ornami to store and
        display it as described here. Save anything important separately.
        Service and recovery may be interrupted.
      </p>
      <h2>Help, privacy requests and abuse reports</h2>
      <p>
        Email{" "}
        <a className="[overflow-wrap:anywhere]" href={"mailto:" + support}>
          {support}
        </a>{" "}
        to ask about your data, request correction or deletion, or report abuse.
        Include the public invite code if available, approximate time and a
        short description. Never send private codes, email links, cookies or
        greeting text. We may need to check your connection to a tree before
        acting.
      </p>
    </main>
  );
}
