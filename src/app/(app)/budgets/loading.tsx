import { Skeleton } from "@/components/ui/skeleton";

export default function BudgetsLoading() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 md:px-8">
      <div className="flex justify-between gap-4">
        <Skeleton className="h-10 w-44" />
        <Skeleton className="h-11 w-44" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-44 w-full rounded-xl" />
        ))}
      </div>
    </main>
  );
}
