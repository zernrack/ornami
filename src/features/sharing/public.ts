import { labels, type Locale } from "../i18n/locale";
import type { Metadata } from "next";
import { invite } from "../guest/contract";

export function inviteUrl(
  code: string,
  origin = process.env.NEXT_PUBLIC_APP_URL,
) {
  const parsed = invite.safeParse(code);
  if (!parsed.success || !origin || !URL.canParse(origin)) return;
  const url = new URL(origin);
  if (
    url.origin !== origin.replace(/\/$/, "") ||
    !(
      url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
    )
  )
    return;
  return url.origin + "/t/" + parsed.data;
}

export async function publicMetadata(
  code: string,
  lookup: (code: string) => Promise<string | undefined>,
  origin = process.env.NEXT_PUBLIC_APP_URL,
  locale: Locale = "en",
): Promise<Metadata> {
  const { tr } = labels(locale);
  const base = {
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  } as const;
  const url = inviteUrl(code, origin);
  const name = url && (await lookup(invite.parse(code)).catch(() => undefined));
  if (!name || !url)
    return { ...base, title: tr("Visit a Christmas tree | Ornami") };
  const title = name + " | Ornami";
  const description = tr(
    "Visit this Christmas tree and leave a little Christmas cheer with a personalized greeting.",
  );
  const images = [
    {
      url: new URL("/ornami-preview.png", url).href,
      width: 1200,
      height: 630,
      alt: tr("Ornami Christmas parol"),
    },
  ];
  return {
    ...base,
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: locale === "fil" ? "fil_PH" : "en_PH",
      siteName: "Ornami",
      url,
      title,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
