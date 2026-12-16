// Project icon tile (32px, radius 8) with an industry glyph picked from the project name.
import {
  Coffee,
  Croissant,
  Flower2,
  HeartPulse,
  PawPrint,
  Store,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

type TileStyle = { Icon: LucideIcon; bg: string; fg: string };

// Colours from the project picker export (tile fill + glyph colour)
const TILES: Record<string, TileStyle> = {
  bakery: { Icon: Croissant, bg: "#2C241B", fg: "#E6A962" },
  florist: { Icon: Flower2, bg: "#1B2B23", fg: "#89C491" },
  yoga: { Icon: Sun, bg: "#29261D", fg: "#D9A441" },
  coffee: { Icon: Coffee, bg: "#2A221E", fg: "#C9967A" },
  dental: { Icon: HeartPulse, bg: "#1B282B", fg: "#5CBDED" },
  pets: { Icon: PawPrint, bg: "#2C2025", fg: "#F0699A" },
  store: { Icon: Store, bg: "#262626", fg: "#A1A1A1" },
};

const KEYWORDS: Array<[RegExp, keyof typeof TILES]> = [
  [/bak|crumb|bread|croissant|pastr|cake/i, "bakery"],
  [/flor|flower|bouquet|garden/i, "florist"],
  [/yoga|fitness|gym|studio|pilates/i, "yoga"],
  [/coffee|roast|cafe|tea/i, "coffee"],
  [/dent|clinic|health|medic|care/i, "dental"],
  [/paw|pet|groom|dog|cat|vet/i, "pets"],
];

const ORDER: Array<keyof typeof TILES> = ["bakery", "florist", "yoga", "coffee", "dental", "pets"];

export function getProjectTileStyle(name: string, fallbackIndex = 0): TileStyle {
  const match = KEYWORDS.find(([re]) => re.test(name));
  if (match) return TILES[match[1]]!;
  return TILES[ORDER[fallbackIndex % ORDER.length]!]!;
}

export function ProjectTile({
  name,
  index = 0,
  size = 32,
  className,
}: {
  name: string;
  index?: number;
  size?: number;
  className?: string;
}) {
  const tile = getProjectTileStyle(name, index);
  const Icon = tile.Icon;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[8px] border border-ab-input-line",
        className,
      )}
      style={{ width: size, height: size, backgroundColor: tile.bg, color: tile.fg }}
      aria-hidden="true"
    >
      <Icon style={{ width: size / 2, height: size / 2 }} />
    </span>
  );
}
