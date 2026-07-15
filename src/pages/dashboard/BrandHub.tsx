import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Upload, Wand2, FileText, Loader2, Globe, Save, MessageCircle, Shield, RefreshCw, ArrowLeft, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import AppSidebar from "@/components/dashboard/AppSidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useBrandProfile, BrandProfile } from "@/hooks/useBrandProfile";
import { useRoleAccess } from "@/hooks/useRoleAccess";
import { compressPdf } from "@/lib/compressPdf";

const csv = (arr?: string[]) => (arr || []).join(", ");
const fromCsv = (s: string) =>
  s.split(",").map(x => x.trim()).filter(Boolean);

const BrandHub = () => {
  const { profile, organizationId, loading, refetch, saveProfile } = useBrandProfile();
  const { currentRole, isSuperAdmin } = useRoleAccess();
  const canWrite =
    isSuperAdmin || ["owner", "admin", "marketer", "default"].includes(currentRole as string);
  const orgReady = !loading && !!organizationId;

  const [scrapeUrl, setScrapeUrl] = useState("");
  const [scraping, setScraping] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [draft, setDraft] = useState<Partial<BrandProfile> | null>(null);
  const [showSourcePicker, setShowSourcePicker] = useState(false);

  const current: Partial<BrandProfile> = { ...(profile || {}), ...(draft || {}) };

  const update = (patch: Partial<BrandProfile>) =>
    setDraft(prev => ({ ...(prev || {}), ...patch }));
  const updateVoice = (patch: any) =>
    update({ voice: { ...(current.voice || {}), ...patch } });
  const updateRules = (patch: any) =>
    update({ rules: { ...(current.rules || {}), ...patch } });

  const handleSave = async () => {
    if (!draft) {
      toast.info("No changes to save");
      return;
    }
    setSaving(true);
    const tId = toast.loading("Saving brand profile…");
    try {
      await saveProfile({ ...draft, source: profile?.source || "manual" });
      setDraft(null);
      toast.success("Brand profile saved", { id: tId });
    } catch (e: any) {
      toast.error(e.message || "Failed to save", { id: tId });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!profile?.id) return;
    setDeleting(true);
    const tId = toast.loading("Deleting brand profile…");
    try {
      const { error } = await supabase
        .from("brand_profiles" as any)
        .delete()
        .eq("id", profile.id);
      if (error) throw error;
      setDraft(null);
      setScrapeUrl("");
      setShowSourcePicker(false);
      await refetch();
      toast.success("Brand profile deleted", { id: tId });
    } catch (e: any) {
      toast.error(e.message || "Failed to delete brand", { id: tId });
    } finally {
      setDeleting(false);
    }
  };


  const handleScrape = async () => {
    const targetUrl = (scrapeUrl || profile?.source_url || "").trim();
    if (!targetUrl) {
      toast.error("Please enter a website URL first");
      return;
    }
    if (!organizationId) {
      toast.error("No organization found for your account. Please contact your admin or refresh the page.");
      return;
    }
    setScraping(true);
    const tId = toast.loading(`Scraping ${targetUrl}…`, {
      description: "Extracting brand identity — this can take 10–20s.",
    });
    try {
      const { data, error } = await supabase.functions.invoke("extract-brand-from-url", {
        body: { url: targetUrl, organization_id: organizationId },
      });
      if (error) throw error;
      if (data?.fallback) {
        toast.error(data.message || "Scraping unavailable. Please use manual entry or upload a brand document.", { id: tId });
        return;
      }
      await refetch();
      setDraft(null);
      setShowSourcePicker(false);
      toast.success("Brand extracted", {
        id: tId,
        description: `Source: ${data?.scrape_source === "firecrawl" ? "Firecrawl" : "native crawler"} · review and save.`,
      });
    } catch (e: any) {
      toast.error(e.message || "Failed to extract brand", { id: tId });
    } finally {
      setScraping(false);
    }
  };

  const MAX_ASSET_SIZE = isSuperAdmin ? Number.POSITIVE_INFINITY : 1 * 1024 * 1024; // 1 MB (unlimited for super admin)

  const isParseableDoc = (file: File) =>
    /\.(pdf|docx|pptx|txt|md)$/i.test(file.name);


  const handleDocUpload = async (inputFile: File) => {
    if (!organizationId) {
      toast.error("No organization found for your account. Please contact your admin or refresh the page.");
      return;
    }
    if (!isParseableDoc(inputFile)) {
      toast.error("Unsupported file. Use PDF, DOCX, PPTX, TXT or MD for parsing.");
      return;
    }

    let file = inputFile;
    // Auto-compress PDFs that exceed the size limit before rejecting.
    if (file.size > MAX_ASSET_SIZE && /\.pdf$/i.test(file.name)) {
      const tCompress = toast.loading("Compressing PDF…");
      const compressed = await compressPdf(file);
      if (compressed.size < file.size) {
        file = compressed;
        toast.success(
          `Compressed: ${(inputFile.size / 1024 / 1024).toFixed(2)} MB → ${(file.size / 1024 / 1024).toFixed(2)} MB`,
          { id: tCompress }
        );
      } else {
        toast.dismiss(tCompress);
      }
    }

    if (file.size > MAX_ASSET_SIZE) {
      toast.error(
        "File too large. Max size is 1 MB. Try compressing it with a tool like smallpdf.com or ilovepdf.com."
      );
      return;
    }

    setUploading(true);
    const tId = toast.loading(`Uploading ${file.name}…`);
    try {
      const path = `${organizationId}/brand_book/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage
        .from("brand-assets")
        .upload(path, file, { upsert: false });
      if (upErr) throw upErr;
      toast.loading("Parsing document with AI…", { id: tId });
      const { error } = await supabase.functions.invoke("extract-brand-from-doc", {
        body: { storage_path: path, organization_id: organizationId, file_name: file.name },
      });
      if (error) throw error;
      await refetch();
      setDraft(null);
      setShowSourcePicker(false);
      toast.success("Brand book parsed", {
        id: tId,
        description: "Brand profile updated — review and save.",
      });
    } catch (e: any) {
      toast.error(e.message || "Failed to parse document", { id: tId });
    } finally {
      setUploading(false);
    }
  };




  const isEmpty = !profile;

  return (
    <AppSidebar>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-3xl font-bold flex items-center gap-2">
                <MessageCircle className="h-7 w-7 text-primary" /> Brand Hub
              </h1>
              <p className="text-muted-foreground mt-1">
                Capture your brand voice and philosophy. Used to keep every AI-generated ad on-brand.
              </p>
            </div>


            {profile && (
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="capitalize">
                  Source: {profile.source}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSourcePicker(v => !v)}
                >
                  {showSourcePicker ? (
                    <><ArrowLeft className="h-4 w-4 mr-1" /> Back to profile</>
                  ) : (
                    <><RefreshCw className="h-4 w-4 mr-1" /> Try another source</>
                  )}
                </Button>
                {draft && (
                  <Button onClick={handleSave} disabled={saving || !canWrite}>
                    {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                    Save changes
                  </Button>
                )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={deleting || !canWrite}
                      className="text-destructive hover:text-destructive"
                    >
                      {deleting ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                      ) : (
                        <Trash2 className="h-4 w-4 mr-1" />
                      )}
                      Delete brand
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete brand profile?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This permanently removes your saved brand voice, visual identity, rules, and source link.
                        Uploaded assets in the asset library are not affected. This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDelete}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            )}
          </div>
        </motion.div>

        {!loading && !organizationId && (
          <Alert variant="destructive">
            <AlertDescription>
              We couldn't find an organization for your account. Brand Hub actions are disabled.
              Please contact your admin or reload the page.
            </AlertDescription>
          </Alert>
        )}



        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : isEmpty ? (
          <Card>
            <CardHeader>
              <CardTitle>Get started — pick the easiest path</CardTitle>
              <CardDescription>
                You can combine these. Start with auto-extract, then refine manually.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="border-primary/30">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Globe className="h-5 w-5 text-primary" /> Auto-extract from website
                  </CardTitle>
                  <CardDescription>
                    Paste your main URL. We pull colors, fonts, logo and infer your tone.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Input
                    placeholder="https://yourbrand.com"
                    value={scrapeUrl}
                    onChange={e => setScrapeUrl(e.target.value)}
                  />
                  <Button onClick={handleScrape} disabled={!scrapeUrl || scraping || !canWrite || !orgReady} className="w-full">
                    {scraping ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Wand2 className="h-4 w-4 mr-2" />}
                    Extract brand
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Upload className="h-5 w-5" /> Upload brand book
                  </CardTitle>
                  <CardDescription>PDF, DOCX or PPTX. We extract voice and visual rules.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Input
                    type="file"
                    accept=".pdf,.docx,.pptx"
                    disabled={uploading || !canWrite || !orgReady}
                    onChange={e => {
                      const f = e.target.files?.[0];
                      if (f) handleDocUpload(f);
                    }}
                  />
                  {uploading && (
                    <p className="text-xs text-muted-foreground mt-2 flex items-center gap-2">
                      <Loader2 className="h-3 w-3 animate-spin" /> Parsing…
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileText className="h-5 w-5" /> Fill in manually
                  </CardTitle>
                  <CardDescription>Skip extraction and go straight to the form below.</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    variant="outline"
                    disabled={!canWrite}
                    onClick={() => setDraft({ source: "manual", brand_name: "" })}
                  >
                    Start manual setup
                  </Button>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        ) : showSourcePicker && profile ? (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <Card>
              <CardHeader>
                <CardTitle>Pick another source — your existing profile is safe</CardTitle>
                <CardDescription>
                  Re-scraping or uploading will update your brand profile. You can review changes before saving.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="border-primary/30">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Globe className="h-5 w-5 text-primary" /> Auto-extract from website
                    </CardTitle>
                    <CardDescription>
                      Paste your main URL. We pull colors, fonts, logo and infer your tone.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Input
                      placeholder="https://yourbrand.com"
                      value={scrapeUrl}
                      onChange={e => setScrapeUrl(e.target.value)}
                    />
                    <Button onClick={handleScrape} disabled={!scrapeUrl || scraping || !canWrite || !orgReady} className="w-full">
                      {scraping ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Wand2 className="h-4 w-4 mr-2" />}
                      Extract brand
                    </Button>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Upload className="h-5 w-5" /> Upload brand book
                    </CardTitle>
                    <CardDescription>PDF, DOCX or PPTX. We extract voice and visual rules.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Input
                      type="file"
                      accept=".pdf,.docx,.pptx"
                      disabled={uploading || !canWrite || !orgReady}
                      onChange={e => {
                        const f = e.target.files?.[0];
                        if (f) handleDocUpload(f);
                      }}
                    />
                    {uploading && (
                      <p className="text-xs text-muted-foreground mt-2 flex items-center gap-2">
                        <Loader2 className="h-3 w-3 animate-spin" /> Parsing…
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card className="md:col-span-2">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <FileText className="h-5 w-5" /> Fill in manually
                    </CardTitle>
                    <CardDescription>Skip extraction and go straight to the form below.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button
                      variant="outline"
                      disabled={!canWrite}
                      onClick={() => {
                        setShowSourcePicker(false);
                        setDraft(prev => ({ ...(prev || {}), source: "manual" }));
                      }}
                    >
                      Start manual setup
                    </Button>
                  </CardContent>
                </Card>
              </CardContent>
            </Card>
          </motion.div>
        ) : null}

        {(profile || draft) && !showSourcePicker && (
          <Tabs defaultValue="voice" className="w-full">
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="voice"><MessageCircle className="h-4 w-4 mr-1" />Voice</TabsTrigger>
              <TabsTrigger value="rules"><Shield className="h-4 w-4 mr-1" />Rules</TabsTrigger>
              <TabsTrigger value="assets"><FileText className="h-4 w-4 mr-1" />Brand book</TabsTrigger>
              <TabsTrigger value="sources"><RefreshCw className="h-4 w-4 mr-1" />Sources</TabsTrigger>
            </TabsList>

            <TabsContent value="voice" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Brand identity & voice</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Brand name</Label>
                    <Input value={current.brand_name || ""} onChange={e => update({ brand_name: e.target.value })} />
                  </div>
                  <div>
                    <Label>Tagline</Label>
                    <Input value={current.tagline || ""} onChange={e => update({ tagline: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Positioning (one line)</Label>
                    <Input value={current.positioning || ""} onChange={e => update({ positioning: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Mission / philosophy</Label>
                    <Textarea rows={3} value={current.mission || ""} onChange={e => update({ mission: e.target.value })} />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Target audience</Label>
                    <Textarea rows={2} value={current.audience || ""} onChange={e => update({ audience: e.target.value })} />
                  </div>
                  <div>
                    <Label>Tone adjectives (comma-separated)</Label>
                    <Input
                      placeholder="confident, witty, premium"
                      value={csv(current.voice?.adjectives)}
                      onChange={e => updateVoice({ adjectives: fromCsv(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label>Do say (comma-separated)</Label>
                    <Textarea
                      rows={2}
                      value={csv(current.voice?.do)}
                      onChange={e => updateVoice({ do: fromCsv(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label>Don't say (comma-separated)</Label>
                    <Textarea
                      rows={2}
                      value={csv(current.voice?.dont)}
                      onChange={e => updateVoice({ dont: fromCsv(e.target.value) })}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label>Sample on-brand phrases (one per line)</Label>
                    <Textarea
                      rows={4}
                      value={(current.voice?.examples || []).join("\n")}
                      onChange={e =>
                        updateVoice({ examples: e.target.value.split("\n").map(s => s.trim()).filter(Boolean) })
                      }
                    />
                  </div>
                </CardContent>
              </Card>
              <div className="flex justify-end">
                <Button onClick={handleSave} disabled={saving || !canWrite || !draft}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                  Save changes
                </Button>
              </div>
            </TabsContent>


            <TabsContent value="rules" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Brand & compliance rules</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>Forbidden words / claims (comma-separated)</Label>
                    <Textarea
                      rows={2}
                      value={csv(current.rules?.forbidden_words)}
                      onChange={e => updateRules({ forbidden_words: fromCsv(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label>Required disclaimers (one per line)</Label>
                    <Textarea
                      rows={3}
                      value={(current.rules?.required_disclaimers || []).join("\n")}
                      onChange={e =>
                        updateRules({
                          required_disclaimers: e.target.value.split("\n").map(s => s.trim()).filter(Boolean),
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label>Preferred CTA language (comma-separated)</Label>
                    <Input
                      value={csv(current.rules?.preferred_ctas)}
                      onChange={e => updateRules({ preferred_ctas: fromCsv(e.target.value) })}
                    />
                  </div>
                  <div className="flex items-center justify-between border-t pt-4">
                    <div>
                      <Label className="text-base">Apply to ad generator</Label>
                      <p className="text-sm text-muted-foreground">
                        Inject this brand profile into every ad generation prompt.
                      </p>
                    </div>
                    <Switch
                      checked={current.apply_to_ad_generator ?? true}
                      onCheckedChange={v => update({ apply_to_ad_generator: v })}
                    />
                  </div>
                </CardContent>
              </Card>
              <div className="flex justify-end">
                <Button onClick={handleSave} disabled={saving || !canWrite || !draft}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                  Save changes
                </Button>
              </div>
            </TabsContent>

            <TabsContent value="assets" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Brand book</CardTitle>
                  <CardDescription>
                    Upload a brand book or guidelines document — stored privately per organization.
                    PDF/DOCX/PPTX/TXT/MD are parsed to enrich your brand voice profile.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Input
                    type="file"
                    accept=".pdf,.docx,.pptx,.txt,.md"
                    disabled={uploading || !canWrite || !orgReady}
                    onChange={e => {
                      const f = e.target.files?.[0];
                      if (f) handleDocUpload(f);
                      e.target.value = "";
                    }}
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    {isSuperAdmin ? "No file size limit (super admin)." : "Maximum file size: 1 MB. PDFs are auto-compressed when possible."}
                  </p>
                  {uploading && (
                    <p className="text-xs text-muted-foreground mt-2 flex items-center gap-2">
                      <Loader2 className="h-3 w-3 animate-spin" /> Uploading…
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="sources" className="mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>Source & re-sync</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm">
                    Source: <Badge variant="secondary" className="capitalize">{profile?.source || "manual"}</Badge>
                  </p>
                  {profile?.source_url && (
                    <p className="text-sm">
                      URL:{" "}
                      <a href={profile.source_url} target="_blank" rel="noreferrer" className="text-primary underline">
                        {profile.source_url}
                      </a>
                    </p>
                  )}
                  {profile?.last_synced_at && (
                    <p className="text-sm text-muted-foreground">
                      Last synced: {new Date(profile.last_synced_at).toLocaleString()}
                    </p>
                  )}
                  <div className="flex items-center gap-2 pt-2">
                    <Input
                      placeholder={profile?.source_url || "https://yourbrand.com"}
                      value={scrapeUrl}
                      onChange={e => setScrapeUrl(e.target.value)}
                    />
                    <Button onClick={handleScrape} disabled={scraping || !canWrite || !orgReady || !(scrapeUrl || profile?.source_url)}>
                      {scraping ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Sparkles className="h-4 w-4 mr-2" />}
                      Re-sync
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Leave the input empty to re-sync the saved URL.
                  </p>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        {!canWrite && (
          <Alert>
            <AlertDescription>You have view-only access. Owners, admins and marketers can edit the brand profile.</AlertDescription>
          </Alert>
        )}
      </div>
    </AppSidebar>
  );
};

export default BrandHub;
