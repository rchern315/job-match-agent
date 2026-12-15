export function ScoreBadge({ score }: { score: number }) {
  const tone =
    score >= 85 ? "bg-brand text-white" : score >= 70 ? "bg-brand-soft text-brand" : "bg-stone-100 text-stone-600";
  return (
    <span className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${tone}`}>
      {score}%
    </span>
  );
}
