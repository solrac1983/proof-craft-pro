import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { invokeFunction } from "@/lib/invokeFunction";
import { useAuth } from "@/hooks/useAuth";
import { Simulado, SimuladoSubject } from "@/hooks/useSimulados";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { 
  Loader2, UserPlus, Trophy, CheckCircle2, XCircle, Trash2, Camera, Upload, 
  Users, Weight, ChartBar, Info, Star, Search, PieChart, TrendingUp,
  ArrowRight, Plus, Download
} from "lucide-react";
import BatchCorrectionDialog from "./BatchCorrectionDialog";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface Student {
  id: string;
  name: string;
  roll_number: string;
  class_group: string;
}

interface SimuladoResult {
  id: string;
  simulado_id: string;
  student_id: string;
  answers: Record<string, string>;
  score: number;
  correct_count: number;
  wrong_count: number;
  total_questions: number;
  student_name?: string;
  student_roll?: string;
}

function parseAnswerKey(subjects: SimuladoSubject[]): Record<number, string> {
  const key: Record<number, string> = {};
  let currentQ = 1;
  for (const s of subjects) {
    if (s.type === "discursiva") continue;
    if (!s.answer_key?.trim()) {
      currentQ += s.question_count;
      continue;
    }
    const raw = s.answer_key.trim();
    const pairs = raw.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
    let offset = 0;
    for (const pair of pairs) {
      const matchNum = pair.match(/^(\d+)\s*[-).:\s]+\s*([A-Ea-e])/);
      if (matchNum) {
        const qNum = parseInt(matchNum[1]);
        key[qNum] = matchNum[2].toUpperCase();
      } else {
        const matchLetter = pair.match(/^([A-Ea-e])$/);
        if (matchLetter) {
          key[currentQ + offset] = matchLetter[1].toUpperCase();
          offset++;
        }
      }
    }
    currentQ += s.question_count;
  }
  return key;
}

interface Props {
  simulados: Simulado[];
}

export default function CorrectionsTab({ simulados }: Props) {
  const { profile } = useAuth();
  const [selectedSimId, setSelectedSimId] = useState<string>("");
  const [students, setStudents] = useState<Student[]>([]);
  const [results, setResults] = useState<SimuladoResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [batchDialogOpen, setBatchDialogOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [manualAnswers, setManualAnswers] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [aiProcessing, setAiProcessing] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [aiCorrectionPreview, setAiCorrectionPreview] = useState<{ correct: number; wrong: number; blank: number; score: number } | null>(null);
  const [useWeights, setUseWeights] = useState(false);
  const [subjectWeights, setSubjectWeights] = useState<Record<string, number>>({});

  const selectedSim = simulados.find(s => s.id === selectedSimId);
  const answerKey = selectedSim ? parseAnswerKey(selectedSim.subjects) : {};
  const totalQ = selectedSim
    ? selectedSim.subjects.filter(s => s.type !== "discursiva").reduce((sum, s) => sum + s.question_count, 0)
    : 0;

  // Initialize weights when simulado changes
  useEffect(() => {
    if (selectedSim) {
      const weights: Record<string, number> = {};
      selectedSim.subjects.filter(s => s.type !== "discursiva").forEach(s => {
        weights[s.subject_name] = subjectWeights[s.subject_name] ?? 1;
      });
      setSubjectWeights(weights);
    }
  }, [selectedSimId]);

  const fetchStudents = useCallback(async () => {
    if (!profile?.company_id) return;
    const { data } = await (supabase as any)
      .from("students")
      .select("id, name, roll_number, class_group")
      .eq("company_id", profile.company_id)
      .order("name");
    setStudents(data || []);
  }, [profile?.company_id]);

  const fetchResults = useCallback(async () => {
    if (!selectedSimId) return;
    setLoading(true);
    const { data } = await (supabase as any)
      .from("simulado_results")
      .select("*")
      .eq("simulado_id", selectedSimId)
      .order("score", { ascending: false });

    const enriched: SimuladoResult[] = (data || []).map((r: any) => {
      const student = students.find(s => s.id === r.student_id);
      return {
        ...r,
        answers: r.answers || {},
        student_name: student?.name || "Aluno desconhecido",
        student_roll: student?.roll_number || "",
      };
    });
    setResults(enriched);
    setLoading(false);
  }, [selectedSimId, students]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);
  useEffect(() => { if (selectedSimId && students.length > 0) fetchResults(); }, [selectedSimId, students, fetchResults]);

  const openAddResult = () => {
    setSelectedStudentId("");
    setManualAnswers({});
    setAiCorrectionPreview(null);
    setAddDialogOpen(true);
  };

  const gradeAndSave = async () => {
    if (!selectedStudentId || !selectedSimId) {
      toast({ title: "Selecione um aluno.", variant: "destructive" });
      return;
    }

    let correct = 0;
    let wrong = 0;
    let weightedCorrect = 0;
    let weightedTotal = 0;

    if (selectedSim && useWeights) {
      let qNum = 1;
      for (const s of selectedSim.subjects) {
        if (s.type === "discursiva") continue;
        const w = subjectWeights[s.subject_name] ?? 1;
        for (let i = 0; i < s.question_count; i++) {
          const studentAnswer = manualAnswers[String(qNum)]?.toUpperCase();
          const correctAnswer = answerKey[qNum];
          if (studentAnswer) {
            if (correctAnswer && studentAnswer === correctAnswer) {
              correct++;
              weightedCorrect += w;
            } else {
              wrong++;
            }
          }
          weightedTotal += w;
          qNum++;
        }
      }
    } else {
      for (let q = 1; q <= totalQ; q++) {
        const studentAnswer = manualAnswers[String(q)]?.toUpperCase();
        const correctAnswer = answerKey[q];
        if (!studentAnswer) continue;
        if (correctAnswer && studentAnswer === correctAnswer) {
          correct++;
        } else {
          wrong++;
        }
      }
    }

    const score = useWeights && weightedTotal > 0
      ? Math.round((weightedCorrect / weightedTotal) * 1000) / 10
      : totalQ > 0 ? Math.round((correct / totalQ) * 1000) / 10 : 0;

    setSaving(true);
    const { data: resultData, error } = await (supabase as any)
      .from("simulado_results")
      .upsert({
        simulado_id: selectedSimId,
        student_id: selectedStudentId,
        answers: manualAnswers,
        score,
        correct_count: correct,
        wrong_count: wrong,
        total_questions: totalQ,
        updated_at: new Date().toISOString(),
      }, { onConflict: "simulado_id,student_id" })
      .select("id")
      .single();

    if (error) {
      toast({ title: "Erro ao salvar resultado.", description: error.message, variant: "destructive" });
    } else {
      // Sync with grades table
      const student = students.find(s => s.id === selectedStudentId);
      if (profile?.company_id && resultData?.id) {
        await (supabase as any).from("grades").upsert({
          student_id: selectedStudentId,
          company_id: profile.company_id,
          subject_id: null,
          class_group: student?.class_group || "",
          grade_type: "simulado",
          bimester: "1",
          score: score / 10,
          max_score: 10,
          evaluation_name: selectedSim?.title || "Simulado",
          simulado_result_id: resultData.id,
          recorded_by: profile.id,
        }, { onConflict: "simulado_result_id" }).then(({ error: gradeErr }: any) => {
          if (gradeErr) console.error("Erro ao sincronizar nota do simulado:", gradeErr);
        });
      }
      toast({ title: `Resultado salvo! Nota: ${score}%` });
      setAddDialogOpen(false);
      fetchResults();
    }
    setSaving(false);
  };

  const deleteResult = async (id: string) => {
    await (supabase as any).from("simulado_results").delete().eq("id", id);
    toast({ title: "Resultado removido." });
    fetchResults();
  };

  const downloadRanking = () => {
    if (results.length === 0) return;
    
    const headers = ["Posição", "Aluno", "Nº Chamada", "Acertos", "Erros", "Nota %"];
    const rows = results.map((r, i) => [
      `${i + 1}º`,
      r.student_name,
      r.student_roll || "",
      r.correct_count,
      r.wrong_count,
      `${r.score}%`
    ]);
    
    const csvContent = [headers, ...rows].map(row => row.join(";")).join("\n");
    const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `ranking_${selectedSim?.title || "simulado"}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // AI photo reading
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Selecione uma imagem.", variant: "destructive" });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({ title: "Imagem muito grande (máx 10MB).", variant: "destructive" });
      return;
    }

    setAiProcessing(true);
    setAiProgress(20);

    try {
      // Convert to base64
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);

      setAiProgress(40);

      const { data, error } = await invokeFunction<{ answers?: Record<string, string>; roll_number?: string; error?: string }>("read-answer-sheet", {
        body: {
          image_base64: base64,
          total_questions: totalQ,
          alternatives_count: 5,
        },
        silent: true,
      });

      setAiProgress(80);

      if (error) {
        throw new Error(error.message);
      }

      if (data?.answers) {
        const answers: Record<string, string> = {};
        const rawAnswers = data.answers || {};
        for (const [k, v] of Object.entries(rawAnswers)) {
          const val = String(v).toUpperCase();
          if (val !== "X") {
            answers[k] = val;
          }
        }
        setManualAnswers(answers);
        
        // Auto-select student by roll_number
        if (data.roll_number && !selectedStudentId) {
          const rollNum = String(data.roll_number).replace(/_+$/, "");
          const matched = students.find(s => s.roll_number === rollNum);
          if (matched) {
            setSelectedStudentId(matched.id);
            toast({ title: `Aluno identificado: ${matched.name} (Nº ${matched.roll_number})` });
          }
        }
        
        // Auto-grade preview
        let correct = 0, wrong = 0, blank = 0;
        for (let q = 1; q <= totalQ; q++) {
          const studentAns = answers[String(q)];
          const correctAns = answerKey[q];
          if (!studentAns) { blank++; continue; }
          if (correctAns && studentAns === correctAns) correct++;
          else wrong++;
        }
        const previewScore = totalQ > 0 ? Math.round((correct / totalQ) * 1000) / 10 : 0;
        setAiCorrectionPreview({ correct, wrong, blank, score: previewScore });

        const filledCount = Object.keys(answers).length;
        toast({ 
          title: `✅ IA leu ${filledCount} de ${totalQ} respostas!`,
          description: `Pré-correção: ${correct} acertos, ${wrong} erros. Revise antes de salvar.`,
        });
      }

      setAiProgress(100);
    } catch (err: any) {
      console.error("AI read error:", err);
      toast({ 
        title: "Erro na leitura por IA", 
        description: err.message || "Tente novamente com uma foto mais nítida.",
        variant: "destructive" 
      });
    } finally {
      setAiProcessing(false);
      setAiProgress(0);
      // Reset file input
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Build question ranges for display
  const questionSubjects: { num: number; subject: string }[] = [];
  if (selectedSim) {
    let q = 1;
    for (const s of selectedSim.subjects) {
      if (s.type === "discursiva") continue;
      for (let i = 0; i < s.question_count; i++) {
        questionSubjects.push({ num: q, subject: s.subject_name });
        q++;
      }
    }
  }

  const avgScore = results.length > 0
    ? Math.round(results.reduce((sum, r) => sum + r.score, 0) / results.length * 10) / 10
    : 0;
  const maxScore = results.length > 0 ? Math.max(...results.map(r => r.score)) : 0;
  const minScore = results.length > 0 ? Math.min(...results.map(r => r.score)) : 0;

  const participationRate = students.length > 0 
    ? Math.round((results.length / students.length) * 100) 
    : 0;

  const subjectAverages = useMemo(() => {
    if (!selectedSim || results.length === 0) return [];
    const stats: Record<string, { correct: number; total: number }> = {};
    
    results.forEach(res => {
      let qNum = 1;
      selectedSim.subjects.forEach(s => {
        if (s.type === "discursiva") return;
        if (!stats[s.subject_name]) stats[s.subject_name] = { correct: 0, total: 0 };
        
        for (let i = 0; i < s.question_count; i++) {
          const studentAns = res.answers[String(qNum)]?.toUpperCase();
          const correctAns = answerKey[qNum];
          if (studentAns && correctAns && studentAns === correctAns) {
            stats[s.subject_name].correct++;
          }
          stats[s.subject_name].total++;
          qNum++;
        }
      });
    });
    
    return Object.entries(stats).map(([name, data]) => ({
      name,
      average: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0
    }));
  }, [selectedSim, results, answerKey]);

  return (
    <div className="space-y-6">
      {/* Selector */}
      <div className="flex items-center gap-4 flex-wrap">
        <div className="space-y-1 min-w-[300px]">
          <Label className="text-xs text-muted-foreground">Selecione o simulado</Label>
          <Select value={selectedSimId} onValueChange={setSelectedSimId}>
            <SelectTrigger><SelectValue placeholder="Escolha um simulado" /></SelectTrigger>
            <SelectContent>
              {simulados.map(s => (
                <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {selectedSimId && (
          <div className="flex gap-2 mt-5">
            <Button onClick={openAddResult} className="gap-2 shadow-sm hover:scale-[1.02] active:scale-[0.98] transition-all">
              <UserPlus className="h-4 w-4" /> Lançar Resultado
            </Button>
            <Button onClick={() => setBatchDialogOpen(true)} variant="outline" className="gap-2 hover:bg-muted/60 transition-colors">
              <Users className="h-4 w-4" /> Correção em Lote
            </Button>
            {results.length > 0 && (
              <Button onClick={downloadRanking} variant="ghost" className="gap-2 text-muted-foreground hover:text-primary transition-colors">
                <Download className="h-4 w-4" /> Exportar Ranking
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Weight configuration */}
      {selectedSimId && selectedSim && (
        <Card className="p-4 border-border/60">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Weight className="h-4 w-4 text-primary" />
              <Label className="text-sm font-bold uppercase tracking-wider">Pesos por disciplina</Label>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">Ativar pesos</Label>
              <Switch checked={useWeights} onCheckedChange={setUseWeights} />
            </div>
          </div>
          {useWeights && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {selectedSim.subjects.filter(s => s.type !== "discursiva").map(s => (
                <div key={s.id} className="flex items-center gap-2 p-2 rounded-lg bg-muted/30 border border-border/40">
                  <Label className="text-xs flex-1 truncate font-medium" title={s.subject_name}>{s.subject_name}</Label>
                  <Input
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    value={subjectWeights[s.subject_name] ?? 1}
                    onChange={(e) => setSubjectWeights(prev => ({ ...prev, [s.subject_name]: parseFloat(e.target.value) || 0 }))}
                    className="h-7 w-14 text-xs text-center font-bold bg-background"
                  />
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {!selectedSimId && (
        <Card className="flex flex-col items-center justify-center py-20 text-center bg-muted/5 border-dashed border-2">
          <div className="p-5 rounded-full bg-muted/20 mb-4 animate-bounce">
            <Trophy className="h-12 w-12 text-muted-foreground/30" />
          </div>
          <h3 className="text-lg font-bold text-foreground/80 tracking-tight">Nenhum simulado selecionado</h3>
          <p className="text-sm text-muted-foreground max-w-[320px] mt-1 mx-auto">
            Selecione um simulado acima para visualizar o ranking de alunos, estatísticas de desempenho e lançar novas correções.
          </p>
        </Card>
      )}

      {selectedSimId && !loading && (
        <>
          {/* Stats */}
          {results.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { 
                  label: "Participação", 
                  value: `${participationRate}%`, 
                  sub: `${results.length} de ${students.length} alunos`,
                  icon: Users,
                  color: "text-blue-600",
                  progress: participationRate
                },
                { 
                  label: "Média Geral", 
                  value: `${avgScore}%`, 
                  sub: "Média da turma",
                  icon: TrendingUp,
                  color: "text-primary",
                  progress: avgScore
                },
                { 
                  label: "Maior Nota", 
                  value: `${maxScore}%`, 
                  sub: "Melhor desempenho",
                  icon: Trophy,
                  color: "text-emerald-600",
                  progress: maxScore
                },
                { 
                  label: "Menor Nota", 
                  value: `${minScore}%`, 
                  sub: "Menor desempenho",
                  icon: Info,
                  color: "text-red-600",
                  progress: minScore
                },
              ].map((stat, i) => (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={i}
                >
                  <Card className="p-4 flex flex-col h-full border-border/60 hover:shadow-md transition-shadow group">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{stat.label}</span>
                      <div className={cn("p-1.5 rounded-lg bg-muted group-hover:bg-primary/10 transition-colors", stat.color)}>
                        <stat.icon className="h-4 w-4" />
                      </div>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <span className={cn("text-2xl font-bold font-display", stat.color)}>{stat.value}</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-medium mt-1">{stat.sub}</p>
                    <Progress value={stat.progress} className="h-1.5 mt-4" />
                  </Card>
                </motion.div>
              ))}
            </div>
          )}

          {/* Subject breakdown */}
          {results.length > 0 && subjectAverages.length > 0 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="p-5 border-primary/20 bg-primary/5">
                <div className="flex items-center gap-2 mb-4">
                  <PieChart className="h-5 w-5 text-primary" />
                  <h3 className="font-bold text-sm uppercase tracking-wider text-primary">Desempenho Médio por Disciplina</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {subjectAverages.map((sub, i) => (
                    <div key={i} className="space-y-2">
                      <div className="flex justify-between items-center text-xs font-bold">
                        <span className="truncate max-w-[140px]" title={sub.name}>{sub.name}</span>
                        <span className={cn(
                          sub.average >= 70 ? "text-emerald-600" : sub.average >= 50 ? "text-amber-600" : "text-red-600"
                        )}>
                          {sub.average}%
                        </span>
                      </div>
                      <Progress 
                        value={sub.average} 
                        className="h-1.5"
                      />
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>
          )}

          {/* Ranking table */}
          {results.length > 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
            >
              <Card className="overflow-hidden border-border/60 shadow-sm">
                <CardHeader className="pb-3 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Star className="h-5 w-5 text-amber-500 fill-amber-500" /> 
                      <span className="font-display font-bold text-foreground/80">Classificação Geral</span>
                    </CardTitle>
                    <Badge variant="outline" className="font-bold bg-background shadow-none border-border/40">
                      {results.length} Alunos Avaliados
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-muted/10 text-muted-foreground text-[10px] uppercase tracking-widest font-bold">
                          <th className="px-4 py-3 text-center w-16"># Pos</th>
                          <th className="px-4 py-3 text-left">Aluno</th>
                          <th className="px-4 py-3 text-center">Nº Chamada</th>
                          <th className="px-4 py-3 text-center">Acertos</th>
                          <th className="px-4 py-3 text-center">Erros</th>
                          <th className="px-4 py-3 text-center">Nota Final</th>
                          <th className="px-4 py-3 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {results.map((r, i) => (
                          <tr key={r.id} className="group hover:bg-primary/5 transition-colors duration-200">
                            <td className="px-4 py-3.5 text-center font-bold">
                              {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}º`}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-col">
                                <span className="font-bold text-foreground group-hover:text-primary transition-colors">{r.student_name}</span>
                                <span className="text-[10px] text-muted-foreground uppercase font-medium">{selectedSim?.class_groups.join(", ")}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-center text-muted-foreground font-mono font-medium">{r.student_roll || "—"}</td>
                            <td className="px-4 py-3.5 text-center">
                              <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold shadow-none">
                                <CheckCircle2 className="h-3 w-3 mr-1" /> {r.correct_count}
                              </Badge>
                            </td>
                            <td className="px-4 py-3.5 text-center">
                              <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20 font-bold shadow-none">
                                <XCircle className="h-3 w-3 mr-1" /> {r.wrong_count}
                              </Badge>
                            </td>
                            <td className="px-4 py-3.5 text-center">
                              <div className="flex flex-col items-center gap-1">
                                <span className={cn(
                                  "font-bold text-lg font-display",
                                  r.score >= 70 ? "text-emerald-600" : r.score >= 50 ? "text-amber-600" : "text-destructive"
                                )}>
                                  {r.score}%
                                </span>
                                <Progress value={r.score} className="w-12 h-1" />
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10" 
                                      onClick={() => deleteResult(r.id)}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>Excluir resultado</TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <Card className="flex flex-col items-center justify-center py-16 text-center bg-muted/5 border-dashed border-2">
              <div className="p-4 rounded-full bg-muted/20 mb-3">
                <Users className="h-10 w-10 text-muted-foreground/30" />
              </div>
              <h3 className="text-base font-bold text-foreground/70 tracking-tight">Nenhum resultado lançado</h3>
              <p className="text-xs text-muted-foreground max-w-[280px] mt-1 mx-auto">
                Lance as notas dos alunos manualmente ou através de nossa correção inteligente por foto.
              </p>
              <Button variant="outline" size="sm" className="mt-5 gap-2" onClick={openAddResult}>
                <Plus className="h-4 w-4" /> Começar Lançamento
              </Button>
            </Card>
          )}
        </>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest animate-pulse">Carregando dados...</p>
        </div>
      )}

      {/* Manual entry dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-primary" /> Lançar Resultado Individual
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6 pt-2">
            <div className="space-y-2">
              <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Selecionar Aluno</Label>
              <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                <SelectTrigger className="bg-card"><SelectValue placeholder="Escolha um aluno da lista" /></SelectTrigger>
                <SelectContent>
                  {students.map(s => (
                    <SelectItem key={s.id} value={s.id}>{s.name} {s.roll_number ? `(Nº ${s.roll_number})` : ""} — {s.class_group || "S/T"}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Separator />

            {/* AI Photo Upload Section */}
            <Card className="border-dashed border-2 border-primary/30 bg-primary/5 overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-center gap-4 mb-4">
                  <div className="p-2.5 rounded-xl bg-primary text-white shadow-md">
                    <Camera className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm text-primary">Correção Instantânea por IA</p>
                    <p className="text-xs text-muted-foreground">Envie uma foto da folha de respostas e deixe o SmartTest fazer o trabalho pesado.</p>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={handlePhotoUpload}
                  disabled={aiProcessing}
                />

                {aiProcessing ? (
                  <div className="space-y-3 mt-4">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-primary">
                      <span className="flex items-center gap-2 animate-pulse"><Loader2 className="h-3 w-3 animate-spin" /> Analisando respostas...</span>
                      <span>{aiProgress}%</span>
                    </div>
                    <Progress value={aiProgress} className="h-2" />
                  </div>
                ) : (
                  <div className="flex gap-3 mt-4">
                    <Button
                      variant="default"
                      size="sm"
                      className="gap-2 flex-1 h-10 shadow-sm font-bold"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Camera className="h-4 w-4" /> Tirar Foto Agora
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 flex-1 h-10 font-bold bg-background"
                      onClick={() => {
                        if (fileInputRef.current) {
                          fileInputRef.current.removeAttribute("capture");
                          fileInputRef.current.click();
                          // Restore capture for next time
                          setTimeout(() => fileInputRef.current?.setAttribute("capture", "environment"), 100);
                        }
                      }}
                    >
                      <Upload className="h-4 w-4" /> Selecionar Arquivo
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* AI Correction Preview Summary */}
            <AnimatePresence>
              {aiCorrectionPreview && Object.keys(answerKey).length > 0 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                >
                  <Card className="border-emerald-500/40 bg-emerald-500/5">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <p className="font-bold text-sm flex items-center gap-2 text-emerald-700">
                          <CheckCircle2 className="h-4 w-4" /> Leitura da IA Concluída
                        </p>
                        <Badge className="bg-emerald-500 text-white font-bold">{aiCorrectionPreview.score}%</Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-4 text-center">
                        <div className="p-2 rounded-lg bg-background border border-emerald-100">
                          <p className="text-xl font-bold text-emerald-600">{aiCorrectionPreview.correct}</p>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase">Acertos</p>
                        </div>
                        <div className="p-2 rounded-lg bg-background border border-emerald-100">
                          <p className="text-xl font-bold text-destructive">{aiCorrectionPreview.wrong}</p>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase">Erros</p>
                        </div>
                        <div className="p-2 rounded-lg bg-background border border-emerald-100">
                          <p className="text-xl font-bold text-muted-foreground">{aiCorrectionPreview.blank}</p>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase">Em Branco</p>
                        </div>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-3 font-medium text-center italic">
                        As respostas foram preenchidas automaticamente abaixo. Verifique antes de salvar.
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            <Separator />
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  Lançamento de Respostas ({totalQ})
                </Label>
                {Object.keys(answerKey).length > 0 ? (
                  <Badge variant="outline" className="text-[10px] font-bold bg-emerald-50 text-emerald-600 border-emerald-200">
                    <CheckCircle2 className="h-3 w-3 mr-1" /> Gabarito Ativo
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] font-bold bg-amber-50 text-amber-600 border-amber-200">
                    <Info className="h-3 w-3 mr-1" /> Gabarito Pendente
                  </Badge>
                )}
              </div>
              
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-x-2 gap-y-3">
                {questionSubjects.map(({ num, subject }) => {
                  const studentAns = manualAnswers[String(num)]?.toUpperCase();
                  const correctAns = answerKey[num];
                  const isCorrect = studentAns && correctAns && studentAns === correctAns;
                  const isWrong = studentAns && correctAns && studentAns !== correctAns;
                  
                  return (
                    <div key={num} className="space-y-1">
                      <Label className="text-[10px] font-bold text-muted-foreground block text-center truncate" title={subject}>
                        Q{num}
                      </Label>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Input
                              className={cn(
                                "text-center h-9 text-sm font-bold uppercase p-0 focus-visible:ring-primary transition-all rounded-md shadow-none",
                                isCorrect ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20" : 
                                isWrong ? "border-destructive bg-destructive/5 text-destructive dark:bg-destructive/10" : "bg-muted/40 border-border/60"
                              )}
                              maxLength={1}
                              value={manualAnswers[String(num)] || ""}
                              onChange={(e) => setManualAnswers(prev => ({ ...prev, [String(num)]: e.target.value.toUpperCase() }))}
                              placeholder="—"
                            />
                          </TooltipTrigger>
                          <TooltipContent className="text-[10px]">
                            {subject}{correctAns ? ` • Gabarito: ${correctAns}` : ""}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      {isWrong && correctAns && (
                        <p className="text-[9px] text-center text-emerald-600 font-bold animate-in fade-in zoom-in">{correctAns}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <DialogFooter className="bg-muted/30 p-4 -m-6 mt-6 rounded-b-lg border-t border-border/60">
            <Button variant="ghost" onClick={() => setAddDialogOpen(false)} className="font-bold">Cancelar</Button>
            <Button onClick={gradeAndSave} disabled={saving || aiProcessing} className="gap-2 font-bold px-6 shadow-md">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} 
              Confirmar e Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Batch correction dialog */}
      <BatchCorrectionDialog
        open={batchDialogOpen}
        onOpenChange={setBatchDialogOpen}
        simuladoId={selectedSimId}
        simuladoTitle={selectedSim?.title}
        totalQuestions={totalQ}
        answerKey={answerKey}
        students={students}
        onSaved={fetchResults}
      />
    </div>
  );
}
