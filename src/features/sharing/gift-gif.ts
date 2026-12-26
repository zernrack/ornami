import { GIFEncoder, applyPalette, quantize } from "gifenc";
import type { Locale } from "../i18n/locale";
import { labels, translate } from "../i18n/locale";
import type { Reply } from "../owner/contract";
import { palette, type Finish, type Palette } from "../tree/ornaments/finish";
import { canvas, heading } from "./card";
import { drawWish, thankYou } from "./wish";

export function giftText(
  wish: NonNullable<Reply["wishes"]>[number],
  locale: Locale,
) {
  return wish.allowSharing === true
    ? wish.message
    : translate(locale, thankYou);
}

// One small working canvas. Only the compressed frames accumulate.
const width = 540,
  height = 960;
export async function giftGif(
  wishes: NonNullable<Reply["wishes"]>,
  finishes: { finish?: Finish; wrap: Palette }[],
  locale: Locale,
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  if (!wishes.length || wishes.length !== finishes.length) throw Error();
  const gif = GIFEncoder();
  const ctx = canvas(width, height);
  const { tr } = labels(locale);
  async function frame(delay: number) {
    signal.throwIfAborted();
    const pixels = ctx.getImageData(0, 0, width, height).data;
    const colors = quantize(pixels, 128);
    gif.writeFrame(applyPalette(pixels, colors), width, height, {
      palette: colors,
      delay,
      repeat: 0,
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  const cover = canvas(width, height);
  try {
    for (const [i, wish] of wishes.entries()) {
      signal.throwIfAborted();
      if (!wish.openedAt) throw Error();
      const card = await drawWish(
        {
          card: wish.allowSharing === true ? { ...wish, sender: null } : null,
          format: "Story",
          night: true,
          locale,
          sender: false,
        },
        signal,
        i === 0
          ? (surface) => cover.drawImage(surface, 0, 0, width, height)
          : undefined,
      );
      try {
        const { finish, wrap } = finishes[i];
        const { color, trim } = palette(wrap, finish);
        // Reuse only the decorative layer for the two unwrapping frames.
        for (const lift of [0, 10]) {
          ctx.drawImage(cover.canvas, 0, 0);
          ctx.fillStyle = "#f4cb78";
          ctx.textAlign = "center";
          ctx.font = "italic 31px " + heading;
          ctx.fillText(
            tr("Gift") + " " + (i + 1) + " / " + wishes.length,
            270,
            660,
          );
          ctx.save();
          ctx.translate(110, 320);
          ctx.scale(5, 5);
          ctx.fillStyle = color;
          ctx.fillRect(11, 27, 42, 30);
          ctx.fillStyle = trim;
          ctx.fillRect(29, 27, 6, 30);
          if (finish?.pattern === "stripes")
            for (const y of [43, 50]) ctx.fillRect(11, y, 42, 2);
          if (finish?.pattern === "diamonds")
            ctx.fill(new Path2D("M20 41l6 6-6 6-6-6ZM44 41l6 6-6 6-6-6Z"));
          ctx.translate(0, -lift);
          ctx.strokeStyle = trim;
          ctx.lineWidth = 5;
          ctx.stroke(new Path2D("M32 19C0 16 24 -7 32 19C64 16 40 -7 32 19"));
          ctx.fillStyle = color;
          ctx.fillRect(7, 18, 50, 13);
          ctx.fillStyle = trim;
          ctx.fillRect(29, 18, 6, 13);
          ctx.fillRect(7, 28, 50, 3);
          ctx.restore();
          await frame(lift ? 350 : 850);
        }
        ctx.drawImage(card.canvas, 0, 0, width, height);
        await frame(Math.max(5000, giftText(wish, locale).length * 70));
        progress(i + 1);
      } finally {
        card.canvas.width = 0;
      }
    }
    gif.finish();
    return new File([gif.bytes()], "ornami-gifts.gif", { type: "image/gif" });
  } finally {
    ctx.canvas.width = cover.canvas.width = 0;
  }
}
