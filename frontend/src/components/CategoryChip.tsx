/* Category inks from the design tokens; unknown categories fall back to
   muted ink so a new backend category never renders unstyled. */
const catInk: Record<string, string> = {
  concert: 'text-concert',
  conference: 'text-conference',
  sports: 'text-sports',
  theatre: 'text-theatre',
};

export function catInkClass(category: string): string {
  return catInk[category.toLowerCase()] ?? 'text-ink-soft';
}

/** Rubber-stamp chip — mono caps, 1.5px border, tinted background. */
export function CategoryChip({ category }: { category: string }) {
  return (
    <span className={`stamp capitalize ${catInkClass(category)}`}>{category}</span>
  );
}
