import { labels, type Locale } from "../i18n/locale";
import {
  capiz,
  themeFor,
  environments,
  type Appearance,
  type Environment,
} from "../tree/themes";
import type { Glow } from "../owner/contract";
import { displayCode } from "../guest/contract";

export const formats = { Story: 1920, Square: 1080 };
export type Format = keyof typeof formats;

interface Card {
  locale?: Locale;
  name: string;
  code: string;
  glow: Glow;
  appearance?: Appearance;
  themeId: string;
  count: number;
  celebrating: boolean;
}

const heading = 'Georgia, "Times New Roman", serif';
const sans = '"Avenir Next", "Segoe UI", Arial, sans-serif';
const pine = "#123e32",
  red = "#aa2826",
  gold = "#b77b23",
  ivory = "#fffaef";

async function assets() {
  const mark = new Image();
  mark.src = "/parol.svg";
  await Promise.all([
    mark.decode(),
    document.fonts.load("bold 38px " + sans),
    document.fonts.load("bold 55px " + heading),
    document.fonts.load("64px " + heading),
    document.fonts.load("italic 48px " + heading),
    document.fonts.ready,
  ]);
  return mark;
}

function canvas(width: number, height: number) {
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  const ctx = surface.getContext("2d");
  if (!ctx) throw Error();
  return ctx;
}

export async function makeCard(
  format: Format,
  data: Card,
  capture: () => ImageData,
) {
  const setting: Environment =
    environments[data.appearance?.environment ?? "theme"];
  const mark = await assets();
  const art = setting.art ? new Image() : null;
  if (art && setting.art) {
    art.src = setting.art;
    await art.decode();
  }
  const frame = capture();
  const { tr, count } = labels(data.locale ?? "en");
  const story = format === "Story";
  const h = formats[format];
  const ctx = canvas(1080, h);
  const scene = canvas(frame.width, frame.height);
  try {
    const y = story ? 920 : 510;
    const glow = ctx.createRadialGradient(
      540,
      y,
      60,
      540,
      y,
      story ? 810 : 630,
    );
    const theme = themeFor(data.themeId);
    glow.addColorStop(0, setting.color ?? theme.glow[data.glow]);
    if (theme === capiz) glow.addColorStop(0.7, "#ecf6f4");
    glow.addColorStop(1, ivory);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1080, h);
    if (art) ctx.drawImage(art, 48, story ? 475 : 250, 984, story ? 880 : 520);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(36, 36, 1008, h - 72, 58);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    function label(
      text: string,
      at: number,
      font: string,
      color = pine,
      max = 910,
    ) {
      ctx.fillStyle = color;
      ctx.font = font;
      ctx.fillText(text, 540, at, max);
    }
    const top = story ? 268 : 107;
    ctx.drawImage(mark, 398, top - 34, 55, 64);
    ctx.font = "bold 55px " + heading;
    ctx.fillStyle = pine;
    ctx.fillText("Ornami", 573, top);
    const title = story ? 385 : 190;
    // Balance long public names across two lines without cutting graphemes.
    const letters = Array.from(
      new Intl.Segmenter().segment(data.name),
      (part) => part.segment,
    );
    let size = story ? 84 : 64;
    ctx.font = size + "px " + heading;
    const lines = [data.name];
    if (ctx.measureText(data.name).width > 920) {
      const middle = Math.round(letters.length / 2);
      let cut = middle;
      for (let i = 0; i < Math.min(9, middle); i++) {
        if (letters[middle + i] === " ") {
          cut = middle + i;
          break;
        }
        if (letters[middle - i] === " ") {
          cut = middle - i;
          break;
        }
      }
      lines.splice(
        0,
        1,
        letters.slice(0, cut).join("").trim(),
        letters.slice(cut).join("").trim(),
      );
      size = story ? 51 : 38;
    }
    lines.forEach((line, i) =>
      label(
        line,
        title + (i - (lines.length - 1) / 2) * size,
        size + "px " + heading,
      ),
    );
    if (!setting.illustratedSky)
      for (const [x, dy, r] of [
        [207, -0.29, 43],
        [805, -0.34, 28],
        [875, -0.16, 52],
        [140, 0.06, 27],
        [335, -0.38, 24],
        [935, 0.13, 26],
      ]) {
        ctx.fillStyle = gold;
        ctx.font = r + "px " + heading;
        ctx.fillText("✦", x, y + dy * (story ? 1020 : 675));
      }
    scene.putImageData(frame, 0, 0);
    // Fit the actual silhouette, including foreground gifts at steep angles.
    const { width, height, data: pixels } = frame;
    let first = 3,
      last = pixels.length - 1;
    while (first < pixels.length && pixels[first] < 8) first += 4;
    while (last > first && pixels[last] < 8) last -= 4;
    const start = Math.floor(first / (4 * width));
    const end = Math.floor(last / (4 * width)) + 1;
    if (start <= 0 || end >= height || start >= end) throw Error();
    const scale = Math.min((story ? 850 : 510) / (end - start), 1080 / width);
    const side = width * scale;
    const center = story ? 906 : 510;
    ctx.drawImage(
      scene.canvas,
      540 - side / 2,
      center - ((start + end) * scale) / 2,
      side,
      height * scale,
    );
    label(
      count(data.count, "greeting"),
      story ? 1390 : 820,
      "bold " + (story ? 38 : 31) + "px " + sans,
    );
    label(
      data.celebrating
        ? tr("Maligayang Pasko! Visit my tree")
        : tr("Leave a wish on my tree"),
      story ? 1475 : 882,
      "italic " + (story ? 55 : 43) + "px " + heading,
      red,
    );
    const codeY = story ? 1585 : 962;
    ctx.fillStyle = pine;
    ctx.beginPath();
    ctx.roundRect(200, codeY - 46, 680, 92, 46);
    ctx.fill();
    label(
      tr("Join") + "  ·  " + displayCode(data.code),
      codeY + 2,
      "bold 39px " + sans,
      ivory,
      610,
    );
    const blob = await new Promise<Blob>((resolve, reject) =>
      ctx.canvas.toBlob((b) => (b ? resolve(b) : reject(Error())), "image/png"),
    );
    return new File([blob], "ornami-" + format.toLowerCase() + ".png", {
      type: "image/png",
    });
  } finally {
    scene.canvas.width = ctx.canvas.width = 0;
  }
}
