const chipStyles: Record<string, string> = {
  concert: 'bg-rose-100 text-rose-700',
  conference: 'bg-sky-100 text-sky-700',
  sports: 'bg-emerald-100 text-emerald-700',
  theatre: 'bg-amber-100 text-amber-700',
};

const stripStyles: Record<string, string> = {
  concert: 'bg-gradient-to-r from-rose-400 to-rose-500',
  conference: 'bg-gradient-to-r from-sky-400 to-sky-500',
  sports: 'bg-gradient-to-r from-emerald-400 to-emerald-500',
  theatre: 'bg-gradient-to-r from-amber-400 to-amber-500',
};

export function chipStyle(category: string): string {
  return chipStyles[category.toLowerCase()] ?? 'bg-slate-100 text-slate-600';
}

export function stripStyle(category: string): string {
  return stripStyles[category.toLowerCase()] ?? 'bg-gradient-to-r from-indigo-400 to-indigo-500';
}

export function CategoryChip({ category }: { category: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${chipStyle(
        category,
      )}`}
    >
      {category}
    </span>
  );
}
