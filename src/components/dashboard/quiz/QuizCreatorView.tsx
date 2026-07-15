import { useState } from "react";
import { Send, Users, Loader2, Plus, Sparkles, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import TeamMemberSelect from "../TeamMemberSelect";
import { useOrgMembers } from "@/hooks/useOrgMembers";
import QuizQuestionEditor from "./QuizQuestionEditor";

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

interface QuizCreatorViewProps {
  quiz: Quiz;
  selectedCategories: string[];
  onQuizUpdate: (quiz: Quiz) => void;
  onClose: () => void;
}

const QuizCreatorView = ({ quiz, selectedCategories, onQuizUpdate, onClose }: QuizCreatorViewProps) => {
  const [editedQuiz, setEditedQuiz] = useState<Quiz>(quiz);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [shareMessage, setShareMessage] = useState("");
  const [isSharing, setIsSharing] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const { toast } = useToast();
  const { organizationId } = useOrgMembers();

  const updateQuestion = (index: number, updated: QuizQuestion) => {
    const newQuestions = [...editedQuiz.questions];
    newQuestions[index] = updated;
    setEditedQuiz({ ...editedQuiz, questions: newQuestions });
  };

  const deleteQuestion = (index: number) => {
    if (editedQuiz.questions.length <= 1) {
      toast({
        title: "Cannot delete",
        description: "Quiz must have at least one question",
        variant: "destructive",
      });
      return;
    }
    const newQuestions = editedQuiz.questions.filter((_, i) => i !== index);
    setEditedQuiz({ ...editedQuiz, questions: newQuestions });
  };

  const addQuestion = () => {
    const newQuestion: QuizQuestion = {
      question: "Enter your question here...",
      options: [
        { label: "A", text: "Option A" },
        { label: "B", text: "Option B" },
        { label: "C", text: "Option C" },
        { label: "D", text: "Option D" },
      ],
      correctAnswer: "A",
      explanation: "Explain why this is the correct answer...",
    };
    setEditedQuiz({ ...editedQuiz, questions: [...editedQuiz.questions, newQuestion] });
  };

  const handleShareQuiz = async () => {
    if (selectedMembers.length === 0) {
      toast({
        title: "Select team members",
        description: "Please select at least one team member to share with",
        variant: "destructive",
      });
      return;
    }

    if (!organizationId) {
      toast({
        title: "Error",
        description: "Unable to determine organization",
        variant: "destructive",
      });
      return;
    }

    setIsSharing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Create share records for each selected member
      const shareRecords = selectedMembers.map(memberId => ({
        shared_by: user.id,
        shared_with: memberId,
        organization_id: organizationId,
        categories: selectedCategories.length > 0 ? selectedCategories : [editedQuiz.title],
        message: shareMessage || null,
        status: "pending",
      }));

      const { error } = await supabase
        .from("training_quiz_shares")
        .insert(shareRecords);

      if (error) throw error;

      toast({
        title: "Training Assigned!",
        description: `Quiz assigned to ${selectedMembers.length} team member${selectedMembers.length > 1 ? "s" : ""}. They will receive a notification.`,
      });

      onClose();
    } catch (error) {
      console.error("Error sharing quiz:", error);
      toast({
        title: "Error",
        description: "Failed to share quiz. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Quiz Header */}
      <div className="space-y-3">
        {isEditingTitle ? (
          <div className="space-y-2">
            <Input
              value={editedQuiz.title}
              onChange={(e) => setEditedQuiz({ ...editedQuiz, title: e.target.value })}
              className="text-lg font-semibold"
              onBlur={() => setIsEditingTitle(false)}
              autoFocus
            />
            <Textarea
              value={editedQuiz.description}
              onChange={(e) => setEditedQuiz({ ...editedQuiz, description: e.target.value })}
              className="text-sm"
              placeholder="Quiz description..."
            />
          </div>
        ) : (
          <div 
            className="cursor-pointer hover:bg-muted/50 rounded-lg p-2 -m-2 transition-colors"
            onClick={() => setIsEditingTitle(true)}
          >
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Click to edit title</span>
            </div>
            <h3 className="text-lg font-semibold text-foreground mt-1">{editedQuiz.title}</h3>
            <p className="text-sm text-muted-foreground">{editedQuiz.description}</p>
          </div>
        )}

        {/* Categories */}
        {selectedCategories.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {selectedCategories.map(cat => (
              <Badge key={cat} variant="secondary" className="text-xs">
                {cat}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Questions List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            AI-Generated Questions ({editedQuiz.questions.length})
          </h4>
          <Button variant="outline" size="sm" onClick={addQuestion}>
            <Plus className="w-3 h-3 mr-1" />
            Add Question
          </Button>
        </div>

        <ScrollArea className="h-[300px] pr-4">
          <div className="space-y-3">
            {editedQuiz.questions.map((question, index) => (
              <QuizQuestionEditor
                key={index}
                question={question}
                index={index}
                onUpdate={(updated) => updateQuestion(index, updated)}
                onDelete={() => deleteQuestion(index)}
              />
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Assignment Section */}
      <div className="border-t pt-4 space-y-4">
        <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Users className="w-4 h-4" />
          Assign Training
        </h4>

        {/* Team Member Selection */}
        <div className="space-y-2">
          <label className="text-xs text-muted-foreground">Select team members to assign this training</label>
          <TeamMemberSelect
            selectedMembers={selectedMembers}
            onSelectionChange={setSelectedMembers}
          />
        </div>

        {/* Optional Message */}
        <div className="space-y-2">
          <label className="text-xs text-muted-foreground">Add a message (optional)</label>
          <Textarea
            placeholder="Complete this training by end of week..."
            value={shareMessage}
            onChange={(e) => setShareMessage(e.target.value)}
            className="min-h-[60px] text-sm"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 justify-end">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handleShareQuiz} 
            disabled={selectedMembers.length === 0 || isSharing}
          >
            {isSharing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Assign Training ({selectedMembers.length})
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default QuizCreatorView;
