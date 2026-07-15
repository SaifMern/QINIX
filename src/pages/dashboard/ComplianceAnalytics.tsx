import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { 
  CheckCircle2, 
  AlertTriangle, 
  Ban, 
  TrendingUp,
  GraduationCap,
  Sparkles,
  Loader2,
  ExternalLink,
  Check
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import AppSidebar from "@/components/dashboard/AppSidebar";
import TrainingQuizDialog from "@/components/dashboard/TrainingQuizDialog";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useRoleAccess } from "@/hooks/useRoleAccess";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

// Mock data for charts
const complianceScoreTrend = [
  { date: "01-11", score: 76 },
  { date: "01-14", score: 85 },
  { date: "01-17", score: 79 },
  { date: "01-20", score: 82 },
  { date: "01-23", score: 88 },
  { date: "01-26", score: 91 },
  { date: "01-29", score: 89 },
  { date: "02-01", score: 92 },
  { date: "02-04", score: 94 },
  { date: "02-07", score: 96 },
];

const enforcementActions = [
  { date: "01-11", warnings: 5, pauses: 0 },
  { date: "01-12", warnings: 2, pauses: 0 },
  { date: "01-13", warnings: 3, pauses: 0 },
  { date: "01-14", warnings: 4, pauses: 0 },
  { date: "01-15", warnings: 1, pauses: 0 },
  { date: "01-16", warnings: 4, pauses: 0 },
  { date: "01-17", warnings: 4, pauses: 0 },
  { date: "01-18", warnings: 3, pauses: 0 },
  { date: "01-19", warnings: 4, pauses: 0 },
  { date: "01-20", warnings: 1, pauses: 0 },
  { date: "01-21", warnings: 3, pauses: 0 },
  { date: "01-22", warnings: 4, pauses: 0 },
  { date: "01-23", warnings: 3, pauses: 0 },
  { date: "01-24", warnings: 4, pauses: 0 },
  { date: "01-25", warnings: 2, pauses: 0 },
  { date: "01-26", warnings: 4, pauses: 0 },
  { date: "01-27", warnings: 4, pauses: 0 },
  { date: "01-28", warnings: 3, pauses: 0 },
  { date: "01-29", warnings: 2, pauses: 0 },
  { date: "01-30", warnings: 1, pauses: 0 },
  { date: "01-31", warnings: 2, pauses: 0 },
  { date: "02-01", warnings: 3, pauses: 0 },
  { date: "02-02", warnings: 2, pauses: 0 },
  { date: "02-03", warnings: 2, pauses: 0 },
  { date: "02-04", warnings: 2, pauses: 2 },
  { date: "02-05", warnings: 1, pauses: 2 },
  { date: "02-06", warnings: 2, pauses: 2 },
  { date: "02-07", warnings: 2, pauses: 0 },
];

const violationCategories = [
  { name: "Missing 18+ Warning", count: 12, maxCount: 15 },
  { name: "Misleading Bonus Terms", count: 8, maxCount: 15 },
  { name: "Appealing to Minors", count: 5, maxCount: 15 },
  { name: "Impulsive Gambling Trigger", count: 3, maxCount: 15 },
];

const statsCards = [
  {
    title: "Avg Compliance Score",
    value: "94/100",
    change: "+2 points (30d)",
    changeType: "positive",
    icon: CheckCircle2,
    iconBg: "bg-success/10",
    iconColor: "text-success",
    link: null,
  },
  {
    title: "Ads Rejected",
    value: "18",
    change: "-5% (30d)",
    changeType: "neutral",
    icon: AlertTriangle,
    iconBg: "bg-warning/10",
    iconColor: "text-warning",
    link: "/dashboard/audit-log?filter=rejected",
  },
  {
    title: "Auto-Rejections Enforced",
    value: "3",
    change: "Score below 40% threshold",
    changeType: "negative",
    icon: Ban,
    iconBg: "bg-destructive/10",
    iconColor: "text-destructive",
    link: "/dashboard/audit-log?filter=auto-reject",
  },
];

interface Quiz {
  title: string;
  description: string;
  questions: Array<{
    question: string;
    options: Array<{ label: string; text: string }>;
    correctAnswer: string;
    explanation: string;
  }>;
}

const ComplianceAnalytics = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("compliance-health");
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [quizDialogOpen, setQuizDialogOpen] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([violationCategories[0].name]);
  const { toast } = useToast();
  const { currentRole } = useRoleAccess();
  const canGenerateQuiz = currentRole === "compliance" || currentRole === "admin" || currentRole === "default";

  // Determine top violation for training recommendation
  const topViolation = violationCategories[0];

  const toggleCategory = (categoryName: string) => {
    setSelectedCategories(prev => 
      prev.includes(categoryName)
        ? prev.filter(c => c !== categoryName)
        : [...prev, categoryName]
    );
  };

  const handleCardClick = (link: string | null) => {
    if (link) {
      navigate(link);
    }
  };

  const handleGenerateQuiz = async () => {
    setIsGeneratingQuiz(true);
    
    try {
      const violationTopic = topViolation.name === "Missing 18+ Warning" 
        ? "Age Verification Requirements" 
        : topViolation.name === "Misleading Bonus Terms"
        ? "Bonus Terms Transparency"
        : topViolation.name;

      const { data, error } = await supabase.functions.invoke("generate-training-quiz", {
        body: { violationCategory: violationTopic },
      });

      if (error) throw error;

      if (data?.quiz) {
        setQuiz(data.quiz);
        setQuizDialogOpen(true);
      } else {
        throw new Error("No quiz data received");
      }
    } catch (error) {
      console.error("Error generating quiz:", error);
      const message = error instanceof Error ? error.message : "Failed to generate quiz";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsGeneratingQuiz(false);
    }
  };

  return (
    <AppSidebar>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-display text-2xl font-bold text-foreground">
            Analytics Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            Monitor compliance health and get AI-powered training recommendations.
          </p>
        </motion.div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="campaign-performance">Campaign Performance</TabsTrigger>
            <TabsTrigger value="compliance-health">Compliance Health</TabsTrigger>
          </TabsList>

          <TabsContent value="campaign-performance" className="mt-6">
            <Card className="border border-border">
              <CardContent className="p-8 text-center">
                <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="font-semibold text-foreground mb-2">Campaign Performance</h3>
                <p className="text-muted-foreground">
                  Campaign performance metrics will be available once you have active campaigns running.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="compliance-health" className="mt-6 space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {statsCards.map((stat, index) => (
                <motion.div
                  key={stat.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card 
                    className={`border border-border ${stat.link ? "cursor-pointer hover:border-primary/50 hover:shadow-md transition-all" : ""}`}
                    onClick={() => handleCardClick(stat.link)}
                  >
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">
                            {stat.title}
                          </p>
                          <span className="text-3xl font-bold text-foreground">
                            {stat.value}
                          </span>
                          <p className={`text-xs mt-1 ${
                            stat.changeType === "positive" 
                              ? "text-success" 
                              : stat.changeType === "negative"
                              ? "text-destructive"
                              : "text-muted-foreground"
                          }`}>
                            {stat.change}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <div className={`p-2 rounded-full ${stat.iconBg}`}>
                            <stat.icon className={`w-5 h-5 ${stat.iconColor}`} />
                          </div>
                          {stat.link && (
                            <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Compliance Score Trend */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <Card className="border border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base font-semibold">
                      Compliance Score Trend (30 Days)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={complianceScoreTrend}>
                          <defs>
                            <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="hsl(var(--success))" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="hsl(var(--success))" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis 
                            dataKey="date" 
                            axisLine={false} 
                            tickLine={false}
                            tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                          />
                          <YAxis 
                            domain={[60, 100]} 
                            axisLine={false} 
                            tickLine={false}
                            tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'hsl(var(--card))',
                              border: '1px solid hsl(var(--border))',
                              borderRadius: '8px',
                            }}
                            labelStyle={{ color: 'hsl(var(--foreground))' }}
                          />
                          <Area
                            type="monotone"
                            dataKey="score"
                            stroke="hsl(var(--success))"
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#scoreGradient)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Enforcement Actions */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <Card className="border border-border">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base font-semibold">
                      Enforcement Actions
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={enforcementActions}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis 
                            dataKey="date" 
                            axisLine={false} 
                            tickLine={false}
                            tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                            interval={4}
                          />
                          <YAxis 
                            axisLine={false} 
                            tickLine={false}
                            tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'hsl(var(--card))',
                              border: '1px solid hsl(var(--border))',
                              borderRadius: '8px',
                            }}
                            labelStyle={{ color: 'hsl(var(--foreground))' }}
                          />
                          <Bar 
                            dataKey="warnings" 
                            fill="hsl(var(--warning))" 
                            radius={[2, 2, 0, 0]}
                          />
                          <Bar 
                            dataKey="pauses" 
                            fill="hsl(var(--destructive))" 
                            radius={[2, 2, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Bottom Row: Violations & Training */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Violation Categories */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
              >
                <Card className="border border-border h-full">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base font-semibold">
                      Top Violation Categories
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {violationCategories.map((category) => (
                        <div key={category.name} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-foreground">
                              {category.name}
                            </span>
                            <span className="text-sm font-medium text-foreground">
                              {category.count}
                            </span>
                          </div>
                          <Progress 
                            value={(category.count / category.maxCount) * 100} 
                            className="h-2 [&>div]:bg-destructive"
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Training Recommendation */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
              >
                <Card className="border border-border h-full bg-accent/5">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <GraduationCap className="w-5 h-5 text-accent" />
                      <CardTitle className="text-base font-semibold">
                        Training Recommendation
                      </CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      {canGenerateQuiz 
                        ? "Select violation categories to include in the training quiz:"
                        : "Training quizzes are generated by the compliance team based on top violation trends."}
                    </p>
                    
                    {/* Category Selection */}
                    <div className="space-y-2">
                      {violationCategories.map((category) => (
                        <div
                          key={category.name}
                          className={`flex items-center gap-3 p-2 rounded-md transition-colors ${canGenerateQuiz ? "hover:bg-accent/10 cursor-pointer" : ""}`}
                          onClick={() => canGenerateQuiz && toggleCategory(category.name)}
                        >
                          {canGenerateQuiz && (
                            <Checkbox
                              checked={selectedCategories.includes(category.name)}
                              onCheckedChange={() => toggleCategory(category.name)}
                            />
                          )}
                          <span className="text-sm text-foreground flex-1">
                            {category.name}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {category.count} violations
                          </span>
                        </div>
                      ))}
                    </div>

                    {canGenerateQuiz && (
                      <Button 
                        variant="accent" 
                        className="w-full"
                        onClick={handleGenerateQuiz}
                        disabled={isGeneratingQuiz || selectedCategories.length === 0}
                      >
                        {isGeneratingQuiz ? (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <Sparkles className="w-4 h-4 mr-2" />
                        )}
                        {isGeneratingQuiz 
                          ? "Generating Quiz..." 
                          : `Generate Quiz (${selectedCategories.length} ${selectedCategories.length === 1 ? 'category' : 'categories'})`
                        }
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      <TrainingQuizDialog
        open={quizDialogOpen}
        onOpenChange={setQuizDialogOpen}
        quiz={quiz}
        selectedCategories={selectedCategories}
      />
    </AppSidebar>
  );
};

export default ComplianceAnalytics;
