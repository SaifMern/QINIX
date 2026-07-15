import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GraduationCap, X, Play, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { usePendingQuizzes } from "@/hooks/usePendingQuizzes";
import { formatDistanceToNow } from "date-fns";
import AssignedQuizDialog from "./AssignedQuizDialog";

const PendingQuizNotification = () => {
  const { pendingQuizzes, loading } = usePendingQuizzes();
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);

  if (loading || pendingQuizzes.length === 0) return null;

  const visibleQuizzes = pendingQuizzes.filter(q => !dismissed.includes(q.id));

  if (visibleQuizzes.length === 0) return null;

  const activeQuiz = pendingQuizzes.find(q => q.id === activeQuizId);

  return (
    <>
      <AnimatePresence>
        {visibleQuizzes.map((quiz, index) => (
          <motion.div
            key={quiz.id}
            initial={{ opacity: 0, y: -20, x: 20 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ delay: index * 0.1 }}
            className="fixed top-4 right-4 z-50"
            style={{ top: `${16 + index * 140}px` }}
          >
            <Card className="w-80 shadow-lg border-accent/30 bg-card">
              <CardHeader className="pb-2 flex flex-row items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-full bg-accent/10">
                    <GraduationCap className="w-4 h-4 text-accent" />
                  </div>
                  <CardTitle className="text-sm font-semibold">Training Assigned</CardTitle>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 -mr-2 -mt-1"
                  onClick={() => setDismissed(prev => [...prev, quiz.id])}
                >
                  <X className="w-3 h-3" />
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  From: {quiz.shared_by_name || quiz.shared_by_email}
                </p>
                <div className="flex flex-wrap gap-1">
                  {quiz.categories.slice(0, 2).map(cat => (
                    <Badge key={cat} variant="secondary" className="text-xs">
                      {cat}
                    </Badge>
                  ))}
                  {quiz.categories.length > 2 && (
                    <Badge variant="outline" className="text-xs">
                      +{quiz.categories.length - 2} more
                    </Badge>
                  )}
                </div>
                {quiz.message && (
                  <p className="text-xs text-muted-foreground italic">
                    "{quiz.message}"
                  </p>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatDistanceToNow(new Date(quiz.shared_at), { addSuffix: true })}
                  </span>
                  <Button 
                    size="sm" 
                    className="h-7 text-xs"
                    onClick={() => setActiveQuizId(quiz.id)}
                  >
                    <Play className="w-3 h-3 mr-1" />
                    Start Quiz
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>

      {activeQuiz && (
        <AssignedQuizDialog
          open={!!activeQuizId}
          onOpenChange={(open) => !open && setActiveQuizId(null)}
          quizShare={activeQuiz}
        />
      )}
    </>
  );
};

export default PendingQuizNotification;
