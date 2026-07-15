import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, XCircle, ChevronRight, Trophy, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface QuizOption {
  label: string;
  text: string;
}

interface QuizQuestion {
  question: string;
  options: QuizOption[];
  correctAnswer: string;
  explanation: string;
}

interface Quiz {
  title: string;
  description: string;
  questions: QuizQuestion[];
}

interface QuizShare {
  id: string;
  categories: string[];
  message: string | null;
  shared_by_name: string | null;
  shared_by_email: string;
}

interface AssignedQuizDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quizShare: QuizShare;
}

const AssignedQuizDialog = ({ open, onOpenChange, quizShare }: AssignedQuizDialogProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  // Generate quiz when dialog opens
  useEffect(() => {
    if (open && quizShare) {
      generateQuiz();
    }
  }, [open, quizShare]);

  const generateQuiz = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-training-quiz", {
        body: { 
          violationCategory: quizShare.categories[0],
          categories: quizShare.categories,
        },
      });

      if (error) throw error;

      if (data?.quiz) {
        setQuiz(data.quiz);
      } else {
        throw new Error("No quiz data received");
      }
    } catch (error) {
      console.error("Error generating quiz:", error);
      toast({
        title: "Error",
        description: "Failed to load quiz. Please try again.",
        variant: "destructive",
      });
      onOpenChange(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAnswer = (label: string) => {
    if (showExplanation) return;
    setSelectedAnswer(label);
    setShowExplanation(true);
    if (quiz && label === quiz.questions[currentQuestionIndex].correctAnswer) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (!quiz) return;
    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    } else {
      setIsComplete(true);
    }
  };

  const handleSubmitResults = async () => {
    if (!quiz) return;
    setIsSubmitting(true);

    try {
      const percentage = Math.round((score / quiz.questions.length) * 100);

      // Update the quiz share with results
      const { error } = await supabase
        .from("training_quiz_shares")
        .update({
          status: "completed",
          completed_at: new Date().toISOString(),
          result_score: score,
          result_percentage: percentage,
        })
        .eq("id", quizShare.id);

      if (error) throw error;

      toast({
        title: "Training Completed!",
        description: "Your results have been submitted for review.",
      });

      onOpenChange(false);
    } catch (error) {
      console.error("Error submitting results:", error);
      toast({
        title: "Error",
        description: "Failed to submit results. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    // Reset state
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setScore(0);
    setIsComplete(false);
    setQuiz(null);
    onOpenChange(false);
  };

  if (!quiz) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="max-w-2xl">
          <div className="flex flex-col items-center justify-center py-12 space-y-4">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-muted-foreground">Generating your training quiz...</p>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / quiz.questions.length) * 100;
  const isCorrect = selectedAnswer === currentQuestion?.correctAnswer;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="secondary" className="text-xs">Assigned Training</Badge>
            <span className="text-xs text-muted-foreground">
              from {quizShare.shared_by_name || quizShare.shared_by_email}
            </span>
          </div>
          <DialogTitle className="text-lg font-semibold">{quiz.title}</DialogTitle>
          <div className="flex flex-wrap gap-1 mt-2">
            {quizShare.categories.map(cat => (
              <Badge key={cat} variant="outline" className="text-xs">
                {cat}
              </Badge>
            ))}
          </div>
        </DialogHeader>

        {!isComplete ? (
          <div className="space-y-6 py-4">
            {/* Progress */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  Question {currentQuestionIndex + 1} of {quiz.questions.length}
                </span>
                <span className="font-medium text-foreground">
                  Score: {score}/{currentQuestionIndex + (showExplanation ? 1 : 0)}
                </span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>

            {/* Question */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentQuestionIndex}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-4"
              >
                <p className="text-foreground font-medium leading-relaxed">
                  {currentQuestion.question}
                </p>

                {/* Options */}
                <div className="space-y-3">
                  {currentQuestion.options.map((option) => {
                    const isSelected = selectedAnswer === option.label;
                    const isCorrectOption = option.label === currentQuestion.correctAnswer;
                    
                    return (
                      <button
                        key={option.label}
                        onClick={() => handleSelectAnswer(option.label)}
                        disabled={showExplanation}
                        className={cn(
                          "w-full text-left p-4 rounded-lg border transition-all",
                          "flex items-start gap-3",
                          !showExplanation && "hover:border-primary hover:bg-accent/50 cursor-pointer",
                          showExplanation && isCorrectOption && "border-success bg-success/10",
                          showExplanation && isSelected && !isCorrectOption && "border-destructive bg-destructive/10",
                          !showExplanation && isSelected && "border-primary bg-primary/10",
                          showExplanation && "cursor-default"
                        )}
                      >
                        <span className={cn(
                          "flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium",
                          "border",
                          showExplanation && isCorrectOption && "bg-success text-success-foreground border-success",
                          showExplanation && isSelected && !isCorrectOption && "bg-destructive text-destructive-foreground border-destructive",
                          !showExplanation && "bg-muted text-muted-foreground"
                        )}>
                          {showExplanation && isCorrectOption ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : showExplanation && isSelected && !isCorrectOption ? (
                            <XCircle className="w-4 h-4" />
                          ) : (
                            option.label
                          )}
                        </span>
                        <span className="text-sm text-foreground">{option.text}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Explanation */}
                <AnimatePresence>
                  {showExplanation && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className={cn(
                        "p-4 rounded-lg border",
                        isCorrect ? "bg-success/10 border-success" : "bg-warning/10 border-warning"
                      )}
                    >
                      <p className={cn(
                        "font-medium mb-2",
                        isCorrect ? "text-success" : "text-warning"
                      )}>
                        {isCorrect ? "Correct!" : "Not quite right"}
                      </p>
                      <p className="text-sm text-foreground">{currentQuestion.explanation}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </AnimatePresence>

            {/* Next Button */}
            {showExplanation && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-end"
              >
                <Button onClick={handleNext}>
                  {currentQuestionIndex < quiz.questions.length - 1 ? (
                    <>
                      Next Question
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </>
                  ) : (
                    "See Results"
                  )}
                </Button>
              </motion.div>
            )}
          </div>
        ) : (
          /* Results */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="py-8 text-center space-y-6"
          >
            <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
              <Trophy className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-foreground">Training Complete!</h3>
              <p className="text-muted-foreground mt-1">
                You scored {score} out of {quiz.questions.length}
              </p>
            </div>
            <div className="text-4xl font-bold text-primary">
              {Math.round((score / quiz.questions.length) * 100)}%
            </div>
            <p className="text-sm text-muted-foreground max-w-sm mx-auto">
              {score === quiz.questions.length
                ? "Perfect score! Your results will be submitted for review."
                : score >= quiz.questions.length * 0.7
                ? "Great job! Your results will be submitted for review."
                : "Your results will be submitted for review."}
            </p>

            <div className="flex gap-3 justify-center">
              <Button 
                onClick={handleSubmitResults}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Results"
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AssignedQuizDialog;
