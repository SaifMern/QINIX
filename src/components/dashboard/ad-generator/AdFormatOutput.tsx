import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, AlertTriangle, Languages, Loader2, History } from "lucide-react";
import type { AdFormatId } from "@/constants/adFormats";
import { PromoEmailPreview } from "./PromoEmailPreview";
import { AdFeedback } from "./AdFeedback";

interface CheckResult {
  id: string;
  name: string;
  passed: boolean;
  reason: string;
}

interface AdVariantBase {
  id: string;
  score: number;
  analysis: string;
  checks: CheckResult[];
  isAutoRejected?: boolean;
  english_translation?: Record<string, any>;
  /** Stable id that groups all versions of this variant across generate / manual edits / resubmits */
  variant_key?: string;
}

interface GoogleRSAVariant extends AdVariantBase {
  format: "google_ads_search_rsa";
  headlines: string[];
  descriptions: string[];
  business_name?: string;
  path1?: string;
  path2?: string;
}

interface MetaFeedVariant extends AdVariantBase {
  format: "meta_feed";
  primary_texts?: string[];
  headlines?: string[];
  /** @deprecated legacy single-value fields, kept for backwards compatibility */
  primary_text?: string;
  /** @deprecated */
  headline?: string;
  description?: string;
}

interface XPostVariant extends AdVariantBase {
  format: "x_post";
  post_text: string;
}

interface PromoEmailVariant extends AdVariantBase {
  format: "promo_email";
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

interface PushNotificationVariant extends AdVariantBase {
  format: "push_notification";
  title: string;
  body: string;
  cta_url_placeholder?: string;
}

interface SMSVariant extends AdVariantBase {
  format: "sms";
  message: string;
  opt_out_text: string;
}

interface DSPDisplayVariant extends AdVariantBase {
  format: "dsp_display";
  title: string;
  description: string;
  advertiser_name?: string;
  cta_text?: string;
  cta_url_placeholder?: string;
}

export type FormattedAdVariant = GoogleRSAVariant | MetaFeedVariant | XPostVariant | PromoEmailVariant | PushNotificationVariant | SMSVariant | DSPDisplayVariant;

interface AdFormatOutputProps {
  variant: FormattedAdVariant;
  index: number;
  onTranslate?: (variant: FormattedAdVariant) => void;
  isTranslating?: boolean;
  organizationId?: string | null;
  creativity?: number;
  contextSummary?: Record<string, unknown> | null;
  onShowHistory?: (variant: FormattedAdVariant) => void;
}

const getScoreColor = (score: number) => {
  if (score >= 90) return "text-success";
  if (score >= 70) return "text-warning";
  return "text-destructive";
};

const CharCount = ({ text, max }: { text: string; max: number }) => {
  const isOver = text.length > max;
  return (
    <span className={`text-xs ${isOver ? "text-destructive font-medium" : "text-muted-foreground"}`}>
      {text.length}/{max}
    </span>
  );
};

export const AdFormatOutput = ({ variant, index, onTranslate, isTranslating, organizationId, creativity, contextSummary, onShowHistory }: AdFormatOutputProps) => {
  const hasTranslation = !!variant.english_translation && Object.keys(variant.english_translation).length > 0;

  const renderFormatContent = () => {
    switch (variant.format) {
      case "google_ads_search_rsa":
        return (
          <div className="space-y-4">
            {(variant.business_name || variant.path1 || variant.path2) && (
              <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
                {variant.business_name && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider">Business Name</span>
                    <CharCount text={variant.business_name} max={25} />
                  </div>
                )}
                {(variant.path1 || variant.path2) && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground uppercase tracking-wider">Paths</span>
                    <span className="text-xs text-primary bg-primary/10 rounded px-2 py-0.5">
                      {variant.path1 || "—"} / {variant.path2 || "—"}
                    </span>
                  </div>
                )}
              </div>
            )}
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
                HEADLINES ({variant.headlines.length})
              </p>
              <div className="space-y-1.5">
                {variant.headlines.map((headline, i) => (
                  <div key={i} className="flex items-center justify-between bg-muted/50 rounded px-3 py-1.5">
                    <span className="text-sm font-medium truncate mr-2">{headline}</span>
                    <CharCount text={headline} max={30} />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
                DESCRIPTIONS ({variant.descriptions.length})
              </p>
              <div className="space-y-1.5">
                {variant.descriptions.map((desc, i) => (
                  <div key={i} className="flex items-start justify-between bg-muted/50 rounded px-3 py-2">
                    <span className="text-sm leading-relaxed mr-2">{desc}</span>
                    <CharCount text={desc} max={90} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        );

      case "meta_feed": {
        const primaryTexts = variant.primary_texts && variant.primary_texts.length > 0
          ? variant.primary_texts
          : (variant.primary_text ? [variant.primary_text] : []);
        const headlines = variant.headlines && variant.headlines.length > 0
          ? variant.headlines
          : (variant.headline ? [variant.headline] : []);
        const isOptimized = (n: number) => n >= 5;
        return (
          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">
                  PRIMARY TEXT ({primaryTexts.length} of 5)
                </p>
                <Badge
                  variant="outline"
                  className={isOptimized(primaryTexts.length)
                    ? "text-xs bg-success/10 text-success border-success/20"
                    : "text-xs bg-warning/10 text-warning border-warning/20"}
                >
                  {isOptimized(primaryTexts.length) ? "Fully optimized" : "Partially optimized"}
                </Badge>
              </div>
              <div className="space-y-1.5">
                {primaryTexts.map((text, i) => (
                  <div key={i} className="flex items-start justify-between bg-muted/50 rounded px-3 py-2">
                    <span className="text-sm leading-relaxed mr-2">{text}</span>
                    <CharCount text={text} max={500} />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">
                  HEADLINE ({headlines.length} of 5)
                </p>
                <Badge
                  variant="outline"
                  className={isOptimized(headlines.length)
                    ? "text-xs bg-success/10 text-success border-success/20"
                    : "text-xs bg-warning/10 text-warning border-warning/20"}
                >
                  {isOptimized(headlines.length) ? "Fully optimized" : "Partially optimized"}
                </Badge>
              </div>
              <div className="space-y-1.5">
                {headlines.map((headline, i) => (
                  <div key={i} className="flex items-center justify-between bg-muted/50 rounded px-3 py-1.5">
                    <span className="text-sm font-medium truncate mr-2">{headline}</span>
                    <CharCount text={headline} max={40} />
                  </div>
                ))}
              </div>
            </div>
            {variant.description && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">DESCRIPTION</p>
                  <CharCount text={variant.description} max={30} />
                </div>
                <p className="text-sm text-muted-foreground bg-muted/50 rounded px-3 py-2">
                  {variant.description}
                </p>
              </div>
            )}
          </div>
        );
      }

      case "x_post":
        return (
          <div>
            <div className="flex items-center justify-between mb-1">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">POST TEXT</p>
              <CharCount text={variant.post_text} max={280} />
            </div>
            <p className="text-sm leading-relaxed bg-muted/50 rounded px-3 py-3 whitespace-pre-wrap">
              {variant.post_text}
            </p>
          </div>
        );

      case "promo_email":
        return <PromoEmailPreview variant={variant} />;

      case "push_notification":
        return (
          <div className="space-y-3">
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-sm">🔔</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between mb-0.5">
                    <p className="text-sm font-semibold truncate">{variant.title}</p>
                    <CharCount text={variant.title} max={50} />
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-muted-foreground">{variant.body}</p>
                    <CharCount text={variant.body} max={178} />
                  </div>
                </div>
              </div>
            </div>
            {variant.cta_url_placeholder && (
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">DEEP LINK</p>
                <p className="text-sm text-primary bg-muted/50 rounded px-3 py-1.5">{variant.cta_url_placeholder}</p>
              </div>
            )}
          </div>
        );

      case "sms":
        return (
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs text-muted-foreground uppercase tracking-wider">MESSAGE</p>
                <CharCount text={variant.message} max={160} />
              </div>
              <div className="rounded-2xl rounded-bl-sm bg-muted/50 px-4 py-3 max-w-[85%]">
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{variant.message}</p>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">OPT-OUT TEXT</p>
              <p className="text-xs text-muted-foreground bg-muted/30 rounded px-3 py-1.5">{variant.opt_out_text}</p>
            </div>
          </div>
        );

      case "dsp_display":
        return (
          <div className="space-y-3">
            {variant.advertiser_name && (
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2">
                <span className="text-xs text-muted-foreground uppercase tracking-wider">Advertiser</span>
                <span className="text-xs text-foreground">{variant.advertiser_name}</span>
              </div>
            )}
            <div className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Title</p>
                  <CharCount text={variant.title} max={30} />
                </div>
                <p className="text-base font-semibold leading-snug text-foreground">{variant.title}</p>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Description</p>
                  <CharCount text={variant.description} max={90} />
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">{variant.description}</p>
              </div>
              {variant.cta_text && (
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-wider text-muted-foreground">CTA</span>
                  <span className="inline-flex items-center rounded-md bg-primary/10 text-primary text-xs font-medium px-2 py-1">
                    {variant.cta_text}
                  </span>
                </div>
              )}
            </div>
            {variant.cta_url_placeholder && (
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Landing URL</p>
                <p className="text-sm text-primary bg-muted/50 rounded px-3 py-1.5">{variant.cta_url_placeholder}</p>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  const passedChecks = variant.checks.filter((c) => c.passed);
  const failedChecks = variant.checks.filter((c) => !c.passed);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground uppercase tracking-wider">
            VAR #{index + 1}
          </span>
          {variant.isAutoRejected && (
            <Badge variant="destructive" className="text-xs">
              <AlertTriangle className="w-3 h-3 mr-1" />
              AUTO-REJECTED
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {onShowHistory && variant.variant_key && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs gap-1"
              onClick={() => onShowHistory(variant)}
              title="View version history"
            >
              <History className="w-3.5 h-3.5" />
              History
            </Button>
          )}
          <span className="text-sm text-muted-foreground">Score</span>
          <span className={`text-2xl font-bold ${getScoreColor(variant.score)}`}>
            {variant.score}%
          </span>
        </div>
      </div>

      {renderFormatContent()}

      {hasTranslation && (
        <div className="mt-3 rounded-lg border border-dashed border-border bg-muted/30 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-wider font-medium">
              <Languages className="w-3.5 h-3.5" />
              English Translation
            </div>
            {onTranslate && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs"
                onClick={() => onTranslate(variant)}
                disabled={isTranslating}
              >
                {isTranslating ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Languages className="w-3 h-3 mr-1" />}
                Re-translate
              </Button>
            )}
          </div>
          <div className="space-y-1.5 text-sm">
            {Object.entries(variant.english_translation!).map(([key, value]) => {
              if (!value) return null;
              const label = key.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
              if (Array.isArray(value)) {
                return (
                  <div key={key}>
                    <span className="text-xs text-muted-foreground">{label}:</span>
                    <ul className="ml-3 list-disc list-inside text-muted-foreground">
                      {value.map((item, i) => (
                        <li key={i}>{String(item)}</li>
                      ))}
                    </ul>
                  </div>
                );
              }
              return (
                <div key={key} className="flex gap-2">
                  <span className="text-xs text-muted-foreground shrink-0">{label}:</span>
                  <span className="text-muted-foreground">{String(value)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!hasTranslation && onTranslate && (
        <Button
          variant="outline"
          size="sm"
          className="mt-3 w-full"
          onClick={() => onTranslate(variant)}
          disabled={isTranslating}
        >
          {isTranslating ? (
            <>
              <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
              Translating...
            </>
          ) : (
            <>
              <Languages className="w-3.5 h-3.5 mr-2" />
              Translate to English
            </>
          )}
        </Button>
      )}

      <div className="pt-2 border-t border-border space-y-2">
        {passedChecks.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {passedChecks.map((check) => (
              <Badge
                key={check.id}
                variant="outline"
                className="text-xs bg-success/10 text-success border-success/20"
                title={check.reason}
              >
                <CheckCircle2 className="w-3 h-3 mr-1" />
                {check.name}
              </Badge>
            ))}
          </div>
        )}
        {failedChecks.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {failedChecks.map((check) => (
              <Badge
                key={check.id}
                variant="outline"
                className="text-xs bg-destructive/10 text-destructive border-destructive/20"
                title={check.reason}
              >
                <XCircle className="w-3 h-3 mr-1" />
                {check.name}
              </Badge>
            ))}
          </div>
        )}
        <div className="flex items-start gap-2 pt-2">
          <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Analysis:</span> {variant.analysis}
          </p>
        </div>
      </div>
      {organizationId !== undefined && (
        <AdFeedback
          variant={variant}
          organizationId={organizationId ?? null}
          creativity={creativity}
          contextSummary={contextSummary ?? null}
        />
      )}
    </div>
  );
};
