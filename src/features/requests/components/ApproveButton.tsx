"use client";

import { CheckIcon, SendIcon } from "lucide-react";
import { useState, useTransition } from "react";

import { SMS_MAX_CHARS } from "@/core/lib/domain";
import { Button } from "@/core/ui/button";

import { approveAndSend } from "../actions";

export function ApproveButton({ requestId, reply }: { requestId: string; reply: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const invalid = !reply.trim() || reply.length > SMS_MAX_CHARS;

  function onClick() {
    setError(null);
    startTransition(async () => {
      const result = await approveAndSend(requestId, reply);
      if (result.ok) setSent(true);
      else setError(result.message);
    });
  }

  return (
    <div className="flex items-center gap-3">
      <Button onClick={onClick} disabled={pending || sent || invalid}>
        {sent ? <CheckIcon /> : <SendIcon />}
        {sent ? "Sent" : pending ? "Sending…" : "Approve & Send"}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
