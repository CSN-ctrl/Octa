import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { HelpCircle } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { PUBLIC_FAQ_ITEMS } from "@/lib/faq-content";

export default function FAQ() {
  return (
    <PageShell
      icon={HelpCircle}
      title="Frequently Asked Questions"
      description="Formal guidance for Early Access operations, reservations, access controls, and policy references."
      maxWidthClass="max-w-3xl"
    >
      <h2 className="sr-only">Platform guidance topics</h2>
      <div className="space-y-4">
        {PUBLIC_FAQ_ITEMS.map((item) => (
          <Card key={item.question} variant="elevated" className="border-primary/15">
            <CardHeader className="pb-2">
              <h3 className="text-lg font-semibold leading-snug">{item.question}</h3>
              <CardDescription className="text-xs uppercase tracking-wider">Platform guidance</CardDescription>
            </CardHeader>
            <CardContent className="app-prose pt-0">{item.answer}</CardContent>
          </Card>
        ))}
      </div>
    </PageShell>
  );
}