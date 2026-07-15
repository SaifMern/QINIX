import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, XCircle, ChevronRight, RotateCcw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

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

interface QuizTakerViewProps {
  quiz: Quiz;
  onComplete: (score: number, totalQuestions: number) => void;
  onClose: () => void;
}

const QuizTakerView = ({ quiz, onComplete, onClose }: QuizTakerViewProps) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / quiz.questions.length) * 100;
  const isCorrect = selectedAnswer === currentQuestion?.correctAnswer;

  const handleSelectAnswer = (label: string) => {
    if (showExplanation) return;
    setSelectedAnswer(label);
    setShowExplanation(true);
    if (label === currentQuestion.correctAnswer) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    } else {
      setIsComplete(true);
      onComplete(score + (isCorrect ? 0 : 0), quiz.questions.length); // Score already updated
    }
  };

  const handleRestart = () => {
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setScore(0);
    setIsComplete(false);
  };

  if (isComplete) {
    const finalScore = score;
    const percentage = Math.round((finalScore / quiz.questions.length) * 100);

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="py-8 text-center space-y-6"
      >
        <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
          <Trophy className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h3 className="text-2xl font-bold text-foreground">Quiz Complete!</h3>
          <p className="text-muted-foreground mt-1">
            You scored {finalScore} out of {quiz.questions.length}
          </p>
        </div>
        <div className="text-4xl font-bold text-primary">
          {percentage}%
        </div>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          {finalScore === quiz.questions.length
            ? "Perfect score! You have a strong understanding of this compliance area."
            : finalScore >= quiz.questions.length * 0.7
            ? "Great job! You have a good grasp of this topic."
            : "Keep learning! Review the explanations to strengthen your knowledge."}
        </p>

        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={handleRestart}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
          <Button onClick={onClose}>Done</Button>
        </div>
      </motion.div>
    );
  }

  return (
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
  );
};

export default QuizTakerView;
