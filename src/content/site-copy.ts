import type { PublicPortfolio } from './portfolio.ts';

export const defaultSiteCopy = {
  "seo": {
    "title": "Between Frames — Personal Digital Art Gallery",
    "description": "Between Frames — An archive of imagination, light, and memory. Personal interactive digital art gallery of AI illustrations and photography."
  },
  "header": {
    "wordmark": "BETWEEN FRAMES",
    "label": "Spatial Exhibition"
  },
  "nav": {
    "entrance": "Entrance",
    "atrium": "Atrium Hall",
    "ai-art": "Wing I · AI Art",
    "photography": "Wing II · Photography",
    "about": "Curator · About"
  },
  "footerNav": {
    "entrance": "01 · Entrance",
    "atrium": "02 · Atrium Hall",
    "ai-art": "03 · Wing I (AI Art)",
    "photography": "04 · Wing II (Photography)",
    "about": "05 · Curator Pavilion"
  },
  "visible": {
    "atrium": true,
    "ai-art": true,
    "photography": true,
    "about": true
  },
  "footer": {
    "returnTop": "↑ Return to Entrance",
    "subtitle": "Personal Digital Art Museum",
    "materials": "Warm Cream Limestone · Mist Blue Glass · Tactile Pearl Frames"
  },
  "entrance": {
    "eyebrow": "PRIVATE DIGITAL ART MUSEUM · EDITION I",
    "titleFirst": "Between",
    "titleSecond": "Frames",
    "titleChinese": "光影与画框之间",
    "lead": "An archive of imagination, light, and memory.",
    "intro": "一座融合晨雾建筑空间与触感器物的私人数字艺术馆。在这里，NovelAI 构建的浮光幻境与个人纪实摄影陈列于奶油白展墙、雾蓝天光穹顶与珍珠白立体画框之间，让每一次驻足与凝视都成为安静的空间漫游。",
    "enter": "Enter Gallery",
    "ai": "AI Art · NovelAI",
    "photo": "Photography",
    "scroll": "Scroll to Explore · 向下步入中央展厅",
    "scrollNote": "ATRIUM HALL ↓ · SPATIAL DEPTH TRANSITION"
  },
  "atrium": {
    "eyebrow": "ROOM 02 · THE CENTRAL GLASS ATRIUM",
    "title": "Two Curated Wings of Light & Stillness",
    "intro": "步入雾蓝天光与奶油白拱廊交汇的中央分流展厅。在这里，空间向左右两翼延展：左翼呈献 NovelAI 幻境插画沙龙，右翼通往克制留白的个人纪实与光影摄影长廊。",
    "aiSubtitle": "Asymmetric Salon Matrix · 幻境插画馆",
    "aiTitle": "AI Art — Ethereal Architecture & Light",
    "aiIntro": "以非对称沙龙画框矩阵陈列 NovelAI 生成作品。通过紧凑珍珠白内衬、悬停微倾角与银蓝环境色晕，展现超现实建筑与晨光静物的呼吸感。",
    "aiEnter": "Enter AI Art Wing",
    "photoSubtitle": "Editorial Collector Corridor · 光影摄影廊",
    "photoTitle": "Photography — Quiet Horizon & Stone",
    "photoIntro": "采用加宽象牙白典藏卡纸与充裕留白，构建杂志式横向浏览长廊。记录破晓水境、建筑几何切光与静谧的自然时刻。",
    "photoEnter": "Enter Photography Wing"
  },
  "ai": {
    "eyebrow": "ROOM 03 · WING I",
    "tag": "NOVELAI LATENT ARCHIVE · ASYMMETRIC SALON",
    "title": "Salon of Imagined Realms",
    "subtitle": "AI Art · NovelAI 幻想插画展翼 — 雾蓝天光下的非对称沙龙陈列",
    "intro": "Every synthesis plate is suspended in a 12-column golden-ratio salon matrix with pearl-white passepartout framing and ambient color bleed. Hover on desktop to inspect morning glaze refraction, or filter by canvas proportion.",
    "nextTitle": "ARCHITECTURAL PASSAGE · NEXT EXHIBITION WING",
    "nextIntro": "Continue from latent light studies into the horizontal collector corridor of optical photography.",
    "next": "Enter Wing II · Photography Corridor"
  },
  "photography": {
    "eyebrow": "ROOM 04 · WING II",
    "tag": "OPTICAL ARCHIVE · HORIZONTAL COLLECTOR CORRIDOR",
    "title": "Corridor of Captured Light",
    "subtitle": "Photography · 个人摄影长廊 — 宽幅典藏卡纸与水平空间漫游",
    "intro": "Framed in generous warm-ivory collector passepartout with pale-gold inner bevels. Scroll vertically on desktop to glide along the horizontal light corridor, or swipe horizontally on mobile and touch devices with precision frame snapping."
  },
  "about": {
    "eyebrow": "ROOM 05 · CURATOR PAVILION",
    "tag": "PERSONAL EXPRESSION & ARCHIVE STATEMENT",
    "title": "Curator & Creative Space",
    "aiTitle": "Latent Light & Atmospheric Prompt Craft",
    "aiIntro": "Exploring how structured linguistic cues, color temperature harmonies, and quiet architectural framing shape poetic scenes beyond literal depiction.",
    "photoTitle": "Observed Geometry & Temporal Stillness",
    "photoIntro": "Capturing unscripted morning mist, architectural thresholds, and natural tonal transitions that ground the digital gallery in physical perception.",
    "interests": "Creative Focus & Curatorial Interests",
    "craft": "Exhibition Craft & Technical Architecture",
    "craftHint": "BUILT AS AN INTERACTIVE DIGITAL MUSEUM",
    "labEyebrow": "PHASE 2 ARCHITECTURAL HORIZON · ROOM 06 PREVIEW",
    "labTitle": "Creative Lab — WebGL Shaders & 3D Spatial Camera Choreography",
    "labIntro": "While v1.0 focuses on tactile pearl-white frames, dual-sided archive cards, and GSAP Flip transitions, Room 06 is reserved for upcoming custom GLSL refraction shaders and interactive 3D atrium lighting studies.",
    "aiJump": "↑ Wing I · AI Art",
    "photoJump": "↑ Wing II · Photography",
    "atelier": "Inspect Design System Atelier →"
  }
};

export type SiteCopy = typeof defaultSiteCopy;
export const galleryZones = ['entrance', 'atrium', 'ai-art', 'photography', 'about'] as const;
export const siteZones = ['entrance', 'atrium', 'ai-art', 'photography', 'projects', 'experience', 'about'] as const;
export type SiteZone = (typeof siteZones)[number];
export function isSiteZone(value: string): value is SiteZone {
  return siteZones.some((zone) => zone === value);
}
const portfolioLinks = {
  projects: { label: 'Projects', footerLabel: 'Projects' },
  experience: { label: 'Experience', footerLabel: 'Experience & Recognition' },
};
export function siteZoneVisible(site: SiteCopy, zone: SiteZone, portfolio?: PublicPortfolio) {
  if (zone === 'projects') return Boolean(portfolio?.projects.length);
  if (zone === 'experience') return Boolean(portfolio?.experiences.length);
  return zone === 'entrance' || site.visible[zone];
}
export function siteAnchor(site: SiteCopy, hash: string, portfolio?: PublicPortfolio) {
  const zone = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!isSiteZone(zone)) return undefined;
  return siteZoneVisible(site, zone, portfolio) ? zone : 'entrance';
}
export function siteLinks(site: SiteCopy, portfolio?: PublicPortfolio) {
  return siteZones.filter((id) => siteZoneVisible(site, id, portfolio)).map((id) => ({
    id, ...(id === 'projects' || id === 'experience'
      ? portfolioLinks[id]
      : { label: site.nav[id], footerLabel: site.footerNav[id] }),
  }));
}
