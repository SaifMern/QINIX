import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type { AdFormatId } from "@/constants/adFormats";

export type ManualVariant = Record<string, unknown>;

interface Props {
  format: AdFormatId;
  value: ManualVariant;
  onChange: (next: ManualVariant) => void;
}

/**
 * Format-aware form for manually authoring an ad variant. The output shape
 * matches `extractFormatFields` on the server so the same compliance pipeline
 * runs against manual and AI-generated variants.
 */
export const ManualAdInput = ({ format, value, onChange }: Props) => {
  // Reset field state when the format changes so we don't leak fields between shapes.
  const [key, setKey] = useState(format);
  useEffect(() => {
    if (key !== format) {
      setKey(format);
      onChange({});
    }
     
  }, [format]);

  const set = (patch: ManualVariant) => onChange({ ...value, ...patch });
  const getStr = (k: string) => (typeof value[k] === "string" ? (value[k] as string) : "");
  const getArr = (k: string): string[] => (Array.isArray(value[k]) ? (value[k] as string[]) : []);

  const StringList = ({
    field,
    label,
    max,
    hint,
    minCount = 1,
    maxCount = 10,
    multiline = false,
  }: {
    field: string;
    label: string;
    max?: number;
    hint?: string;
    minCount?: number;
    maxCount?: number;
    multiline?: boolean;
  }) => {
    const list = getArr(field);
    const items = list.length > 0 ? list : [""];
    const update = (i: number, v: string) => {
      const next = [...items];
      next[i] = v;
      set({ [field]: next });
    };
    const add = () => set({ [field]: [...items, ""] });
    const remove = (i: number) => set({ [field]: items.filter((_, idx) => idx !== i) });

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>
            {label} <span className="text-destructive">*</span>
          </Label>
          <span className="text-xs text-muted-foreground">
            {items.length}/{maxCount}
            {max ? ` · ≤${max} chars each` : ""}
          </span>
        </div>
        {items.map((v, i) => (
          <div key={i} className="flex items-start gap-2">
            {multiline ? (
              <Textarea
                value={v}
                onChange={(e) => update(i, e.target.value)}
                maxLength={max}
                className="min-h-[70px] resize-none"
              />
            ) : (
              <Input value={v} onChange={(e) => update(i, e.target.value)} maxLength={max} />
            )}
            {items.length > minCount && (
              <Button variant="ghost" size="icon" onClick={() => remove(i)} className="shrink-0">
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        ))}
        {items.length < maxCount && (
          <Button variant="outline" size="sm" onClick={add}>
            <Plus className="w-3 h-3 mr-1" /> Add
          </Button>
        )}
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
    );
  };

  const StringField = ({
    field,
    label,
    max,
    required = true,
    multiline = false,
    placeholder,
  }: {
    field: string;
    label: string;
    max?: number;
    required?: boolean;
    multiline?: boolean;
    placeholder?: string;
  }) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label>
          {label} {required && <span className="text-destructive">*</span>}
        </Label>
        {max ? (
          <span className="text-xs text-muted-foreground">
            {getStr(field).length}/{max}
          </span>
        ) : null}
      </div>
      {multiline ? (
        <Textarea
          value={getStr(field)}
          onChange={(e) => set({ [field]: e.target.value })}
          maxLength={max}
          placeholder={placeholder}
          className="min-h-[80px] resize-none"
        />
      ) : (
        <Input
          value={getStr(field)}
          onChange={(e) => set({ [field]: e.target.value })}
          maxLength={max}
          placeholder={placeholder}
        />
      )}
    </div>
  );

  switch (format) {
    case "google_ads_search_rsa":
      return (
        <div className="space-y-5">
          <StringList field="headlines" label="Headlines" max={30} minCount={3} maxCount={15} hint="3–15 headlines, ≤30 chars each" />
          <StringList field="descriptions" label="Descriptions" max={90} minCount={2} maxCount={4} hint="2–4 descriptions, ≤90 chars each" />
          <StringField field="business_name" label="Business Name" max={25} required={false} />
          <div className="grid grid-cols-2 gap-3">
            <StringField field="path1" label="Display Path 1" max={15} required={false} />
            <StringField field="path2" label="Display Path 2" max={15} required={false} />
          </div>
        </div>
      );
    case "meta_feed":
      return (
        <div className="space-y-5">
          <StringList field="primary_texts" label="Primary Texts" max={500} minCount={1} maxCount={5} multiline hint="1–5 primary texts, ≤500 chars" />
          <StringList field="headlines" label="Headlines" max={40} minCount={1} maxCount={5} hint="1–5 headlines, ≤40 chars" />
          <StringField field="description" label="Description" max={30} required={false} />
        </div>
      );
    case "x_post":
      return (
        <div className="space-y-5">
          <StringField field="post_text" label="Post Text" max={280} multiline />
        </div>
      );
    case "promo_email":
      return (
        <div className="space-y-4">
          <StringField field="subject" label="Subject" max={50} />
          <StringField field="preheader" label="Preheader" max={90} />
          <StringField field="headline" label="Headline" max={45} />
          <StringField field="body" label="Body (80–180 words)" max={1200} multiline />
          <StringList field="bullets" label="Bullets" minCount={0} maxCount={5} hint="Optional, 3–5 bullets" />
          <div className="grid grid-cols-2 gap-3">
            <StringField field="cta_text" label="CTA Text" max={30} />
            <StringField field="cta_url_placeholder" label="CTA URL" placeholder="https://example.com/offer" />
          </div>
          <StringField field="footer_compliance_line" label="Compliance Footer" multiline />
          <div className="grid grid-cols-2 gap-3">
            <StringField field="secondary_cta_text" label="Secondary CTA" max={30} required={false} />
            <StringField field="secondary_cta_url_placeholder" label="Secondary CTA URL" required={false} />
          </div>
        </div>
      );
    case "push_notification":
      return (
        <div className="space-y-4">
          <StringField field="title" label="Title" max={50} />
          <StringField field="body" label="Body" max={178} multiline />
          <StringField field="cta_url_placeholder" label="CTA URL" required={false} placeholder="https://example.com/offer" />
        </div>
      );
    case "sms":
      return (
        <div className="space-y-4">
          <StringField field="message" label="Message" max={160} multiline />
          <StringField field="opt_out_text" label="Opt-out Text" placeholder="Reply STOP to unsubscribe" />
        </div>
      );
    case "dsp_display":
      return (
        <div className="space-y-4">
          <StringField field="title" label="Title" max={30} />
          <StringField field="description" label="Description" max={90} multiline />
          <StringField field="advertiser_name" label="Advertiser Name" max={25} required={false} />
          <div className="grid grid-cols-2 gap-3">
            <StringField field="cta_text" label="CTA Text" max={15} required={false} />
            <StringField field="cta_url_placeholder" label="CTA URL" required={false} />
          </div>
        </div>
      );
    default:
      return null;
  }
};

/** Minimal client-side check that required fields have content before submitting. */
export function manualVariantIsComplete(format: AdFormatId, v: ManualVariant): boolean {
  const s = (k: string) => typeof v[k] === "string" && (v[k] as string).trim().length > 0;
  const a = (k: string, min = 1) => Array.isArray(v[k]) && (v[k] as string[]).filter((x) => x?.trim()).length >= min;
  switch (format) {
    case "google_ads_search_rsa":
      return a("headlines", 3) && a("descriptions", 2);
    case "meta_feed":
      return a("primary_texts", 1) && a("headlines", 1);
    case "x_post":
      return s("post_text");
    case "promo_email":
      return s("subject") && s("preheader") && s("headline") && s("body") && s("cta_text") && s("cta_url_placeholder") && s("footer_compliance_line");
    case "push_notification":
      return s("title") && s("body");
    case "sms":
      return s("message") && s("opt_out_text");
    case "dsp_display":
      return s("title") && s("description");
    default:
      return false;
  }
}
