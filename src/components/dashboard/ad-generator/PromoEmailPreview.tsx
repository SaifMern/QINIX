import { Mail, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

interface PromoEmailVariant {
  subject: string;
  preheader: string;
  headline: string;
  body: string;
  bullets?: string[];
  cta_text: string;
  cta_url_placeholder: string;
  footer_compliance_line: string;
  secondary_cta_text?: string;
  secondary_cta_url_placeholder?: string;
}

const CharCount = ({ text, max }: { text: string; max: number }) => {
  const isOver = text.length > max;
  return (
    <span className={`text-xs ${isOver ? "text-destructive font-medium" : "text-muted-foreground"}`}>
      {text.length}/{max}
    </span>
  );
};

const WordCount = ({ text, min, max }: { text: string; min: number; max: number }) => {
  const count = text.trim().split(/\s+/).filter(Boolean).length;
  const isOutOfRange = count < min || count > max;
  return (
    <span className={`text-xs ${isOutOfRange ? "text-destructive font-medium" : "text-muted-foreground"}`}>
      {count} words ({min}–{max})
    </span>
  );
};

export const PromoEmailPreview = ({ variant }: { variant: PromoEmailVariant }) => {
  return (
    <div className="space-y-0 rounded-lg border border-border overflow-hidden">
      {/* Email header area */}
      <div className="bg-muted/30 px-4 py-3 space-y-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Mail className="w-3.5 h-3.5" />
          <span className="uppercase tracking-wider font-medium">Email Preview</span>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">SUBJECT</p>
            <CharCount text={variant.subject} max={50} />
          </div>
          <p className="text-sm font-semibold">{variant.subject}</p>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">PREHEADER</p>
            <CharCount text={variant.preheader} max={90} />
          </div>
          <p className="text-xs text-muted-foreground italic">{variant.preheader}</p>
        </div>
      </div>

      <Separator />

      {/* Email body */}
      <div className="px-4 py-4 space-y-4">
        {/* Headline */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">HEADLINE</p>
            <CharCount text={variant.headline} max={45} />
          </div>
          <p className="text-lg font-bold">{variant.headline}</p>
        </div>

        {/* Body */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">BODY</p>
            <WordCount text={variant.body} min={80} max={180} />
          </div>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{variant.body}</p>
        </div>

        {/* Bullets */}
        {variant.bullets && variant.bullets.length > 0 && (
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
              KEY POINTS ({variant.bullets.length})
            </p>
            <ul className="space-y-1.5">
              {variant.bullets.map((bullet, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="text-primary mt-0.5">•</span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* CTA */}
        <div className="pt-2 space-y-2">
          <Button className="w-full pointer-events-none" size="lg">
            {variant.cta_text}
          </Button>
          <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-1">
            <ExternalLink className="w-3 h-3" />
            {variant.cta_url_placeholder}
          </p>
        </div>

        {/* Secondary CTA */}
        {variant.secondary_cta_text && (
          <div className="space-y-1">
            <Button variant="outline" className="w-full pointer-events-none" size="sm">
              {variant.secondary_cta_text}
            </Button>
            {variant.secondary_cta_url_placeholder && (
              <p className="text-xs text-muted-foreground text-center flex items-center justify-center gap-1">
                <ExternalLink className="w-3 h-3" />
                {variant.secondary_cta_url_placeholder}
              </p>
            )}
          </div>
        )}
      </div>

      <Separator />

      {/* Footer compliance */}
      <div className="bg-muted/20 px-4 py-3">
        <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">COMPLIANCE FOOTER</p>
        <p className="text-xs text-muted-foreground leading-relaxed">{variant.footer_compliance_line}</p>
      </div>
    </div>
  );
};
