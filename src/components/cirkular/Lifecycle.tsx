import { ArrowRight, Handshake, Home, KeyRound, Recycle, Wrench } from "lucide-react";

const STAGES = [
  { icon: Handshake, title: "Buy-back", text: "IKEA buys back furniture customers no longer need." },
  { icon: Wrench, title: "Refurbish", text: "Each piece is cleaned, repaired and quality-checked." },
  { icon: Home, title: "Rent", text: "You rent it monthly, delivered pre-assembled." },
  { icon: KeyRound, title: "Own or Return", text: "Keep paying to own it, or hand it back after your commitment." },
  { icon: Recycle, title: "Reuse", text: "Returned furniture is refreshed and rented again." },
];

export function Lifecycle() {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {STAGES.map((stage, i) => (
        <li key={stage.title} className="relative bg-background p-5">
          <div className="flex items-center justify-between">
            <span className="flex size-12 items-center justify-center rounded-full bg-brand-yellow text-brand-yellow-foreground">
              <stage.icon className="size-6" />
            </span>
            {i < STAGES.length - 1 && (
              <ArrowRight className="size-5 text-primary" aria-hidden="true" />
            )}
          </div>
          <p className="mt-4 text-xs font-bold text-muted-foreground">Step {i + 1}</p>
          <h3 className="text-lg font-bold">{stage.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{stage.text}</p>
        </li>
      ))}
    </ol>
  );
}
