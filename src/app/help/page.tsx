"use client";

import { ExternalLink, PhoneCall, ShieldCheck, CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const PORTALS = [
  {
    name: "e-Shram Portal",
    url: "https://eshram.gov.in/",
    desc: "National database & UAN card for unorganised workers with accidental insurance coverage.",
  },
  {
    name: "myScheme",
    url: "https://www.myscheme.gov.in/",
    desc: "Discover central and state government welfare schemes matched to your eligibility.",
  },
  {
    name: "MGNREGA",
    url: "https://nrega.nic.in/",
    desc: "Mahatma Gandhi National Rural Employment Guarantee Act portal and wage updates.",
  },
];

export default function HelpPage() {
  const { t } = useApp();

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">{t.safetyTitle}</h1>
        <p className="text-sm text-muted-foreground">
          Essential safety guidance and official public welfare links for daily-wage workers.
        </p>
      </div>

      {/* Emergency 112 */}
      <Card className="border-red-500/30 bg-red-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-400">
            <PhoneCall className="h-5 w-5" />
            {t.emergencyTitle}
          </CardTitle>
          <CardDescription>{t.emergencyDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          <a href="tel:112">
            <Button className="gap-2 bg-red-600 text-white hover:bg-red-700">
              <PhoneCall className="h-4 w-4" />
              Dial 112 Now
            </Button>
          </a>
        </CardContent>
      </Card>

      {/* Rights checklist */}
      <Card className="border-border/80">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <ShieldCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
            Workplace & Wage Safety Checklist
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 text-sm">
          {[
            "Verify employer name, work locality, and working hours before traveling.",
            "Confirm daily wage (₹) upfront — never pay any recruitment or deposit fee.",
            "Request protective gear (gloves, boots, helmet) mentioned in the job listing.",
            "Always mark work complete and confirm payment receipt inside WorkConnect.",
          ].map((rule) => (
            <div
              key={rule}
              className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-muted/30 p-3"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>{rule}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Official Portals */}
      <div className="space-y-3">
        <h2 className="text-xl font-bold">{t.schemesTitle}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {PORTALS.map((portal) => (
            <Card key={portal.name} className="flex flex-col justify-between border-border/80">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{portal.name}</CardTitle>
                <CardDescription className="text-xs">{portal.desc}</CardDescription>
              </CardHeader>
              <CardContent>
                <a href={portal.url} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" className="w-full gap-1.5">
                    Visit Official Site
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </a>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Check eligibility on official government portals directly. WorkConnect does not enroll users or charge for government schemes.
        </p>
      </div>
    </div>
  );
}
