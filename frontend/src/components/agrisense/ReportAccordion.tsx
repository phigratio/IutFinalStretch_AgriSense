import type { ReactNode } from "react";
import { ChevronDownIcon } from "../../icons/index.js";

interface ReportAccordionProps {
  title: string;
  summary: string;
  description?: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

export default function ReportAccordion({ title, summary, description, children, defaultOpen = false }: ReportAccordionProps) {
  return (
    <details open={defaultOpen || undefined} className="group rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 outline-2 outline-offset-2 outline-transparent focus-visible:outline-brand-500 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block text-sm font-bold text-gray-900 dark:text-white">{title}</span>
          {description && <span className="mt-0.5 block truncate text-xs text-gray-500 dark:text-gray-400">{description}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span className="whitespace-nowrap rounded-md bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-700 dark:bg-white/[0.06] dark:text-gray-200">{summary}</span>
          <ChevronDownIcon className="text-gray-500 transition-transform duration-200 group-open:rotate-180" width={18} height={18} aria-hidden="true" />
        </span>
      </summary>
      <div className="border-t border-gray-200 p-4 dark:border-gray-800">{children}</div>
    </details>
  );
}
