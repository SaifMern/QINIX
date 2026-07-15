import { useState } from "react";
import { Pencil, Check, X, GripVertical, Trash2, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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

interface QuizQuestionEditorProps {
  question: QuizQuestion;
  index: number;
  onUpdate: (updated: QuizQuestion) => void;
  onDelete: () => void;
}

const QuizQuestionEditor = ({ question, index, onUpdate, onDelete }: QuizQuestionEditorProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedQuestion, setEditedQuestion] = useState(question);

  const handleSave = () => {
    onUpdate(editedQuestion);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedQuestion(question);
    setIsEditing(false);
  };

  const updateOption = (optionIndex: number, text: string) => {
    const newOptions = [...editedQuestion.options];
    newOptions[optionIndex] = { ...newOptions[optionIndex], text };
    setEditedQuestion({ ...editedQuestion, options: newOptions });
  };

  const setCorrectAnswer = (label: string) => {
    setEditedQuestion({ ...editedQuestion, correctAnswer: label });
  };

  const addOption = () => {
    const labels = ['A', 'B', 'C', 'D', 'E', 'F'];
    const nextLabel = labels[editedQuestion.options.length] || `${editedQuestion.options.length + 1}`;
    setEditedQuestion({
      ...editedQuestion,
      options: [...editedQuestion.options, { label: nextLabel, text: "" }]
    });
  };

  const removeOption = (optionIndex: number) => {
    if (editedQuestion.options.length <= 2) return;
    const removedLabel = editedQuestion.options[optionIndex].label;
    const newOptions = editedQuestion.options.filter((_, i) => i !== optionIndex);
    // If we removed the correct answer, reset to first option
    const newCorrectAnswer = removedLabel === editedQuestion.correctAnswer 
      ? newOptions[0]?.label 
      : editedQuestion.correctAnswer;
    setEditedQuestion({ 
      ...editedQuestion, 
      options: newOptions,
      correctAnswer: newCorrectAnswer
    });
  };

  if (isEditing) {
    return (
      <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-medium text-muted-foreground">Q{index + 1}</span>
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" onClick={handleCancel}>
              <X className="w-4 h-4" />
            </Button>
            <Button size="sm" onClick={handleSave}>
              <Check className="w-4 h-4 mr-1" />
              Save
            </Button>
          </div>
        </div>

        {/* Question Text */}
        <div className="space-y-2">
          <label className="text-xs text-muted-foreground">Question</label>
          <Textarea
            value={editedQuestion.question}
            onChange={(e) => setEditedQuestion({ ...editedQuestion, question: e.target.value })}
            className="min-h-[60px]"
          />
        </div>

        {/* Options */}
        <div className="space-y-2">
          <label className="text-xs text-muted-foreground">Answer Options (click to set correct answer)</label>
          {editedQuestion.options.map((option, optIndex) => (
            <div key={option.label} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCorrectAnswer(option.label)}
                className={cn(
                  "flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium border transition-colors",
                  editedQuestion.correctAnswer === option.label
                    ? "bg-success text-success-foreground border-success"
                    : "bg-muted text-muted-foreground hover:border-primary"
                )}
              >
                {option.label}
              </button>
              <Input
                value={option.text}
                onChange={(e) => updateOption(optIndex, e.target.value)}
                placeholder={`Option ${option.label}...`}
                className="flex-1"
              />
              {editedQuestion.options.length > 2 && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-7 w-7"
                  onClick={() => removeOption(optIndex)}
                >
                  <Trash2 className="w-3 h-3 text-muted-foreground" />
                </Button>
              )}
            </div>
          ))}
          {editedQuestion.options.length < 6 && (
            <Button variant="outline" size="sm" onClick={addOption} className="mt-2">
              <Plus className="w-3 h-3 mr-1" />
              Add Option
            </Button>
          )}
        </div>

        {/* Explanation */}
        <div className="space-y-2">
          <label className="text-xs text-muted-foreground">Explanation (shown after answering)</label>
          <Textarea
            value={editedQuestion.explanation}
            onChange={(e) => setEditedQuestion({ ...editedQuestion, explanation: e.target.value })}
            className="min-h-[60px]"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="border rounded-lg p-4 space-y-3 hover:border-primary/50 transition-colors group">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 flex-1">
          <GripVertical className="w-4 h-4 text-muted-foreground mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab" />
          <div className="flex-1">
            <span className="text-xs font-medium text-muted-foreground">Q{index + 1}</span>
            <p className="text-sm text-foreground mt-1">{question.question}</p>
          </div>
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setIsEditing(true)}>
            <Pencil className="w-3 h-3" />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={onDelete}>
            <Trash2 className="w-3 h-3" />
          </Button>
        </div>
      </div>

      {/* Options preview */}
      <div className="flex flex-wrap gap-2 ml-6">
        {question.options.map((option) => (
          <Badge
            key={option.label}
            variant={option.label === question.correctAnswer ? "default" : "outline"}
            className={cn(
              "text-xs",
              option.label === question.correctAnswer && "bg-success hover:bg-success"
            )}
          >
            {option.label}: {option.text.length > 30 ? option.text.slice(0, 30) + "..." : option.text}
          </Badge>
        ))}
      </div>
    </div>
  );
};

export default QuizQuestionEditor;
