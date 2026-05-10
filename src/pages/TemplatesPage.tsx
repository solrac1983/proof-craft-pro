import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { TemplateFolder } from "@/components/templates/TemplateFolderManager";
import { HeadersTab } from "@/components/templates/HeadersTab";
import { DocumentsTab } from "@/components/templates/DocumentsTab";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BookOpen, Image as ImageIcon, FileText, FileEdit,
} from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";

export default function TemplatesPage() {
  const navigate = useNavigate();
  const [headerFolders, setHeaderFolders] = useState<TemplateFolder[]>([]);
  const [headerActiveFolderId, setHeaderActiveFolderId] = useState<string | null>(null);
  const [docFolders, setDocFolders] = useState<TemplateFolder[]>([]);
  const [docActiveFolderId, setDocActiveFolderId] = useState<string | null>(null);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-5 text-primary-foreground shadow-lg shadow-primary/20">
        <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-accent/20 blur-2xl" />
        
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md">
              <BookOpen className="h-3 w-3" />
              Recursos de Design
            </div>
            <h1 className="text-xl md:text-3xl font-extrabold font-display tracking-tight">Modelos</h1>
            <p className="text-primary-foreground/80 max-w-md text-xs font-medium">
              Gerencie cabeçalhos de provas e modelos de documentos para padronização.
            </p>
          </div>
          
          <Button 
            onClick={() => navigate("/provas/editor")} 
            variant="secondary"
            className="gap-1.5 shadow-md bg-white text-primary hover:bg-white/90"
          >
            <FileEdit className="h-4 w-4" />
            Criar modelo no editor
          </Button>
        </div>
      </div>

      <Tabs defaultValue="cabecalhos" className="w-full">
        <TabsList className="mb-4 flex-wrap h-auto gap-1">
          <TabsTrigger value="cabecalhos" className="gap-1.5">
            <ImageIcon className="h-3 w-3" />
            Cabeçalhos
          </TabsTrigger>
          <TabsTrigger value="documentos" className="gap-1.5">
            <FileText className="h-3 w-3" />
            Modelos de Prova
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cabecalhos">
          <HeadersTab
            folders={headerFolders}
            setFolders={setHeaderFolders}
            activeFolderId={headerActiveFolderId}
            setActiveFolderId={setHeaderActiveFolderId}
          />
        </TabsContent>
        <TabsContent value="documentos">
          <DocumentsTab
            folders={docFolders}
            setFolders={setDocFolders}
            activeFolderId={docActiveFolderId}
            setActiveFolderId={setDocActiveFolderId}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
