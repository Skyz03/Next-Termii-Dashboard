"use client";

import { CheckIcon, SendIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { SMS_MAX_CHARS } from "@/core/lib/domain";
import { Button } from "@/core/ui/button";

import { approveAndSend } from "../actions";

export function ApproveButton({ requestId, reply, phone }: { requestId: string; reply: string; phone: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const invalid = !reply.trim() || reply.length > SMS_MAX_CHARS;

  function onClick() {
    setError(null);
    startTransition(async () => {
      const result = await approveAndSend(requestId, reply);
      if (result.ok) {
        setSent(true);
        toast.success(`Simulated SMS sent to ${phone || "farmer"}`, { description: reply });
      } else {
        setError(result.message);
        toast.error(result.message);
      }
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
