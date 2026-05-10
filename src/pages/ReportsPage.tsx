import { useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart3, Users, BookOpen, ClipboardList, Activity,
  PieChart as PieChartIcon, Loader2, GraduationCap,
} from "lucide-react";
import { useCompanyDemands } from "@/hooks/useCompanyDemands";
import { computeStats } from "@/components/reports/reportUtils";
import OverviewReport from "@/components/reports/OverviewReport";
import DemandsReport from "@/components/reports/DemandsReport";
import TeachersReport from "@/components/reports/TeachersReport";
import SubjectsReport from "@/components/reports/SubjectsReport";
import TimelineReport from "@/components/reports/TimelineReport";
import GradesReport from "@/components/reports/GradesReport";
import { PageHeader } from "@/components/ui/PageHeader";

export default function ReportsPage() {
  const { companyDemands, loading } = useCompanyDemands();
  const stats = useMemo(() => computeStats(companyDemands), [companyDemands]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-5 text-primary-foreground shadow-lg shadow-primary/20">
        <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-accent/20 blur-2xl" />
        
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md">
              <BarChart3 className="h-3 w-3" />
              Métricas e BI
            </div>
            <h1 className="text-xl md:text-3xl font-extrabold font-display tracking-tight">Relatórios & Análises</h1>
            <p className="text-primary-foreground/80 max-w-md text-xs font-medium">
              Painel completo de métricas, gráficos interativos e análise de desempenho institucional.
            </p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="visao-geral" className="w-full">
        <TabsList className="mb-4 flex-wrap h-auto gap-1">
          <TabsTrigger value="visao-geral" className="gap-1.5"><PieChartIcon className="h-3 w-3" />Visão Geral</TabsTrigger>
          <TabsTrigger value="avaliacoes" className="gap-1.5"><ClipboardList className="h-3 w-3" />Avaliações</TabsTrigger>
          <TabsTrigger value="professores" className="gap-1.5"><Users className="h-3 w-3" />Professores</TabsTrigger>
          <TabsTrigger value="disciplinas" className="gap-1.5"><BookOpen className="h-3 w-3" />Disciplinas</TabsTrigger>
          <TabsTrigger value="timeline" className="gap-1.5"><Activity className="h-3 w-3" />Timeline</TabsTrigger>
          <TabsTrigger value="desempenho" className="gap-1.5"><GraduationCap className="h-3 w-3" />Desempenho</TabsTrigger>
        </TabsList>

        <TabsContent value="visao-geral"><OverviewReport stats={stats} demands={companyDemands} /></TabsContent>
        <TabsContent value="avaliacoes"><DemandsReport demands={companyDemands} /></TabsContent>
        <TabsContent value="professores"><TeachersReport demands={companyDemands} /></TabsContent>
        <TabsContent value="disciplinas"><SubjectsReport stats={stats} demands={companyDemands} /></TabsContent>
        <TabsContent value="timeline"><TimelineReport demands={companyDemands} /></TabsContent>
        <TabsContent value="desempenho"><GradesReport /></TabsContent>
      </Tabs>
    </div>
  );
}
