export type Section = "finance" | "career" | "travel" | "wellness" | "growth" | "goals" | "vision" | "notes" | "love" | "home" | "health" | "daily";
export type Hotspot = { id: string; label: string; x: number; y: number; w: number; h: number; section: Section; kind: "aspiration" | "object" };
export type CoverConfig = { title: string; year: string; locked: boolean; hotspots: Hotspot[]; portrait?: string };

// Coordinates are % of the cover artwork (552x519 placeholder crop). Re-measure when the full-res art arrives.
const a = (id: string, label: string, x: number, y: number, w: number, section: Section): Hotspot =>
  ({ id, label, x, y, w, h: 4.8, section, kind: "aspiration" });
const o = (id: string, label: string, x: number, y: number, w: number, h: number, section: Section): Hotspot =>
  ({ id, label, x, y, w, h, section, kind: "object" });

export const DEFAULT_COVER: CoverConfig = {
  title: "manifesting in", year: "2027", locked: false,
  hotspots: [
    a("peaceful", "peaceful life", 11, 15, 17, "wellness"), a("friendship", "true friendship", 8, 20.5, 19, "love"),
    a("drama", "no drama", 10, 25.5, 14, "growth"), a("money", "enough money", 9, 30.5, 18, "finance"),
    a("routine", "dream routine", 17, 36.5, 17, "daily"), a("freedom", "financial freedom", 6, 42.5, 21, "finance"),
    a("body", "healthy body", 11, 47.5, 20, "health"), a("skin", "clear skin", 12, 54, 14, "wellness"),
    a("confidence", "confidence", 14, 59, 15, "growth"),
    a("motivation", "motivation", 69, 21.5, 15, "growth"), a("success", "success", 71, 26.5, 12, "career"),
    a("growth", "growth", 72, 31, 10, "growth"), a("glowup", "glow up", 72, 35.5, 11, "wellness"),
    a("happiness", "happiness", 70, 40, 15, "wellness"), a("vacations", "vacations", 71, 44.5, 15, "travel"),
    a("healing", "healing", 72, 49.5, 12, "wellness"), a("selfcare", "self care", 71, 54, 13, "wellness"),
    a("selflove", "self love", 71, 58, 13, "wellness"), a("dreamjob", "dream job", 71, 62.2, 14, "career"),
    o("goals", "2027 Goals notebook", 39, 76, 20, 17, "goals"),
    o("vision", "Dream Life vision board", 62, 62, 25, 28, "vision"),
    o("notes", "Notes notebook", 46, 91, 16, 9, "notes"),
    o("passport", "Passport — travel scrapbook", 23.5, 76, 15, 12, "travel"),
    o("year", "Edit year", 63, 6, 33, 14, "goals"),
  ],
};
