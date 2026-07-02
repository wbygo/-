import { writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { ensureDir } from "../paths.js";
import type { Scene, VideoScript } from "../../types/index.js";

export type RenderSlidesResult = {
  slidePaths: string[];
  coverPath: string;
};

export type RenderSlideOptions = {
  subtitleText?: string;
  segmentLabel?: string;
  backgroundImagePath?: string;
};

const WIDTH = 1080;
const HEIGHT = 1920;

export async function renderSlides(
  script: VideoScript,
  outputDir: string
): Promise<RenderSlidesResult> {
  await ensureDir(outputDir);

  const slidePaths: string[] = [];

  for (const scene of script.scenes) {
    const svg = buildSlideSvg(script, scene);
    const svgPath = path.join(outputDir, `scene-${String(scene.id).padStart(2, "0")}.svg`);
    const pngPath = path.join(outputDir, `scene-${String(scene.id).padStart(2, "0")}.png`);

    await writeFile(svgPath, svg, "utf8");
    await sharp(Buffer.from(svg)).png().toFile(pngPath);
    slidePaths.push(pngPath);
  }

  return {
    slidePaths,
    coverPath: slidePaths[0]
  };
}

export async function renderSlideImage(
  script: VideoScript,
  scene: Scene,
  outputPath: string,
  options: RenderSlideOptions = {}
): Promise<string> {
  await ensureDir(path.dirname(outputPath));

  if (options.backgroundImagePath) {
    const overlaySvg = buildExternalImageOverlaySvg(script, scene, options);
    const background = await sharp(options.backgroundImagePath)
      .resize(WIDTH, HEIGHT, { fit: "cover", position: "center" })
      .modulate({ brightness: 0.72, saturation: 0.92 })
      .png()
      .toBuffer();

    await sharp(background)
      .composite([{ input: Buffer.from(overlaySvg), top: 0, left: 0 }])
      .png()
      .toFile(outputPath);
    return outputPath;
  }

  const svg = buildSlideSvg(script, scene, options);
  await sharp(Buffer.from(svg)).png().toFile(outputPath);
  return outputPath;
}

function buildExternalImageOverlaySvg(
  script: VideoScript,
  scene: Scene,
  options: RenderSlideOptions = {}
): string {
  const palette = getPalette(scene.id);
  const currentSubtitle = options.subtitleText?.trim() || scene.narration;
  const subtitleCueLines = wrapText(currentSubtitle, 14, 4);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bottomShade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="58%" stop-color="#000000" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.58"/>
    </linearGradient>
    <filter id="textShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#000000" flood-opacity="0.88"/>
    </filter>
  </defs>
  <rect y="1040" width="${WIDTH}" height="880" fill="url(#bottomShade)"/>

  <g filter="url(#textShadow)">
    ${renderTextLines(subtitleCueLines, 86, 1518, 54, 76, "#fffdf4", 908, 900, "KaiTi, STKaiti, SimSun, Microsoft YaHei, serif")}
  </g>
</svg>`;
}

function buildSlideSvg(script: VideoScript, scene: Scene, options: RenderSlideOptions = {}): string {
  const palette = getPalette(scene.id);
  const titleLines = wrapText(scene.title, 8, 2);
  const subtitle = scene.subtitle?.trim() || scene.visualPrompt || scene.narration;
  const subtitleLines = wrapText(subtitle, 13, 2);
  const currentSubtitle = options.subtitleText?.trim() || scene.narration;
  const subtitleCueLines = wrapText(currentSubtitle, 15, 3);
  const indexLabel = options.segmentLabel || `${scene.id.toString().padStart(2, "0")} / ${script.scenes.length.toString().padStart(2, "0")}`;
  const motif = getMotif(script.person, scene);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bg1}"/>
      <stop offset="55%" stop-color="${palette.bg2}"/>
      <stop offset="100%" stop-color="${palette.bg3}"/>
    </linearGradient>
    <linearGradient id="paper" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff8e8"/>
      <stop offset="100%" stop-color="#ead8b5"/>
    </linearGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="14" stdDeviation="20" flood-color="#000000" flood-opacity="0.24"/>
    </filter>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>

  <circle cx="820" cy="250" r="150" fill="#f8df9b" opacity="0.96"/>
  <circle cx="875" cy="215" r="150" fill="${palette.bg1}" opacity="0.34"/>
  <path d="M0 1335 C180 1210 340 1260 500 1195 C690 1116 835 1068 1080 1198 L1080 1920 L0 1920 Z" fill="#0b1520" opacity="0.40"/>
  <path d="M0 1470 C220 1350 430 1510 640 1392 C820 1292 940 1310 1080 1380 L1080 1920 L0 1920 Z" fill="#101b29" opacity="0.46"/>
  <path d="M0 1600 C210 1535 395 1648 640 1586 C828 1538 930 1530 1080 1584 L1080 1920 L0 1920 Z" fill="#172235" opacity="0.72"/>

  <g opacity="0.48">
    <path d="M120 1225 L164 1138 L202 1225 Z" fill="#f4d58d"/>
    <rect x="159" y="1130" width="10" height="120" fill="#f4d58d"/>
    <path d="M875 1115 L912 1028 L948 1115 Z" fill="#f4d58d"/>
    <rect x="907" y="1023" width="9" height="118" fill="#f4d58d"/>
  </g>

  ${motif}

  <rect x="72" y="82" width="936" height="82" rx="18" fill="#ffffff" opacity="0.10"/>
  <text x="112" y="136" font-family="Microsoft YaHei, SimHei, sans-serif" font-size="31" font-weight="800" fill="#fff6df" opacity="0.94">${escapeXml(script.person)}</text>
  <text x="960" y="136" text-anchor="end" font-family="Microsoft YaHei, SimHei, sans-serif" font-size="25" font-weight="700" fill="#fff6df" opacity="0.72">${escapeXml(indexLabel)}</text>

  <g filter="url(#softShadow)">
    <path d="M116 300 H892 Q932 300 932 340 V940 Q932 980 892 980 H116 Q76 980 76 940 V340 Q76 300 116 300 Z" fill="url(#paper)" opacity="0.96"/>
    <path d="M128 354 H878" stroke="${palette.accent}" stroke-width="8" stroke-linecap="round" opacity="0.72"/>
    <text x="155" y="470" font-family="KaiTi, STKaiti, Microsoft YaHei, serif" font-size="46" font-weight="700" fill="${palette.ink}" opacity="0.62">${escapeXml(script.title)}</text>
    ${renderTextLines(titleLines, 150, 620, 86, 106, palette.ink, 780, 900)}
    ${renderTextLines(subtitleLines, 155, 835, 42, 58, "#5d4b35", 740, 700)}
  </g>

  <g filter="url(#softShadow)">
    <rect x="76" y="1265" width="928" height="342" rx="28" fill="#070b12" opacity="0.72"/>
    <rect x="112" y="1305" width="118" height="8" rx="4" fill="${palette.accent}"/>
    ${renderTextLines(subtitleCueLines, 116, 1392, 53, 73, "#fff8e8", 848, 900)}
  </g>

  <text x="540" y="1778" text-anchor="middle" font-family="Microsoft YaHei, SimHei, sans-serif" font-size="27" font-weight="700" fill="#fff6df" opacity="0.78">${escapeXml(scene.visualPrompt || "历史人物讲解")}</text>
</svg>`;
}

function getPalette(index: number) {
  const palettes = [
    { bg1: "#17263a", bg2: "#5d2f42", bg3: "#0d1320", accent: "#c9933e", ink: "#2d2116" },
    { bg1: "#17343c", bg2: "#6e342f", bg3: "#101922", accent: "#d7a653", ink: "#2f2418" },
    { bg1: "#202a4a", bg2: "#744327", bg3: "#121521", accent: "#cf8757", ink: "#302112" },
    { bg1: "#302841", bg2: "#24615c", bg3: "#101722", accent: "#d6bc6d", ink: "#2c2113" }
  ];
  return palettes[(index - 1) % palettes.length];
}

function getMotif(person: string, scene: Scene): string {
  const common = `
  <g opacity="0.54">
    <path d="M720 1040 C790 1000 830 970 900 1000 C840 1010 790 1040 720 1040 Z" fill="#f4d58d"/>
    <path d="M710 1055 C785 1030 850 1030 925 1060" stroke="#f4d58d" stroke-width="5" fill="none" stroke-linecap="round"/>
  </g>`;

  if (person.includes("李白")) {
    return `
  <g opacity="0.88">
    <path d="M295 1135 C326 1055 392 1038 425 1135" fill="#111827"/>
    <rect x="342" y="1132" width="34" height="128" rx="17" fill="#111827"/>
    <path d="M310 1258 C370 1225 430 1235 482 1298" stroke="#111827" stroke-width="30" fill="none" stroke-linecap="round"/>
    <path d="M420 1185 C475 1165 520 1125 565 1064" stroke="#f5d38a" stroke-width="14" fill="none" stroke-linecap="round"/>
    <circle cx="575" cy="1048" r="18" fill="#f5d38a"/>
    <path d="M603 1039 C638 1031 657 1046 670 1072" stroke="#f5d38a" stroke-width="7" fill="none" stroke-linecap="round"/>
  </g>
  <text x="790" y="825" font-family="KaiTi, STKaiti, serif" font-size="126" fill="#fff6df" opacity="0.16" transform="rotate(8 790 825)">月</text>
  <text x="825" y="975" font-family="KaiTi, STKaiti, serif" font-size="88" fill="#fff6df" opacity="0.13" transform="rotate(8 825 975)">酒</text>
  ${common}`;
  }

  if (scene.layout === "timeline") {
    return `
  <path d="M168 1100 C300 1050 430 1070 540 1015 C650 960 770 985 900 920" stroke="#f4d58d" stroke-width="7" fill="none" opacity="0.46"/>
  <circle cx="168" cy="1100" r="13" fill="#f4d58d" opacity="0.72"/>
  <circle cx="540" cy="1015" r="13" fill="#f4d58d" opacity="0.72"/>
  <circle cx="900" cy="920" r="13" fill="#f4d58d" opacity="0.72"/>`;
  }

  return common;
}

function renderTextLines(
  lines: string[],
  x: number,
  y: number,
  fontSize: number,
  lineHeight: number,
  fill: string,
  width: number,
  weight: number,
  fontFamily = "Microsoft YaHei, SimHei, sans-serif"
): string {
  return lines.map((line, index) => {
    const dy = y + index * lineHeight;
    return `<text x="${x}" y="${dy}" font-family="${fontFamily}" font-size="${fontSize}" font-weight="${weight}" fill="${fill}" textLength="${estimateTextLength(line, fontSize, width)}" lengthAdjust="spacingAndGlyphs">${escapeXml(line)}</text>`;
  }).join("\n");
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const chars = Array.from(text.replace(/\s+/g, " ").trim());
  const lines: string[] = [];
  let current = "";

  for (const char of chars) {
    current += char;
    if (Array.from(current).length >= maxChars || /[。！？!?，,：:；;]/u.test(char)) {
      lines.push(current.trim());
      current = "";
      if (lines.length === maxLines) {
        break;
      }
    }
  }

  if (current.trim() && lines.length < maxLines) {
    lines.push(current.trim());
  }

  if (lines.length === 0) {
    lines.push(text);
  }

  return lines;
}

function estimateTextLength(text: string, fontSize: number, maxWidth: number): number {
  const estimated = Array.from(text).length * fontSize * 0.92;
  return Math.min(maxWidth, Math.max(80, estimated));
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
