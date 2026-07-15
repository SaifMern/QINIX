import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useRoleAccess } from "@/hooks/useRoleAccess";
import QuizCreatorView from "./quiz/QuizCreatorView";
import QuizTakerView from "./quiz/QuizTakerView";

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

interface TrainingQuizDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quiz: Quiz | null;
  selectedCategories?: string[];
  mode?: "create" | "take"; // Force a specific mode
}

const TrainingQuizDialog = ({ 
  open, 
  onOpenChange, 
  quiz, 
  selectedCategories = [],
  mode: forcedMode 
}: TrainingQuizDialogProps) => {
  const [currentQuiz, setCurrentQuiz] = useState<Quiz | null>(quiz);
  const { currentRole } = useRoleAccess();
  
  // Determine mode: compliance/admin/owner create quizzes, others take them
  const isCreatorRole = currentRole === "compliance" || currentRole === "admin" || currentRole === "default";
  const mode = forcedMode || (isCreatorRole ? "create" : "take");

  useEffect(() => {
    if (quiz) {
      setCurrentQuiz(quiz);
    }
  }, [quiz]);

  const handleClose = () => {
    onOpenChange(false);
    setCurrentQuiz(quiz); // Reset to original
  };

  const handleQuizComplete = (score: number, totalQuestions: number) => {
    // This will be handled by the parent component for assigned quizzes
    console.log(`Quiz completed: ${score}/${totalQuestions}`);
  };

  if (!currentQuiz) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">
            {mode === "create" ? "Review & Assign Training Quiz" : currentQuiz.title}
          </DialogTitle>
          {mode === "take" && (
            <p className="text-sm text-muted-foreground">{currentQuiz.description}</p>
          )}
        </DialogHeader>

        {mode === "create" ? (
          <QuizCreatorView
            quiz={currentQuiz}
            selectedCategories={selectedCategories}
            onQuizUpdate={setCurrentQuiz}
            onClose={handleClose}
          />
        ) : (
          <QuizTakerView
            quiz={currentQuiz}
            onComplete={handleQuizComplete}
            onClose={handleClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TrainingQuizDialog;
