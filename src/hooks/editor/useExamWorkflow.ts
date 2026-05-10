import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { saveExamContent, getStandaloneExam, saveStandaloneExamToDB } from "@/data/examContentStore";
import { showInvokeError, showInvokeSuccess } from "@/lib/invokeFunction";
import { toast } from "sonner";
import { DemandStatus } from "@/types";

interface UseExamWorkflowOptions {
  demandId?: string;
  examId: string | null;
  content: string;
  examConfig: any;
  user: any;
  profile: any;
  setDemandStatus: (status: DemandStatus) => void;
  setSavedContent: (content: string) => void;
  setSubmitDialogOpen: (open: boolean) => void;
  setApproveDialogOpen: (open: boolean) => void;
  setRejectDialogOpen: (open: boolean) => void;
  setRevisionNote: (note: string) => void;
}

export function useExamWorkflow({
  demandId,
  examId,
  content,
  examConfig,
  user,
  profile,
  setDemandStatus,
  setSavedContent,
  setSubmitDialogOpen,
  setApproveDialogOpen,
  setRejectDialogOpen,
  setRevisionNote,
}: UseExamWorkflowOptions) {
  const navigate = useNavigate();

  const handleSubmitForReview = async (isSimSubject: boolean, simSubjectId: string | null) => {
    if (isSimSubject && simSubjectId) {
      await supabase.from("simulado_subjects").update({
        content,
        status: "submitted",
        updated_at: new Date().toISOString(),
      }).eq("id", simSubjectId);
      setDemandStatus("submitted");
      setSavedContent(content);
      setSubmitDialogOpen(false);
      showInvokeSuccess("Questões enviadas para revisão da coordenação!");
      return;
    }
    if (demandId) saveExamContent(demandId, content);
    if (demandId && !demandId.startsWith("standalone-") && !demandId.startsWith("simulado-")) {
      await supabase.from("demands").update({ content, status: "submitted", updated_at: new Date().toISOString() }).eq("id", demandId);
    }
    setDemandStatus("submitted");
    setSubmitDialogOpen(false);
    showInvokeSuccess("Prova enviada para revisão da coordenação!");
  };

  const handleApprove = async (isAvulsaExam: boolean) => {
    if (demandId && !isAvulsaExam && !demandId.startsWith("simulado-")) {
      await supabase.from("demands").update({ status: "approved", updated_at: new Date().toISOString() }).eq("id", demandId);
    }
    if (isAvulsaExam) {
      const id = examId || demandId;
      if (id) {
        const exam = getStandaloneExam(id);
        if (exam && user && profile?.company_id) {
          await saveStandaloneExamToDB({ ...exam, content, config: examConfig || undefined, status: "approved", updatedAt: new Date().toISOString() }, user.id, profile.company_id);
        }
      }
    }
    setDemandStatus("approved");
    setApproveDialogOpen(false);
    showInvokeSuccess("Prova aprovada com sucesso!");
    if (!isAvulsaExam) navigate("/aprovacoes");
  };

  const handleReject = async (rejectionNote: string, isAvulsaExam: boolean) => {
    if (!rejectionNote.trim()) {
      showInvokeError("Informe o motivo da rejeição.");
      return;
    }
    if (demandId && !isAvulsaExam && !demandId.startsWith("simulado-")) {
      await supabase.from("demands").update({ status: "revision_requested", notes: rejectionNote, updated_at: new Date().toISOString() }).eq("id", demandId);
    }
    setDemandStatus("revision_requested");
    setRevisionNote(rejectionNote);
    setRejectDialogOpen(false);
    toast.info("Prova devolvida ao professor com observações.");
  };

  return { handleSubmitForReview, handleApprove, handleReject };
}
