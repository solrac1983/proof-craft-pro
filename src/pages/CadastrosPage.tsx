import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users, BookOpen, GraduationCap, Layers, Clock, ClipboardList, Building2, UserCheck, Shield } from "lucide-react";
import ClassGroupsTab from "@/components/cadastros/ClassGroupsTab";
import SubjectsTab from "@/components/cadastros/SubjectsTab";
import TeachersTab from "@/components/cadastros/TeachersTab";
import SimpleListTab from "@/components/cadastros/SimpleListTab";
import StudentsTab from "@/components/cadastros/StudentsTab";
import PermissionsTab from "@/components/cadastros/PermissionsTab";
import { useCadastroCompany } from "@/hooks/useCadastroCompany";
import { TablePageSkeleton } from "@/components/PageSkeleton";
import { PageHeader } from "@/components/ui/PageHeader";

export default function CadastrosPage() {
  const { companies, selectedCompanyId, setSelectedCompanyId, loading, isSuperAdmin } = useCadastroCompany();

  const noCompany = !selectedCompanyId;

  if (loading) return <TablePageSkeleton rows={6} />;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-5 text-primary-foreground shadow-lg shadow-primary/20">
        <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-accent/20 blur-2xl" />
        
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md">
              <Shield className="h-3 w-3" />
              Administração Geral
            </div>
            <h1 className="text-xl md:text-3xl font-extrabold font-display tracking-tight">Cadastros</h1>
            <p className="text-primary-foreground/80 max-w-md text-xs font-medium">
              Gerencie turmas, disciplinas, séries, segmentos, turnos, professores e alunos.
            </p>
          </div>
          
          {isSuperAdmin && (
            <Select value={selectedCompanyId || "none"} onValueChange={(v) => setSelectedCompanyId(v === "none" ? "" : v)}>
              <SelectTrigger className="w-[260px] bg-white text-primary border-none shadow-md">
                <SelectValue placeholder="Selecione uma empresa" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Selecione uma empresa</SelectItem>
                {companies.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {noCompany ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Building2 className="h-12 w-12 text-muted-foreground/40 mb-4" />
          <h2 className="text-lg font-semibold text-foreground">Selecione uma empresa</h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-md">
            Para gerenciar os cadastros, selecione uma empresa no seletor acima.
          </p>
        </div>
      ) : (
        <Tabs defaultValue="turmas" className="w-full">
          <TabsList className="mb-4 flex-wrap h-auto gap-1">
            <TabsTrigger value="turmas" className="gap-1.5"><Users className="h-3 w-3" />Turmas</TabsTrigger>
            <TabsTrigger value="disciplinas" className="gap-1.5"><BookOpen className="h-3 w-3" />Disciplinas</TabsTrigger>
            <TabsTrigger value="series" className="gap-1.5"><GraduationCap className="h-3 w-3" />Séries</TabsTrigger>
            <TabsTrigger value="segmentos" className="gap-1.5"><Layers className="h-3 w-3" />Segmentos</TabsTrigger>
            <TabsTrigger value="turnos" className="gap-1.5"><Clock className="h-3 w-3" />Turnos</TabsTrigger>
            <TabsTrigger value="professores" className="gap-1.5"><Users className="h-3 w-3" />Professores</TabsTrigger>
            <TabsTrigger value="alunos" className="gap-1.5"><UserCheck className="h-3 w-3" />Alunos</TabsTrigger>
            <TabsTrigger value="permissoes" className="gap-1.5"><Shield className="h-3 w-3" />Permissões</TabsTrigger>
          </TabsList>

          <TabsContent value="turmas"><ClassGroupsTab companyId={selectedCompanyId} /></TabsContent>
          <TabsContent value="disciplinas"><SubjectsTab companyId={selectedCompanyId} /></TabsContent>
          <TabsContent value="series">
            <SimpleListTab label="Série" labelPlural="Série(s)" tableName="series" companyId={selectedCompanyId} />
          </TabsContent>
          <TabsContent value="segmentos">
            <SimpleListTab label="Segmento" labelPlural="Segmento(s)" tableName="segments" companyId={selectedCompanyId} />
          </TabsContent>
          <TabsContent value="turnos">
            <SimpleListTab label="Turno" labelPlural="Turno(s)" tableName="shifts" companyId={selectedCompanyId} />
          </TabsContent>
          <TabsContent value="professores"><TeachersTab companyId={selectedCompanyId} /></TabsContent>
          <TabsContent value="alunos"><StudentsTab companyId={selectedCompanyId} /></TabsContent>
          <TabsContent value="permissoes"><PermissionsTab companyId={selectedCompanyId} /></TabsContent>
        </Tabs>
      )}
    </div>
  );
}
