// All coordinates live in the artwork's own space (2576 × 1449) so overlays stay aligned at any size.
export const LAND = { W: 2576, H: 1449 };
export type Label = { id: string; text: string; x: number; y: number; w: number; h: number; section: string; kind: "aspiration" | "object"; cx1?: number; cx2?: number; custom?: boolean; aria?: string };
const A = (id: string, text: string, x1: number, y1: number, x2: number, y2: number, section: string, cx1?: number, cx2?: number): Label =>
  ({ id, text, x: x1, y: y1, w: x2 - x1, h: y2 - y1, section, kind: "aspiration", cx1, cx2 });
const O = (id: string, aria: string, x1: number, y1: number, x2: number, y2: number, section: string): Label =>
  ({ id, text: "", aria, x: x1, y: y1, w: x2 - x1, h: y2 - y1, section, kind: "object" });

export const DEFAULT_LABELS: Label[] = [
  A("peaceful", "peaceful life", 718, 275, 975, 330, "daily-life"), A("friendship", "true friendship", 678, 352, 945, 405, "love"),
  A("drama", "no drama", 698, 413, 905, 465, "growth"), A("money", "enough money", 678, 475, 915, 528, "finance"),
  A("house", "dream house", 790, 548, 1005, 605, "home"), A("freedom", "financial freedom", 662, 630, 950, 685, "finance"),
  A("body", "healthy body & hair", 685, 692, 963, 780, "wellness", 700, 910), A("skin", "clear skin", 685, 785, 950, 838, "wellness", 690, 862),
  A("confidence", "confidence", 750, 848, 950, 900, "growth", 755, 942),
  A("motivation", "motivation", 1525, 345, 1740, 400, "goals"), A("success", "success", 1565, 408, 1740, 458, "goals"),
  A("growth", "growth", 1590, 468, 1755, 518, "growth"), A("glowup", "glow up", 1612, 530, 1845, 580, "health", 1618, 1795),
  A("happiness", "happiness", 1610, 590, 1810, 640, "love"), A("vacations", "vacations", 1642, 652, 1845, 705, "travel"),
  A("healing", "healing", 1683, 715, 1850, 765, "notes", 1688, 1822), A("selfcare", "self care", 1630, 778, 1820, 830, "wellness", 1634, 1800),
  A("selflove", "self love", 1675, 838, 1910, 890, "love", 1680, 1868), A("dreamjob", "dream job", 1685, 898, 1900, 945, "career"),
  O("goalsbook", "2027 goals notebook", 1105, 1035, 1385, 1300, "goals"), O("visionboard", "Dream Life vision board", 1430, 952, 1965, 1290, "vision-board"),
  O("notesbook", "Notes notebook", 1220, 1310, 1445, 1449, "notes"), O("passport", "Passport and travel scrapbook", 905, 1105, 1100, 1280, "travel"),
  O("cash", "Savings and money", 965, 1255, 1190, 1345, "finance"), O("books", "Reading journal", 300, 1105, 570, 1330, "growth"),
  O("clock", "Daily schedule", 620, 910, 865, 1030, "daily-life"), O("coffee", "Focus room", 1635, 1365, 1840, 1449, "daily-life"),
  O("candle", "Daily reflection", 740, 1085, 850, 1280, "daily-life"),
];
export const OPEN_RECT = { x: 2060, y: 1285, w: 430, h: 100 };
export const FLAMES: [number, number, number][] = [[1012, 880, 1], [791, 1132, 1.15], [2507, 934, .9]];
export const SPARKLES: [number, number][] = [[285, 245], [465, 620], [150, 865], [147, 1135], [1530, 120], [1260, 270], [1740, 370], [2438, 868], [2360, 305], [1180, 1100], [2060, 1130]];
export const TITLE_RECT = { x: 1450, y: 170, w: 480, h: 150 };
export const STEAM = [1745, 1385] as const;
export const SECTION_LABEL: Record<string, string> = {
  "daily-life": "Daily Life", goals: "Goals", "vision-board": "Vision Board", notes: "Notes & Thoughts", finance: "Income Planner", career: "Career & Projects",
  travel: "Bucket List", wellness: "Wellness Journey", health: "Health & Fitness", growth: "Personal Growth", love: "Mood Tracker", home: "Home & Routine",
};
