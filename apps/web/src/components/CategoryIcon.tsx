import { Signpost, Tag, TreePalm } from 'lucide-react';

/** A street light, in the style of the Lucide icons, which have none. */
function LightPole() {
  return (
    <svg
      width={24}
      height={24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 22h6M8 22V7a4 4 0 0 1 4-4h2" />
      <path d="M14 3h3a4 4 0 0 1 4 4h-7z" />
      <path d="M17.5 11v2M14 10.5l-1 1.5M21 10.5l1 1.5" />
    </svg>
  );
}

/** Categories have no icon of their own, so the three initial ones are known by name (CR-010). */
const ICONS: Record<string, () => React.JSX.Element> = {
  'light poles': LightPole,
  trees: () => <TreePalm />,
  signs: () => <Signpost />,
};

export function CategoryIcon({ nameEn }: { nameEn: string }) {
  const Icon = ICONS[nameEn.trim().toLowerCase()] ?? Tag;
  return (
    <span className="ga-category-icon" aria-hidden="true">
      <Icon />
    </span>
  );
}
