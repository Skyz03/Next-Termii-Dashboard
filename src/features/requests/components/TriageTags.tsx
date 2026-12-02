import { LANGUAGES, type Urgency } from "@/core/lib/domain";
import type { Request } from "@/core/lib/supabase/types";
import { cn } from "@/core/lib/utils";
import { Badge } from "@/core/ui/badge";

export const URGENCY_STYLES: Record<Urgency, { badge: string; border: string }> = {
  high: { badge: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200", border: "border-l-red-500" },
  medium: { badge: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200", border: "border-l-amber-500" },
  low: { badge: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200", border: "border-l-slate-400" },
};

type Props = Pick<Request, "category" | "urgency" | "language" | "confidence" | "needs_review">;

/** AI-produced tags. Renders nothing for an untriaged request. */
export function TriageTags({ category, urgency, language, confidence, needs_review }: Props) {
  if (!category || !urgency) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      <Badge className={cn("capitalize", URGENCY_STYLES[urgency].badge)}>{urgency} urgency</Badge>
      <Badge variant="secondary" className="capitalize">
        {category}
      </Badge>
      {language && <Badge variant="outline">{LANGUAGES[language as keyof typeof LANGUAGES] ?? language}</Badge>}
      {confidence !== null && <Badge variant="outline">AI {Math.round(confidence * 100)}%</Badge>}
      {needs_review && <Badge className="bg-amber-500 text-white">Needs review</Badge>}
    </div>
  );
}
