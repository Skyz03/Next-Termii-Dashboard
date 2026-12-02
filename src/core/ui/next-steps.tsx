import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/core/ui/card";

const ROADMAP = [
  { title: "Proactive alerts", body: "Spot pest outbreaks across regions from incoming requests and warn nearby farmers before they ask." },
  { title: "Agent workflows", body: "Route cases to partner NGOs, schedule follow-ups, and close the loop automatically, with an officer approving each step." },
  { title: "Evaluation", body: "Measure triage accuracy, translation quality and farmer outcomes against officer-labelled samples." },
];

const OUT_OF_SCOPE = [
  "Real SMS sending through a gateway",
  "Multi-role auth and officer accounts",
  "NGO and admin portals",
  "Production hardening (rate limits, audit log, monitoring)",
];

export function NextSteps() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Next steps</CardTitle>
        <CardDescription>Where this goes after the MVP</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <ul className="space-y-3">
          {ROADMAP.map((r) => (
            <li key={r.title}>
              <p className="font-medium">{r.title}</p>
              <p className="text-muted-foreground">{r.body}</p>
            </li>
          ))}
        </ul>
        <div>
          <p className="mb-1 text-xs font-medium text-muted-foreground uppercase">Not built in this demo</p>
          <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
            {OUT_OF_SCOPE.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
