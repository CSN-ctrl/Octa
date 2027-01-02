import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield } from "lucide-react";
import { PageShell } from "@/components/PageShell";

export default function Privacy() {
  const sections = [
    {
      title: "1. Scope",
      body: "This Privacy Policy explains how we (Sarakt / Chaos Star Universe) collect, use, store, and protect personal and operational information.",
    },
    {
      title: "2. What We Process and Why",
      body: "We process data to run your account, checkout, eligibility checks for activation, security and support.",
    },
    {
      title: "3. Categories of Data Collected",
      body: "Data categories may include account identifiers, wallet-linked metadata, session and device usage signals, checkout records, and support communications.",
    },
    {
      title: "4. Purpose of Processing",
      body: "We process data to provide services, maintain account security, prevent abuse, fulfill legal and compliance obligations, and improve platform reliability.",
    },
    {
      title: "5. Blockchain and On-Chain Records",
      body: "Wave 1 collectible transactions are recorded on Base. Public chain data may be visible to anyone. We link wallet addresses to accounts where you connect a wallet.",
    },
    {
      title: "6. Data Sharing and Processors",
      body: "Data may be shared with authorized infrastructure and service providers that support hosting, security, analytics, and customer support under contractual safeguards.",
    },
    {
      title: "7. Data Retention",
      body: "Data is retained only for as long as necessary to satisfy operational, legal, security, and compliance requirements.",
    },
    {
      title: "8. User Rights",
      body: "Where applicable law permits, users may request access, correction, or deletion of personal data, subject to lawful exceptions and service integrity requirements.",
    },
    {
      title: "9. Security Commitments",
      body: "We apply technical and organizational safeguards designed to reduce unauthorized access, misuse, or data loss risks.",
    },
    {
      title: "10. Security Reminder",
      body: "Sarakt support will never ask for private keys or seed phrases.",
    },
    {
      title: "11. Contact and Your Rights",
      body: null as string | null,
    },
  ];

  return (
    <PageShell
      icon={Shield}
      title="Privacy Policy"
      description="Privacy disclosures for Wave 1 collectibles on Sarakt and Chaos Star Universe accounts."
    >
      <Card variant="elevated" className="border-primary/15">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg font-semibold">Policy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 app-prose">
          {sections.map((section) => (
            <div key={section.title} className="space-y-2 border-b border-border/40 pb-5 last:border-0 last:pb-0">
              <p className="font-medium text-foreground text-sm">{section.title}</p>
              {section.title === "11. Contact and Your Rights" ? (
                <div className="space-y-3 text-sm">
                  <p className="font-medium text-foreground">Contact and your rights</p>
                  <p>
                    For any question about your personal data, or to use your rights under the GDPR (access,
                    correction, deletion, restriction, objection, data portability and withdrawal of consent),
                    email <strong>support@sarakt.com</strong> with the subject &quot;Privacy request&quot;. We reply
                    within one month. You may also complain to your local data protection authority; in Bulgaria
                    this is the Commission for Personal Data Protection (
                    <a
                      href="https://www.cpdp.bg"
                      className="text-[#d0a2ea] underline underline-offset-4 hover:text-[#e8e3ee]"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      cpdp.bg
                    </a>
                    ).
                  </p>
                </div>
              ) : (
                <p>{section.body}</p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </PageShell>
  );
}