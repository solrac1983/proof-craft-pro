import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useSimulados, Simulado, SimuladoSubject } from "@/hooks/useSimulados";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import {
  Plus, BookOpen, ClipboardList, Trophy, Search,
  LayoutGrid, List, ArrowUpDown, ArrowUp, ArrowDown,
  SlidersHorizontal, Clock, FileText, Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DashboardSkeleton } from "@/components/DashboardSkeleton";
import AnswerSheetGenerator from "@/components/simulados/AnswerSheetGenerator";
import AnswerKeyEditor from "@/components/simulados/AnswerKeyEditor";
import CorrectionsTab from "@/components/simulados/CorrectionsTab";
const StandaloneSimuladosTab = lazy(() => import("@/components/simulados/StandaloneSimuladosTab"));
import SimuladoCreateForm from "@/components/simulados/SimuladoCreateForm";
import SimuladoCard from "@/components/simulados/SimuladoCard";
import { RevisionDialog, AnnouncementDialog } from "@/components/simulados/SimuladoDialogs";
import SimuladoEditDialog from "@/components/simulados/SimuladoEditDialog";
import { generateEditableFile, generateConsolidatedPDF, generateAnswerKeyPDF } from "@/components/simulados/SimuladoPDFGenerator";
import { statusLabels } from "@/components/simulados/SimuladoConstants";

type ViewMode = "grid" | "list";
type SortField = "deadline" | "created_at" | "title" | "status";
type SortDir = "asc" | "desc";
type SimStatus = "all" | "draft" | "sent" | "in_progress" | "complete";

const statusFilters: { label: string; value: SimStatus }[] = [
  { label: "Todas", value: "all" },
  { label: "Rascunho", value: "draft" },
  { label: "Enviados", value: "sent" },
  { label: "Em andamento", value: "in_progress" },
  { label: "Completos", value: "complete" },
];

const sortOptions: { label: string; value: SortField }[] = [
  { label: "Prazo", value: "deadline" },
  { label: "Criação", value: "created_at" },
  { label: "Título", value: "title" },
  { label: "Status", value: "status" },
];

const statusOrder: Record<string, number> = {
  draft: 0, sent: 1, in_progress: 2, complete: 3,
};

export default function SimuladosPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { role } = useAuth();
  const {
    simulados, teachers, classGroups, subjects, loading, hasMore, loadMore, createSimulado,
    updateSubjectStatus,
    updateAnnouncement, updateSimuladoStatus, deleteSimulado, updateSimulado,
  } = useSimulados();

  const isCoordinator = role === "admin" || role === "coordinator" || role === "super_admin";
  const isProfessor = role === "professor";

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<SimStatus>("all");
  const [sortField, setSortField] = useState<SortField>("deadline");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  // Dialog states
  const [revisionSubject, setRevisionSubject] = useState<SimuladoSubject | null>(null);
  const [announcementSimId, setAnnouncementSimId] = useState<string | null>(null);
  const [announcementInitialText, setAnnouncementInitialText] = useState("");
  const [answerSheetSim, setAnswerSheetSim] = useState<Simulado | null>(null);
  const [answerKeySim, setAnswerKeySim] = useState<Simulado | null>(null);
  const [editingSim, setEditingSim] = useState<Simulado | null>(null);

  // Auto-open subject editor from query param (deep link from profile)
  useEffect(() => {
    if (loading) return;
    const editSubjectId = searchParams.get("editSubject");
    if (editSubjectId) {
      navigate(`/provas/editor/sim-subject-${editSubjectId}`);
      searchParams.delete("editSubject");
      setSearchParams(searchParams, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  // Filtered & sorted simulados
  const results = useMemo(() => {
    const filtered = simulados.filter((sim) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        sim.title.toLowerCase().includes(q) ||
        sim.class_groups.some((c) => c.toLowerCase().includes(q)) ||
        sim.subjects.some((s) =>
          s.subject_name.toLowerCase().includes(q) ||
          (s.teacher_name || "").toLowerCase().includes(q)
        );
      const matchesStatus = statusFilter === "all" || sim.status === statusFilter;
      return matchesSearch && matchesStatus;
    });

    filtered.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "deadline":
          cmp = (new Date(a.deadline || "9999").getTime()) - (new Date(b.deadline || "9999").getTime());
          break;
        case "created_at":
          cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
        case "title":
          cmp = a.title.localeCompare(b.title, "pt-BR");
          break;
        case "status":
          cmp = (statusOrder[a.status] ?? 99) - (statusOrder[b.status] ?? 99);
          break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return filtered;
  }, [simulados, search, statusFilter, sortField, sortDir]);

  // Quick stats
  const draftCount = simulados.filter((s) => s.status === "draft").length;
  const sentCount = simulados.filter((s) => s.status === "sent").length;
  const inProgressCount = simulados.filter((s) => s.status === "in_progress").length;
  const completeCount = simulados.filter((s) => s.status === "complete").length;

  if (loading) return <DashboardSkeleton />;

  /* ---- Handlers ---- */
  const handleProfessorEdit = (sub: SimuladoSubject) => {
    navigate(`/provas/editor/sim-subject-${sub.id}`);
  };

  const handleApprove = async (subjectId: string) => {
    await updateSubjectStatus(subjectId, "approved");
    toast({ title: "Disciplina aprovada!" });
  };

  const handleRequestRevision = async (subjectId: string, notes: string) => {
    await updateSubjectStatus(subjectId, "revision_requested", notes);
    toast({ title: "Revisão solicitada ao professor." });
  };

  const handleApproveAll = async (sim: Simulado) => {
    const pending = sim.subjects.filter((s) => s.status !== "approved");
    await Promise.all(pending.map((sub) => updateSubjectStatus(sub.id, "approved")));
    await updateSimuladoStatus(sim.id, "complete");
    toast({ title: `${pending.length} disciplina(s) aprovada(s). Simulado finalizado!` });
  };

  const handleAnnouncement = async (simId: string, text: string) => {
    await updateAnnouncement(simId, text);
    toast({ title: "Comunicado salvo!" });
  };

  const handleGeneratePDF = (sim: Simulado) => {
    if (!generateConsolidatedPDF(sim)) {
      toast({ title: "Nenhuma disciplina aprovada ou pop-ups bloqueados.", variant: "destructive" });
    }
  };

  const handleGenerateAnswerKey = (sim: Simulado) => {
    if (!generateAnswerKeyPDF(sim)) {
      toast({ title: "Nenhuma disciplina aprovada ou pop-ups bloqueados.", variant: "destructive" });
    }
  };

  const handleCreate = async (data: Parameters<typeof createSimulado>[0]) => {
    await createSimulado(data);
    setShowNew(false);
    toast({ title: "Simulado criado com sucesso!" });
  };

  const handleEdit = (sim: Simulado) => {
    setEditingSim(sim);
  };

  const handleSaveEdit = async (simId: string, data: Parameters<typeof updateSimulado>[1]) => {
    await updateSimulado(simId, data);
    toast({ title: `Simulado atualizado com sucesso!` });
  };

  const handleDelete = async (sim: Simulado) => {
    await deleteSimulado(sim.id);
    toast({ title: `Simulado "${sim.title}" excluído com sucesso.` });
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  /* ---- Render list ---- */
  const renderSimuladosList = () => (
    <div className="space-y-4">
      {/* Quick stats with modern cards - Same as DemandsPage */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total", value: simulados.length, icon: ClipboardList, light: "bg-blue-500/10", text: "text-blue-600" },
          { label: "Rascunhos", value: draftCount, icon: FileText, light: "bg-muted/50", text: "text-muted-foreground" },
          { label: "Em andamento", value: inProgressCount, icon: Clock, light: "bg-amber-500/10", text: "text-amber-600" },
          { label: "Finalizados", value: completeCount, icon: Trophy, light: "bg-emerald-500/10", text: "text-emerald-600" },
        ].map((stat, i) => (
          <div key={i} className="surface-elevated p-4 flex items-center gap-4 animate-fade-in border-none shadow-sm" style={{ animationDelay: `${i * 100}ms` }}>
            <div className={cn("h-12 w-12 rounded-2xl flex items-center justify-center shrink-0", stat.light)}>
              <stat.icon className={cn("h-6 w-6", stat.text)} />
            </div>
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-tight">{stat.label}</p>
              <h4 className="text-2xl font-black text-foreground">{stat.value}</h4>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar - Standardized with DemandsPage style */}
      <div className="surface-elevated p-5 space-y-5 border-none shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            {/* Search */}
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar título, disciplina..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-11 bg-secondary/50 border-none focus-visible:ring-primary/20 rounded-xl font-medium"
              />
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <Select value={sortField} onValueChange={(v) => setSortField(v as SortField)}>
                <SelectTrigger className="w-full md:w-[150px] h-11 bg-secondary/50 border-none rounded-xl font-medium">
                  <div className="flex items-center gap-2">
                    <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                    <SelectValue placeholder="Ordenar" />
                  </div>
                </SelectTrigger>
                <SelectContent className="rounded-xl border-none shadow-xl">
                  {sortOptions.map((s) => (
                    <SelectItem key={s.value} value={s.value} className="rounded-lg">
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                variant="secondary"
                size="icon"
                className="h-11 w-11 rounded-xl bg-secondary/50 hover:bg-secondary/80"
                onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
                title={sortDir === "asc" ? "Crescente" : "Decrescente"}
              >
                {sortDir === "asc" ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end">
            <span className="text-xs font-bold text-muted-foreground uppercase mr-2">Visualização</span>
            <div className="flex p-1 bg-secondary/50 rounded-xl">
              <button
                onClick={() => setViewMode("grid")}
                className={cn(
                  "p-2 rounded-lg transition-all",
                  viewMode === "grid"
                    ? "bg-white text-primary shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={cn(
                  "p-2 rounded-lg transition-all",
                  viewMode === "list"
                    ? "bg-white text-primary shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Status pills - Standardized */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
          <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mr-2">Filtrar Status</span>
          {statusFilters.map((sf) => (
            <button
              key={sf.value}
              onClick={() => setStatusFilter(sf.value)}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold transition-all border-2",
                statusFilter === sf.value
                  ? "bg-primary border-primary text-white shadow-md shadow-primary/20 scale-105"
                  : "bg-transparent border-transparent text-muted-foreground hover:bg-secondary/80"
              )}
            >
              {sf.label}
              {sf.value !== "all" && (
                <span className={cn(
                  "ml-1.5 px-1.5 py-0.5 rounded-full text-[10px]",
                  statusFilter === sf.value ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                )}>
                  {simulados.filter((s) => s.status === sf.value).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Results count */}
      <div className="flex items-center gap-2">
        <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
        <p className="text-sm font-bold text-muted-foreground uppercase tracking-wider">
          {results.length} {results.length === 1 ? "simulado encontrado" : "simulados encontrados"}
        </p>
      </div>

      {showNew && isCoordinator && (
        <SimuladoCreateForm
          teachers={teachers}
          classGroups={classGroups}
          dbSubjects={subjects}
          onCancel={() => setShowNew(false)}
          onCreate={handleCreate}
        />
      )}

      {results.length === 0 && !showNew && (
        <div className="surface-elevated flex flex-col items-center justify-center py-20 text-center border-none shadow-sm animate-in fade-in zoom-in duration-300">
          <div className="h-20 w-20 rounded-full bg-secondary/50 flex items-center justify-center mb-6">
            <ClipboardList className="h-10 w-10 text-muted-foreground/40" />
          </div>
          <h3 className="text-xl font-bold text-foreground mb-2">Nenhum simulado por aqui</h3>
          <p className="text-muted-foreground max-w-xs mx-auto mb-8 font-medium">
            {isProfessor 
              ? "Não encontramos nenhum simulado atribuído ao seu perfil no momento." 
              : "Comece criando seu primeiro simulado multidisciplinar para as turmas."}
          </p>
          {isCoordinator && simulados.length === 0 && (
            <Button variant="default" className="mt-6 gap-2 font-bold rounded-xl shadow-md px-6 h-11 transition-all hover:scale-105 active:scale-95" onClick={() => setShowNew(true)}>
              <Plus className="h-5 w-5" /> Criar Simulado
            </Button>
          )}
        </div>
      )}

      {/* List view */}
      {viewMode === "list" && results.length > 0 && (
        <div className="space-y-2 flex-1 mt-4">
          {results.map((sim) => (
            <Card
              key={sim.id}
              className="shadow-sm hover:shadow-md transition-all duration-200 animate-fade-in border-none surface-elevated"
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={cn(
                    "p-2.5 rounded-xl shrink-0",
                    sim.status === "complete" ? "bg-emerald-500/10 text-emerald-600" : 
                    sim.status === "in_progress" ? "bg-amber-500/10 text-amber-600" :
                    "bg-blue-500/10 text-primary"
                  )}>
                    <ClipboardList className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-bold text-foreground truncate">{sim.title}</h3>
                      <Badge className={cn(
                        "text-[10px] font-bold px-2 py-0 h-4 uppercase",
                        sim.status === "draft" ? "bg-muted text-muted-foreground" :
                        sim.status === "sent" ? "bg-blue-100 text-blue-700" :
                        sim.status === "in_progress" ? "bg-amber-100 text-amber-700" :
                        "bg-emerald-100 text-emerald-700"
                      )}>
                        {statusLabels[sim.status]}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-[10px] font-bold text-muted-foreground uppercase tracking-tight">
                      <span className="flex items-center gap-1">
                        <LayoutGrid className="h-3 w-3" /> {sim.class_groups.join(", ")}
                      </span>
                      <span>•</span>
                      <span>{sim.subjects.length} disciplinas</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {sim.deadline ? new Date(sim.deadline).toLocaleDateString("pt-BR") : "—"}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    className="h-9 px-4 rounded-xl font-bold text-xs"
                    onClick={() => setExpandedId(expandedId === sim.id ? null : sim.id)}
                  >
                    {expandedId === sim.id ? "Recolher" : "Detalhes"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Grid view (card) */}
      {viewMode === "grid" && (
        <div className="space-y-4">
          {results.map((sim) => (
            <SimuladoCard
              key={sim.id}
              sim={sim}
              isExpanded={expandedId === sim.id}
              onToggle={() => setExpandedId(expandedId === sim.id ? null : sim.id)}
              isCoordinator={isCoordinator}
              isProfessor={isProfessor}
              onProfessorEdit={handleProfessorEdit}
              onRevision={setRevisionSubject}
              onApprove={handleApprove}
              onApproveAll={handleApproveAll}
              onGenerateFile={(s) => generateEditableFile(s, navigate)}
              onGeneratePDF={handleGeneratePDF}
              onGenerateAnswerKey={handleGenerateAnswerKey}
              onAnnouncement={(s) => { setAnnouncementSimId(s.id); setAnnouncementInitialText(s.announcement || ""); }}
              onAnswerSheet={setAnswerSheetSim}
              onAnswerKeyEditor={setAnswerKeySim}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {hasMore && (
        <div className="flex justify-center pt-2">
          <Button variant="outline" onClick={loadMore} className="gap-2">
            Carregar mais simulados
          </Button>
        </div>
      )}

      {/* Dialogs */}
      <RevisionDialog
        subject={revisionSubject}
        onClose={() => setRevisionSubject(null)}
        onRequestRevision={handleRequestRevision}
        onApprove={handleApprove}
      />

      <AnnouncementDialog
        simId={announcementSimId}
        initialText={announcementInitialText}
        onClose={() => setAnnouncementSimId(null)}
        onSave={handleAnnouncement}
      />

      <SimuladoEditDialog
        sim={editingSim}
        teachers={teachers}
        classGroups={classGroups}
        dbSubjects={subjects}
        onClose={() => setEditingSim(null)}
        onSave={handleSaveEdit}
      />
    </div>
  );

  return (
    <div className="space-y-8 animate-fade-in pb-10">
      {/* Modern Header - Same as DemandsPage */}
      <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-5 text-primary-foreground shadow-lg shadow-primary/20">
        <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-accent/20 blur-2xl" />
        
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md">
              <ClipboardList className="h-3 w-3" />
              Gestão Acadêmica
            </div>
            <h1 className="text-xl md:text-3xl font-extrabold font-display tracking-tight">Simulados</h1>
            <p className="text-primary-foreground/80 max-w-md text-xs font-medium">
              {isProfessor ? "Acompanhe os simulados multidisciplinares atribuídos a você." : "Crie e gerencie simulados multidisciplinares para suas turmas."}
            </p>
          </div>

          {isCoordinator && (
            <Button 
              onClick={() => setShowNew(true)} 
              size="lg"
              className="bg-white text-primary hover:bg-white/90 shadow-xl shadow-black/10 gap-2 font-bold h-11 md:h-12 px-5 md:px-6 rounded-2xl"
            >
              <Plus className="h-5 w-5" />
              Novo Simulado
            </Button>
          )}
        </div>
      </div>

      {isCoordinator ? (
        <Tabs defaultValue="simulados" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="simulados" className="gap-1.5"><ClipboardList className="h-3 w-3" />Simulados</TabsTrigger>
            <TabsTrigger value="avulsos" className="gap-1.5"><FileText className="h-3 w-3" />Avulsos</TabsTrigger>
            <TabsTrigger value="correcoes" className="gap-1.5"><Trophy className="h-3 w-3" />Correções</TabsTrigger>
          </TabsList>
          <TabsContent value="simulados">{renderSimuladosList()}</TabsContent>
          <TabsContent value="avulsos"><Suspense fallback={<div className="space-y-3">{[1,2,3].map(i=><div key={i} className="h-20 rounded-lg bg-muted animate-pulse"/>)}</div>}><StandaloneSimuladosTab /></Suspense></TabsContent>
          <TabsContent value="correcoes"><CorrectionsTab simulados={simulados} /></TabsContent>
        </Tabs>
      ) : (
        renderSimuladosList()
      )}

      {answerSheetSim && (
        <AnswerSheetGenerator sim={answerSheetSim} open={!!answerSheetSim} onOpenChange={(open) => !open && setAnswerSheetSim(null)} />
      )}
      {answerKeySim && (
        <AnswerKeyEditor sim={answerKeySim} open={!!answerKeySim} onOpenChange={(open) => !open && setAnswerKeySim(null)} onSaved={() => setAnswerKeySim(null)} />
      )}
    </div>
  );
}
