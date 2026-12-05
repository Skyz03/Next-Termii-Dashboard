"use client";

import { LoaderCircleIcon, SparklesIcon } from "lucide-react";
import { useState, useTransition } from "react";

import { SMS_MAX_CHARS } from "@/core/lib/domain";
import { cn } from "@/core/lib/utils";
import { Badge } from "@/core/ui/badge";
import { Button } from "@/core/ui/button";
import { Card, CardContent } from "@/core/ui/card";
import { Textarea } from "@/core/ui/textarea";

import { retriage } from "../actions";
import { formatDuration, type QueueItem } from "../queue";
import { ApproveButton } from "./ApproveButton";
import { TriageTags, URGENCY_STYLES } from "./TriageTags";

/** A request this young that is still `new` is assumed to be mid-triage (the inbound pipeline is running). */
const TRIAGE_GRACE_MS = 60_000;

export function RequestCard({ item, now, isNew = false }: { item: QueueItem; now: number; isNew?: boolean }) {
  const [reply, setReply] = useState(item.draft_reply ?? "");
  const [edited, setEdited] = useState(false);

  // Keep the textarea in sync when a fresh AI draft arrives, unless the officer is editing.
  const [seenDraft, setSeenDraft] = useState(item.draft_reply);
  if (item.draft_reply !== seenDraft) {
    setSeenDraft(item.draft_reply);
    if (!edited) setReply(item.draft_reply ?? "");
  }

  const triaged = item.status === "ai_drafted";
  const triaging = !triaged && isNew && now - Date.parse(item.created_at) < TRIAGE_GRACE_MS;
  const over = reply.length > SMS_MAX_CHARS;

  return (
    <Card
      className={cn(
        "border-l-4",
        item.urgency ? URGENCY_STYLES[item.urgency].border : "border-l-sky-400",
        item.needs_review && "ring-1 ring-amber-400",
        isNew && "animate-in fade-in slide-in-from-top-2 duration-500 ring-2 ring-sky-400",
      )}
    >
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 font-medium">
              {item.farmer.name}
              {isNew && <Badge className="bg-sky-500 text-white">New</Badge>}
            </p>
            <p className="font-mono text-xs text-muted-foreground">{item.farmer.phone}</p>
          </div>
          <p className="shrink-0 text-xs text-muted-foreground" suppressHydrationWarning>
            waiting {formatDuration(now - Date.parse(item.created_at))}
          </p>
        </div>

        <blockquote className="border-l-2 pl-3 text-sm italic">{item.raw_text}</blockquote>

        {triaged ? (
          <>
            <TriageTags {...item} />
            <p className="text-sm">
              <span className="text-xs font-medium text-muted-foreground uppercase">Summary </span>
              {item.summary_en}
            </p>
            <div className="space-y-1">
              <label htmlFor={`reply-${item.id}`} className="text-xs font-medium text-muted-foreground uppercase">
                Draft reply {edited && "(edited)"}
              </label>
              <Textarea
                id={`reply-${item.id}`}
                rows={3}
                value={reply}
                onChange={(e) => {
                  setReply(e.target.value);
                  setEdited(true);
                }}
                aria-invalid={over}
              />
              <p className={cn("text-right text-xs", over ? "text-destructive" : "text-muted-foreground")}>
                {reply.length}/{SMS_MAX_CHARS}
              </p>
            </div>
            <ApproveButton requestId={item.id} reply={reply} phone={item.farmer.phone} />
          </>
        ) : triaging ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircleIcon className="size-4 animate-spin" />
            AI is tagging, translating and drafting a reply…
          </p>
        ) : (
          <UntriagedActions requestId={item.id} />
        )}
      </CardContent>
    </Card>
  );
}

function UntriagedActions({ requestId }: { requestId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-3">
      <Button
        variant="outline"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const r = await retriage(requestId);
            setError(r.ok ? null : r.message);
          })
        }
      >
        <SparklesIcon />
        {pending ? "AI is reading…" : "Run AI triage"}
      </Button>
      <p className="text-sm text-muted-foreground">{error ?? "Not triaged yet"}</p>
    </div>
  );
}
