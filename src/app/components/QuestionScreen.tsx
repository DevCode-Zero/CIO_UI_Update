import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { ArrowLeft, CheckCircle2, MessageSquare } from "lucide-react";
import { type PushedQuestion } from "../utils/questionEvents";
import { db } from "../utils/database";
import { type Attendee } from "../utils/database";

interface QuestionScreenProps {
  onBack: () => void;
}

export function QuestionScreen({ onBack }: QuestionScreenProps) {
  const [questions, setQuestions] = useState<PushedQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [attendee, setAttendee] = useState<Attendee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedAttendee = localStorage.getItem("checkedInAttendee");
    if (storedAttendee) {
      try {
        setAttendee(JSON.parse(storedAttendee));
      } catch {
        onBack();
      }
    }
  }, [onBack]);

  useEffect(() => {
    const loadQuestions = async () => {
      try {
        const dbQuestions = await db.getQuestions();
        const sentQuestions = dbQuestions
          .filter(q => q.status === "sent" || q.status === "completed")
          .map((q) => ({
            id: q.id,
            text: q.text,
            type: q.type as "multiple-choice" | "text",
            options: q.options || [],
            timestamp: new Date(q.sent_at || q.created_at).getTime(),
          }));
        
        setQuestions(sentQuestions);
      } catch (err) {
        console.error("Failed to load questions:", err);
      }
      setLoading(false);
    };

    loadQuestions();
  }, []);

  useEffect(() => {
    if (submitted) {
      const timer = setTimeout(() => {
        onBack();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [submitted, onBack]);

  const handleAnswerSelect = (questionId: string | number, answer: number | string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const handleSubmitAll = async () => {
    if (!attendee) return;

    setSubmitted(true);

    for (const question of questions) {
      const answer = answers[question.id];
      if (answer !== undefined) {
        try {
          if (question.type === "multiple-choice") {
            await db.addResponse(question.id, attendee.id, answer as number, undefined, attendee.name);
          } else {
            await db.addResponse(question.id, attendee.id, undefined, answer as string, attendee.name);
          }
        } catch (err) {
          console.error("Failed to save response:", err);
        }
      }
    }

  };

  const allAnswered = questions.every(q => answers[q.id] !== undefined);
  const answeredCount = Object.keys(answers).length;

  if (loading || !attendee) {
    return (
      <div className="min-h-screen bg-[#0a0c14] flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#0a0c14] flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md"
        >
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-green-500/20 flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
          <h1 style={{ fontSize: "1.75rem", fontWeight: 600 }} className="mb-3">
            Response Received
          </h1>
          <p className="text-muted-foreground" style={{ fontSize: "1rem" }}>
            Thank you for your participation!
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0c14]">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="sticky top-0 z-50 bg-[#0a0c14]/80 backdrop-blur-xl border-b border-border"
      >
        <div className="px-6 py-4 flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 rounded-xl hover:bg-secondary transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 style={{ fontSize: "1.125rem", fontWeight: 600 }}>All Questions</h2>
          <span className="ml-auto text-muted-foreground" style={{ fontSize: "0.875rem" }}>
            {answeredCount} / {questions.length} answered
          </span>
        </div>
      </motion.div>

      <div className="px-6 py-8 pb-32 max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="mb-2" style={{ fontSize: "1.5rem", fontWeight: 600 }}>
            Answer All Questions
          </h1>
          <p className="text-muted-foreground" style={{ fontSize: "0.9375rem" }}>
            Please answer all questions below and submit at the end
          </p>
        </div>

        <div className="space-y-6">
          {questions.map((question, index) => (
            <motion.div
              key={question.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="p-5 bg-secondary/30 border border-border rounded-2xl"
            >
              <div className="flex items-start gap-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                  <span className="text-primary font-semibold">{index + 1}</span>
                </div>
                <p style={{ fontSize: "1rem", fontWeight: 500 }}>
                  {question.text}
                </p>
              </div>

              {question.type === "multiple-choice" && question.options && (
                <div className="space-y-2 ml-11">
                  {question.options.map((option, optIndex) => (
                    <button
                      key={optIndex}
                      onClick={() => handleAnswerSelect(question.id, optIndex)}
                      className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                        answers[question.id] === optIndex
                          ? "bg-primary/10 border-primary"
                          : "bg-transparent border-border hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          answers[question.id] === optIndex ? "border-primary bg-primary" : "border-muted-foreground"
                        }`}>
                          {answers[question.id] === optIndex && (
                            <div className="w-2 h-2 rounded-full bg-white" />
                          )}
                        </div>
                        <span>{option}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {question.type === "text" && (
                <div className="ml-11">
                  <textarea
                    value={(answers[question.id] as string) || ""}
                    onChange={(e) => handleAnswerSelect(question.id, e.target.value)}
                    placeholder="Enter your response..."
                    className="w-full p-4 bg-transparent border border-border rounded-xl focus:outline-none focus:border-primary resize-none"
                    rows={3}
                  />
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {questions.length > 0 && (
          <div className="fixed bottom-0 left-0 right-0 p-4 bg-[#0a0c14]/80 backdrop-blur-xl border-t border-border">
            <div className="max-w-2xl mx-auto">
              <button
                onClick={handleSubmitAll}
                disabled={!allAnswered || submitted}
                className={`w-full py-4 rounded-xl font-semibold transition-all ${
                  allAnswered && !submitted
                    ? "bg-primary hover:bg-primary/90 text-white"
                    : "bg-secondary/50 text-muted-foreground cursor-not-allowed"
                }`}
                style={{ fontSize: "1rem" }}
              >
                {allAnswered ? "Submit All Answers" : `Answer ${questions.length - answeredCount} more question${questions.length - answeredCount > 1 ? "s" : ""}`}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
