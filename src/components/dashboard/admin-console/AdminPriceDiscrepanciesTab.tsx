import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RefreshCw, Loader2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface Discrepancy {
  id: string;
  organization_id: string | null;
  stripe_event_id: string | null;
  stripe_event_type: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  stripe_invoice_id: string | null;
  stripe_session_id: string | null;
  price_id: string | null;
  plan: string | null;
  interval: string | null;
  expected_amount_cents: number | null;
  actual_amount_cents: number | null;
  currency: string | null;
  notes: string | null;
  created_at: string;
}

interface OrgRow {
  id: string;
  name: string;
}

const TIME_RANGES = [
  { value: "24h", label: "Last 24 hours", hours: 24 },
  { value: "7d", label: "Last 7 days", hours: 24 * 7 },
  { value: "30d", label: "Last 30 days", hours: 24 * 30 },
  { value: "all", label: "All time", hours: 0 },
];

const formatAmount = (cents: number | null, currency: string | null) => {
  if (cents == null) return "—";
  const amt = (cents / 100).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${amt} ${(currency || "eur").toUpperCase()}`;
};

export const AdminPriceDiscrepanciesTab = () => {
  const [rows, setRows] = useState<Discrepancy[]>([]);
  const [orgs, setOrgs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [orgFilter, setOrgFilter] = useState<string>("all");
  const [eventFilter, setEventFilter] = useState<string>("all");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [timeFilter, setTimeFilter] = useState<string>("7d");

  const fetchData = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("stripe_price_discrepancies")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);

      const range = TIME_RANGES.find((r) => r.value === timeFilter);
      if (range && range.hours > 0) {
        const since = new Date(Date.now() - range.hours * 3600 * 1000).toISOString();
        query = query.gte("created_at", since);
      }

      const { data, error } = await query;
      if (error) throw error;
      const list = (data || []) as Discrepancy[];
      setRows(list);

      const orgIds = Array.from(new Set(list.map((r) => r.organization_id).filter(Boolean))) as string[];
      if (orgIds.length) {
        const { data: orgData } = await supabase
          .from("organizations")
          .select("id, name")
          .in("id", orgIds);
        const map: Record<string, string> = {};
        (orgData as OrgRow[] | null)?.forEach((o) => (map[o.id] = o.name));
        setOrgs(map);
      } else {
        setOrgs({});
      }
    } catch (error) {
      console.error("Error fetching discrepancies:", error);
      toast.error("Failed to fetch price discrepancies");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
     
  }, [timeFilter]);

  const eventTypes = useMemo(
    () => Array.from(new Set(rows.map((r) => r.stripe_event_type).filter(Boolean))) as string[],
    [rows],
  );
  const plans = useMemo(
    () => Array.from(new Set(rows.map((r) => r.plan).filter(Boolean))) as string[],
    [rows],
  );
  const orgOptions = useMemo(
    () => Array.from(new Set(rows.map((r) => r.organization_id).filter(Boolean))) as string[],
    [rows],
  );

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (orgFilter !== "all" && r.organization_id !== orgFilter) return false;
        if (eventFilter !== "all" && r.stripe_event_type !== eventFilter) return false;
        if (planFilter !== "all" && r.plan !== planFilter) return false;
        return true;
      }),
    [rows, orgFilter, eventFilter, planFilter],
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Stripe Price Discrepancies
            </CardTitle>
            <CardDescription>
              Webhook-detected mismatches between expected plan price and actual charged amount.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-4">
          <Select value={timeFilter} onValueChange={setTimeFilter}>
            <SelectTrigger><SelectValue placeholder="Time range" /></SelectTrigger>
            <SelectContent>
              {TIME_RANGES.map((r) => (
                <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={orgFilter} onValueChange={setOrgFilter}>
            <SelectTrigger><SelectValue placeholder="Organization" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All organizations</SelectItem>
              {orgOptions.map((id) => (
                <SelectItem key={id} value={id}>{orgs[id] || id.slice(0, 8)}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={eventFilter} onValueChange={setEventFilter}>
            <SelectTrigger><SelectValue placeholder="Event type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All events</SelectItem>
              {eventTypes.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={planFilter} onValueChange={setPlanFilter}>
            <SelectTrigger><SelectValue placeholder="Plan" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All plans</SelectItem>
              {plans.map((p) => (
                <SelectItem key={p} value={p}>{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground text-sm">
            No price discrepancies found for the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Detected</TableHead>
                  <TableHead>Organization</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead className="text-right">Expected</TableHead>
                  <TableHead className="text-right">Actual</TableHead>
                  <TableHead className="text-right">Diff</TableHead>
                  <TableHead>Reference</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => {
                  const diff =
                    r.actual_amount_cents != null && r.expected_amount_cents != null
                      ? r.actual_amount_cents - r.expected_amount_cents
                      : null;
                  const ref = r.stripe_invoice_id || r.stripe_session_id || r.stripe_subscription_id || r.stripe_event_id || "—";
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap text-xs">
                        {format(new Date(r.created_at), "MMM d, HH:mm")}
                      </TableCell>
                      <TableCell className="text-sm">
                        {r.organization_id ? (orgs[r.organization_id] || r.organization_id.slice(0, 8)) : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">{r.stripe_event_type || "—"}</Badge>
                      </TableCell>
                      <TableCell className="text-sm">
                        {r.plan || "—"}
                        {r.interval ? <span className="text-muted-foreground"> · {r.interval}</span> : null}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {formatAmount(r.expected_amount_cents, r.currency)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs">
                        {formatAmount(r.actual_amount_cents, r.currency)}
                      </TableCell>
                      <TableCell className="text-right">
                        {diff == null ? (
                          "—"
                        ) : (
                          <Badge variant={diff === 0 ? "secondary" : "destructive"} className="font-mono text-xs">
                            {diff > 0 ? "+" : ""}
                            {formatAmount(diff, r.currency)}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground truncate max-w-[180px]" title={ref}>
                        {ref}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
