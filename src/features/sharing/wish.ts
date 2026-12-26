import { assets, canvas, formats, heading, sans, type Format } from "./card";
import { labels, translate, type Locale } from "../i18n/locale";
import type { GreetingCardData } from "../owner/contract";

export interface Wish {
  card: GreetingCardData;
  locale: Locale;
  format: Format;
  night: boolean;
  sender: boolean;
  treeName?: string;
  petNames?: string;
  capture?: () => ImageData;
}

export function wishCredit(
  locale: Locale,
  showName: boolean,
  name: string | null,
) {
  return showName && name?.trim()
    ? name
    : translate(locale, "Someone special ❤️");
}

// Fit the entire wish. Never truncate a word or split a combined emoji.
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  const segments = new Intl.Segmenter();
  let line = "";
  for (const word of text.trim().split(/\s+/u)) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width <= width) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const { segment } of segments.segment(word)) {
      if (line && ctx.measureText(line + segment).width > width) {
        lines.push(line);
        line = "";
      }
      line += segment;
    }
  }
  return [...lines, line];
}

export async function wishImage(wish: Wish, signal: AbortSignal) {
  const ctx = await drawWish(wish, signal);
  try {
    const blob = await encode(ctx.canvas, signal);
    return new File(
      [blob],
      "ornami-wish-" + wish.format.toLowerCase() + ".png",
      {
        type: "image/png",
      },
    );
  } finally {
    ctx.canvas.width = 0;
  }
}

export const thankYou = "Someone made my Christmas extra special. Thank you!";
export async function drawWish(
  {
    card,
    locale,
    format,
    night,
    sender,
    treeName,
    petNames,
    capture,
  }: Omit<Wish, "card"> & { card: GreetingCardData | null },
  signal: AbortSignal,
  background?: (surface: HTMLCanvasElement) => void,
) {
  if (card !== null && (card.allowSharing !== true || !card.openedAt))
    throw Error();
  const mark = await assets();
  signal.throwIfAborted();
  const { tr } = labels(locale);
  const story = format === "Story",
    h = formats[format];
  const ctx = canvas(1080, h);
  const pine = "#103c32",
    ivory = "#fff9ea",
    gold = night ? "#f4cb78" : "#ad7121",
    ink = night ? ivory : pine;
  try {
    const glow = ctx.createRadialGradient(
      540,
      h * 0.45,
      60,
      540,
      h * 0.45,
      h * 0.66,
    );
    glow.addColorStop(0, night ? "#20594a" : "#fffdf6");
    glow.addColorStop(1, night ? "#062b26" : "#f9e8c3");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, h);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(36, 36, 1008, h - 72, 55);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    function label(
      t: string,
      y: number,
      font: string,
      color = ink,
      width = 870,
    ) {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.fillText(t, 540, y, width);
    }
    for (const [x, length, size] of [
      [120, story ? 305 : 148, 112],
      [224, story ? 170 : 85, 64],
      [960, story ? 205 : 110, 86],
      [872, story ? 95 : 66, 49],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x, 36);
      ctx.lineTo(x, length);
      ctx.stroke();
      ctx.drawImage(mark, x - size / 2, length, size, (size * 56) / 48);
    }
    for (const [x, y, r] of [
      [93, 0.61, 30],
      [986, 0.79, 36],
      [98, 0.84, 45],
      [978, 0.35, 32],
      [299, 0.085, 23],
      [798, 0.19, 23],
      [226, 0.91, 19],
      [817, 0.9, 22],
    ]) {
      ctx.font = r + "px " + heading;
      ctx.fillStyle = gold;
      ctx.fillText("✦", x, h * y);
    }
    label(
      tr("A Christmas wish"),
      story ? 304 : 127,
      "italic " + (story ? 70 : 57) + "px " + heading,
      night ? gold : "#a62826",
      620,
    );
    const footer = story ? 1610 : 979;
    label("✦   Ornami   ✦", footer, "bold 41px " + heading);
    label("ornami.xyz", footer + 46, "29px " + sans, night ? gold : pine);
    background?.(ctx.canvas);
    const top = story ? 450 : 213,
      bottom = story ? 1440 : 826;
    const caption = capture && petNames ? (story ? 64 : 46) : 0;
    let available = bottom - top - caption;
    let size = story ? 68 : 54;
    let lines: string[] = [];
    const min = story ? 26 : 21;
    for (; size >= min; size--) {
      ctx.font = size + "px " + heading;
      lines = wrap(ctx, card === null ? tr(thankYou) : card.message, 820);
      if (
        lines.length * size * 1.28 <=
        available - (capture ? (story ? 370 : 170) : 0)
      )
        break;
    }
    if (size < min) throw Error();
    const height = lines.length * size * 1.28;
    if (capture) {
      const frame = capture();
      const scene = canvas(frame.width, frame.height);
      try {
        if (!frame.data.some((value, index) => index % 4 === 3 && value > 8))
          throw Error();
        scene.putImageData(frame, 0, 0);
        const side = Math.min(story ? 680 : 350, available - height);
        ctx.drawImage(scene.canvas, 540 - side / 2, top - 18, side, side);
        if (petNames)
          label(
            tr("With") + " " + petNames,
            top + side,
            "italic " + (story ? 41 : 32) + "px " + heading,
            night ? gold : "#a62826",
            770,
          );
        available -= side;
      } finally {
        scene.canvas.width = 0;
      }
    }
    const center = bottom - available / 2;
    if (!capture)
      label("“", center - height / 2 - 14, "bold 122px " + heading, gold);
    lines.forEach((line, i) =>
      label(
        line,
        center + (i - (lines.length - 1) / 2) * size * 1.28,
        size + "px " + heading,
      ),
    );
    label(
      "— " + wishCredit(locale, sender, card?.sender ?? null),
      bottom + 32,
      "italic 42px " + heading,
      night ? gold : "#a62826",
      790,
    );
    if (treeName) label(treeName, bottom + 86, "bold 34px " + sans, ink, 790);
    return ctx;
  } catch (error) {
    ctx.canvas.width = 0;
    throw error;
  }
}

// Chrome can defer idle canvas encoding after a download. Only pay for a
// synchronous PNG conversion when the async encoder stalls.
function encode(surface: HTMLCanvasElement, signal: AbortSignal) {
  return new Promise<Blob>((resolve, reject) => {
    const timer = setTimeout(() => {
      try {
        const bytes = atob(surface.toDataURL("image/png").split(",")[1]);
        resolve(
          new Blob([Uint8Array.from(bytes, (c) => c.charCodeAt(0))], {
            type: "image/png",
          }),
        );
      } catch {
        reject(Error());
      }
    }, 1500);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(Error());
      },
      { once: true },
    );
    surface.toBlob((blob) => {
      clearTimeout(timer);
      if (blob) resolve(blob);
      else reject(Error());
    }, "image/png");
  });
}
