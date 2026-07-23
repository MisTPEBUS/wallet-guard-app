interface ReportCardProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

export function ReportCard({
  title,
  description,
  children,
}: ReportCardProps) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 md:p-5">
      <header>
        <h2 className="text-card-title font-semibold tabular-nums">{title}</h2>
        <p className="mt-1 text-xs tabular-nums text-text-assistive">
          {description}
        </p>
      </header>
      <div className="mt-5">{children}</div>
    </section>
  );
}
