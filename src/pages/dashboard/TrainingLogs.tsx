import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  Clock,
  GraduationCap,
  FileText,
  User,
  Calendar,
  Loader2,
  Download,
  Hash,
  Mail,
  ShieldCheck,
  BookOpen,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import AppSidebar from "@/components/dashboard/AppSidebar";
import { useTrainingReviews } from "@/hooks/useTrainingReviews";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

interface ArchivedTraining {
  id: string;
  categories: string[];
  completed_at: string;
  shared_at: string;
  result_score: number;
  result_percentage: number;
  total_questions: number | null;
  quiz_title: string | null;
  quiz_description: string | null;
  message: string | null;
  shared_with_name: string | null;
  shared_with_email: string;
  reviewer_name: string | null;
  reviewer_email: string | null;
  status: string;
}

const TrainingLogs = () => {
  const { reviews, loading: reviewsLoading, approveReview, rejectReview } = useTrainingReviews();
  const [archivedTrainings, setArchivedTrainings] = useState<ArchivedTraining[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const { toast } = useToast();

  // Fetch archived trainings (with full detail for audit)
  useEffect(() => {
    const fetchArchived = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data } = await supabase
          .from("training_quiz_shares")
          .select(`
            id,
            categories,
            completed_at,
            shared_at,
            result_score,
            result_percentage,
            shared_with,
            shared_by,
            message,
            status,
            recipient:profiles!training_quiz_shares_shared_with_fkey (
              full_name,
              email
            ),
            reviewer:profiles!training_quiz_shares_shared_by_fkey (
              full_name,
              email
            ),
            quiz_result:training_quiz_results!training_quiz_shares_quiz_result_id_fkey (
              quiz_title,
              quiz_description,
              total_questions,
              score
            )
          `)
          .eq("shared_by", user.id)
          .in("status", ["approved", "rejected"])
          .order("completed_at", { ascending: false });

        if (data) {
          setArchivedTrainings(data.map((t: any) => ({
            id: t.id,
            categories: t.categories || [],
            completed_at: t.completed_at || "",
            shared_at: t.shared_at || "",
            result_score: t.result_score || t.quiz_result?.score || 0,
            result_percentage: t.result_percentage || 0,
            total_questions: t.quiz_result?.total_questions ?? null,
            quiz_title: t.quiz_result?.quiz_title ?? null,
            quiz_description: t.quiz_result?.quiz_description ?? null,
            message: t.message ?? null,
            shared_with_name: t.recipient?.full_name || null,
            shared_with_email: t.recipient?.email || "",
            reviewer_name: t.reviewer?.full_name || null,
            reviewer_email: t.reviewer?.email || null,
            status: t.status,
          })));
        }
      } catch (error) {
        console.error("Error fetching archived trainings:", error);
      } finally {
        setArchiveLoading(false);
      }
    };

    fetchArchived();
  }, [reviews]);

  const handleApprove = async (reviewId: string) => {
    setProcessingId(reviewId);
    const { error } = await approveReview(reviewId);
    if (error) {
      toast({ title: "Error", description: "Failed to approve training.", variant: "destructive" });
    } else {
      toast({ title: "Training Approved", description: "The training has been archived." });
    }
    setProcessingId(null);
  };

  const handleReject = async (reviewId: string) => {
    setProcessingId(reviewId);
    const { error } = await rejectReview(reviewId);
    if (error) {
      toast({ title: "Error", description: "Failed to reject training.", variant: "destructive" });
    } else {
      toast({ title: "Training Rejected", description: "The training has been archived as rejected." });
    }
    setProcessingId(null);
  };

  const getScoreColor = (percentage: number) => {
    if (percentage >= 80) return "text-success";
    if (percentage >= 60) return "text-warning";
    return "text-destructive";
  };

  const exportCSV = () => {
    if (archivedTrainings.length === 0) {
      toast({ title: "Nothing to export", description: "No archived training records yet." });
      return;
    }
    const headers = [
      "Record ID",
      "Status",
      "Recipient Name",
      "Recipient Email",
      "Reviewer Name",
      "Reviewer Email",
      "Quiz Title",
      "Quiz Description",
      "Categories",
      "Score",
      "Total Questions",
      "Percentage",
      "Assigned At",
      "Completed At",
      "Assignment Message",
    ];
    const escape = (v: any) => {
      const s = v === null || v === undefined ? "" : String(v);
      return `"${s.replace(/"/g, '""')}"`;
    };
    const rows = archivedTrainings.map(t => [
      t.id,
      t.status,
      t.shared_with_name || "",
      t.shared_with_email,
      t.reviewer_name || "",
      t.reviewer_email || "",
      t.quiz_title || "",
      t.quiz_description || "",
      (t.categories || []).join("; "),
      t.result_score,
      t.total_questions ?? "",
      `${t.result_percentage}%`,
      t.shared_at ? new Date(t.shared_at).toISOString() : "",
      t.completed_at ? new Date(t.completed_at).toISOString() : "",
      t.message || "",
    ].map(escape).join(","));
    const csv = [headers.map(escape).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `training-logs-${format(new Date(), "yyyy-MM-dd")}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({ title: "Export ready", description: `${archivedTrainings.length} record(s) downloaded.` });
  };

  return (
    <AppSidebar pendingReviewCount={reviews.length}>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-accent/10">
              <GraduationCap className="w-5 h-5 text-accent" />
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground">
              Training Logs
            </h1>
          </div>
          <p className="text-muted-foreground">
            Review pending training completions and access archived training records for audits.
          </p>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="border border-border">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-full bg-warning/10">
                <Clock className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Pending Review</p>
                <p className="text-2xl font-bold">{reviews.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border border-border">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-full bg-success/10">
                <CheckCircle2 className="w-5 h-5 text-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Approved</p>
                <p className="text-2xl font-bold">
                  {archivedTrainings.filter(t => t.status === "approved").length}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card className="border border-border">
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-2 rounded-full bg-destructive/10">
                <XCircle className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Rejected</p>
                <p className="text-2xl font-bold">
                  {archivedTrainings.filter(t => t.status === "rejected").length}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="pending" className="space-y-4">
          <TabsList>
            <TabsTrigger value="pending" className="gap-2">
              <Clock className="w-4 h-4" />
              Pending Review
              {reviews.length > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {reviews.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="archived" className="gap-2">
              <FileText className="w-4 h-4" />
              Archived Logs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            <Card className="border border-border">
              <CardHeader>
                <CardTitle className="text-base">Completed Trainings Awaiting Review</CardTitle>
              </CardHeader>
              <CardContent>
                {reviewsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : reviews.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle2 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No pending reviews. All trainings have been processed.</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Team Member</TableHead>
                        <TableHead>Categories</TableHead>
                        <TableHead>Completed</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reviews.map((review) => (
                        <TableRow key={review.id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <User className="w-4 h-4 text-muted-foreground" />
                              <div>
                                <p className="font-medium">
                                  {review.shared_with_name || review.shared_with_email}
                                </p>
                                {review.shared_with_name && (
                                  <p className="text-xs text-muted-foreground">
                                    {review.shared_with_email}
                                  </p>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {review.categories.slice(0, 2).map(cat => (
                                <Badge key={cat} variant="outline" className="text-xs">
                                  {cat}
                                </Badge>
                              ))}
                              {review.categories.length > 2 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{review.categories.length - 2}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Calendar className="w-3 h-3" />
                              {review.completed_at
                                ? format(new Date(review.completed_at), "MMM d, yyyy")
                                : "—"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className={`font-bold ${getScoreColor(review.result_percentage || 0)}`}>
                              {review.result_percentage}%
                            </span>
                            <span className="text-xs text-muted-foreground ml-1">
                              ({review.result_score}/{review.result_score && review.result_percentage
                                ? Math.round(review.result_score / (review.result_percentage / 100))
                                : "?"})
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex gap-2 justify-end">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleReject(review.id)}
                                disabled={processingId === review.id}
                              >
                                {processingId === review.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <>
                                    <XCircle className="w-4 h-4 mr-1" />
                                    Reject
                                  </>
                                )}
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => handleApprove(review.id)}
                                disabled={processingId === review.id}
                              >
                                {processingId === review.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <>
                                    <CheckCircle2 className="w-4 h-4 mr-1" />
                                    Approve
                                  </>
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="archived">
            <Card className="border border-border">
              <CardHeader className="flex flex-row items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base">Training Archive (Audit Ready)</CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    Immutable proof-of-work records. Export anytime for regulator or internal audit.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={exportCSV}
                  disabled={archiveLoading || archivedTrainings.length === 0}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>
              </CardHeader>
              <CardContent>
                {archiveLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                  </div>
                ) : archivedTrainings.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p>No archived training records yet.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {archivedTrainings.map((training) => {
                      const isApproved = training.status === "approved";
                      return (
                        <motion.div
                          key={training.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="rounded-lg border border-border bg-card p-4 hover:border-accent/40 transition-colors"
                        >
                          {/* Header row */}
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <BookOpen className="w-4 h-4 text-accent shrink-0" />
                                <h3 className="font-semibold text-sm truncate">
                                  {training.quiz_title || "Compliance Training"}
                                </h3>
                              </div>
                              {training.quiz_description && (
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                  {training.quiz_description}
                                </p>
                              )}
                            </div>
                            <Badge
                              variant={isApproved ? "default" : "destructive"}
                              className="capitalize shrink-0"
                            >
                              {isApproved ? (
                                <CheckCircle2 className="w-3 h-3 mr-1" />
                              ) : (
                                <XCircle className="w-3 h-3 mr-1" />
                              )}
                              {training.status}
                            </Badge>
                          </div>

                          {/* Score block */}
                          <div className="flex items-center gap-4 mb-3 p-3 rounded-md bg-muted/40">
                            <div>
                              <p className="text-xs text-muted-foreground uppercase tracking-wide">Score</p>
                              <p className={`text-2xl font-bold ${getScoreColor(training.result_percentage)}`}>
                                {training.result_percentage}%
                              </p>
                            </div>
                            <Separator orientation="vertical" className="h-10" />
                            <div>
                              <p className="text-xs text-muted-foreground uppercase tracking-wide">Correct</p>
                              <p className="text-sm font-medium">
                                {training.result_score}
                                {training.total_questions ? ` / ${training.total_questions}` : ""}
                              </p>
                            </div>
                            <Separator orientation="vertical" className="h-10" />
                            <div className="min-w-0">
                              <p className="text-xs text-muted-foreground uppercase tracking-wide">Categories</p>
                              <p className="text-sm font-medium truncate">
                                {training.categories.length}
                              </p>
                            </div>
                          </div>

                          {/* Categories */}
                          <div className="flex flex-wrap gap-1 mb-3">
                            {training.categories.map(cat => (
                              <Badge key={cat} variant="outline" className="text-xs">
                                {cat}
                              </Badge>
                            ))}
                          </div>

                          {/* Detail grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div className="flex items-start gap-2">
                              <User className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-muted-foreground">Recipient</p>
                                <p className="font-medium truncate">
                                  {training.shared_with_name || training.shared_with_email}
                                </p>
                                {training.shared_with_name && (
                                  <p className="text-muted-foreground truncate">
                                    {training.shared_with_email}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-start gap-2">
                              <ShieldCheck className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-muted-foreground">Reviewer</p>
                                <p className="font-medium truncate">
                                  {training.reviewer_name || training.reviewer_email || "—"}
                                </p>
                                {training.reviewer_email && training.reviewer_name && (
                                  <p className="text-muted-foreground truncate">
                                    {training.reviewer_email}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-start gap-2">
                              <Mail className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-muted-foreground">Assigned</p>
                                <p className="font-medium">
                                  {training.shared_at
                                    ? format(new Date(training.shared_at), "MMM d, yyyy 'at' HH:mm")
                                    : "—"}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-start gap-2">
                              <Calendar className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-muted-foreground">Completed</p>
                                <p className="font-medium">
                                  {training.completed_at
                                    ? format(new Date(training.completed_at), "MMM d, yyyy 'at' HH:mm")
                                    : "—"}
                                </p>
                              </div>
                            </div>
                          </div>

                          {training.message && (
                            <div className="mt-3 p-2 rounded-md bg-muted/30 border border-border/50">
                              <p className="text-xs text-muted-foreground mb-1">Assignment note</p>
                              <p className="text-xs italic">"{training.message}"</p>
                            </div>
                          )}

                          <div className="mt-3 pt-3 border-t border-border/50 flex items-center gap-1.5 text-[10px] text-muted-foreground font-mono">
                            <Hash className="w-3 h-3" />
                            <span className="truncate">{training.id}</span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppSidebar>
  );
};

export default TrainingLogs;
