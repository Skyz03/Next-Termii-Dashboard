"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { LANGUAGES, SMS_MAX_CHARS } from "@/core/lib/domain";
import { Badge } from "@/core/ui/badge";
import { Button } from "@/core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/core/ui/card";
import { Label } from "@/core/ui/label";
import { Textarea } from "@/core/ui/textarea";

import { type SimulateState, submitSimulatedSms } from "../actions";

export type FarmerOption = { id: string; name: string; phone: string; language: string; region: string };

// One-click demo messages, keyed by the farmer's profile language.
const SAMPLES: Record<string, string[]> = {
  sw: ["Viwavi jeshi wamevamia shamba langu la mahindi, majani yote yanaliwa! Nifanye nini?", "Mbegu za mahindi zinazostahimili ukame zinapatikana wapi?"],
  ha: ["Tsutsotsi sun cinye ganyen masara ta duka, ina bukatar taimako yau!", "Yaushe zan sa taki na biyu a gonar dawa?"],
  fr: ["Des chenilles mangent mon mil, ça se propage très vite. Que faire ?", "Où acheter des semences d'arachide certifiées ?"],
  en: ["Black pod is spreading on my cocoa farm, half the pods are rotten. Please help!", "help pls"],
};

const initial: SimulateState = { status: "idle" };

export function SimulateForm({ farmers }: { farmers: FarmerOption[] }) {
  const [state, formAction, pending] = useActionState(submitSimulatedSms, initial);
  const [farmerId, setFarmerId] = useState(farmers[0]?.id ?? "");
  const [text, setText] = useState("");

  const farmer = farmers.find((f) => f.id === farmerId);
  const regions = [...new Set(farmers.map((f) => f.region))];

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Incoming SMS</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="farmerId">From farmer</Label>
              <select
                id="farmerId"
                name="farmerId"
                value={farmerId}
                onChange={(e) => setFarmerId(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
              >
                {regions.map((region) => (
                  <optgroup key={region} label={region}>
                    {farmers
                      .filter((f) => f.region === region)
                      .map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} · {LANGUAGES[f.language as keyof typeof LANGUAGES] ?? f.language}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
              {farmer && <p className="font-mono text-xs text-muted-foreground">{farmer.phone}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="text">Message</Label>
              <Textarea
                id="text"
                name="text"
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type what the farmer texted…"
              />
              <div className="flex flex-wrap gap-1.5">
                {(SAMPLES[farmer?.language ?? "en"] ?? SAMPLES.en!).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setText(s)}
                    className="max-w-full truncate rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground hover:bg-muted"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <Button type="submit" disabled={pending || !text.trim()} className="w-full">
              {pending ? "Receiving and triaging…" : "Send SMS"}
            </Button>
            {state.status === "error" && <p className="text-sm text-destructive">{state.message}</p>}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>AI triage</CardTitle>
        </CardHeader>
        <CardContent>
          {state.status !== "done" ? (
            <p className="text-sm text-muted-foreground">
              {pending ? "The AI is reading the message…" : "Send a message to see how the AI tags, translates and drafts a reply."}
            </p>
          ) : state.triageError ? (
            <p className="text-sm text-destructive">
              Request saved, but triage failed: {state.triageError}. It is waiting in the queue untriaged.
            </p>
          ) : (
            <TriageResultView request={state.request} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function TriageResultView({ request: r }: { request: Extract<SimulateState, { status: "done" }>["request"] }) {
  const reply = r.draft_reply ?? "";
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap gap-1.5">
        <Badge variant="secondary">{r.category}</Badge>
        <Badge variant={r.urgency === "high" ? "destructive" : "outline"}>{r.urgency} urgency</Badge>
        <Badge variant="outline">{LANGUAGES[r.language as keyof typeof LANGUAGES] ?? r.language}</Badge>
        <Badge variant="outline">{Math.round((r.confidence ?? 0) * 100)}% confident</Badge>
        {r.needs_review && <Badge className="bg-amber-500 text-white">Needs review</Badge>}
      </div>
      <div>
        <p className="text-xs font-medium text-muted-foreground uppercase">Summary (English)</p>
        <p>{r.summary_en}</p>
      </div>
      <div>
        <p className="text-xs font-medium text-muted-foreground uppercase">Draft reply</p>
        <p className="rounded-lg bg-muted p-3">{reply}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {reply.length}/{SMS_MAX_CHARS} characters · not sent, waiting for officer approval
        </p>
      </div>
      <Button variant="outline" render={<Link href="/after" />}>
        Open officer dashboard
      </Button>
    </div>
  );
}
