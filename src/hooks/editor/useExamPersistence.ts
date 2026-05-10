import { Editor } from "@tiptap/react";
import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { showInvokeError, showInvokeSuccess } from "@/lib/invokeFunction";
import { 
  saveExamContent, 
  getStandaloneExam, 
  saveStandaloneExamToDB 
} from "@/data/examContentStore";
import { DemandStatus } from "@/types";

interface UseExamPersistenceOptions {
  demandId?: string;
  examId: string | null;
  setExamId: (id: string | null) => void;
  content: string;
  setContent: (content: string) => void;
  setSavedContent: (content: string) => void;
  hasUnsavedChanges: boolean;
  isAvulsaExam: boolean;
  isSimSubject: boolean;
  simSubjectId: string | null;
  demandStatus: DemandStatus;
  setDemandStatus: (status: DemandStatus) => void;
  examConfig: any;
  user: any;
  profile: any;
}

export function useExamPersistence({
  demandId,
  examId,
  setExamId,
  content,
  setContent,
  setSavedContent,
  hasUnsavedChanges,
  isAvulsaExam,
  isSimSubject,
  simSubjectId,
  demandStatus,
  setDemandStatus,
  examConfig,
  user,
  profile
}: UseExamPersistenceOptions) {
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const configSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const contentRef = useRef(content);
  const examConfigRef = useRef(examConfig);
  const demandStatusRef = useRef(demandStatus);

  useEffect(() => { contentRef.current = content; }, [content]);
  useEffect(() => { examConfigRef.current = examConfig; }, [examConfig]);
  useEffect(() => { demandStatusRef.current = demandStatus; }, [demandStatus]);

  const saveToDB = useCallback(async (currentContent: string, currentConfig: any) => {
    const id = examId || demandId;
    if (!id) return false;

    try {
      if (isSimSubject && simSubjectId) {
        await supabase.from("simulado_subjects").update({
          content: currentContent,
          status: demandStatusRef.current === "pending" ? "in_progress" : demandStatusRef.current,
          updated_at: new Date().toISOString(),
        }).eq("id", simSubjectId);
        if (demandStatusRef.current === "pending") setDemandStatus("in_progress");
      } else {
        saveExamContent(id, currentContent);
        if ((isAvulsaExam || !!getStandaloneExam(id)) && user && profile?.company_id) {
          const exam = getStandaloneExam(id);
          if (exam) {
            await saveStandaloneExamToDB({ 
              ...exam, 
              content: currentContent, 
              config: currentConfig || undefined, 
              updatedAt: new Date().toISOString() 
            }, user.id, profile.company_id);
          }
        }
        if (!isAvulsaExam && demandId && !demandId.startsWith("simulado-")) {
          await supabase.from("demands").update({ 
            content: currentContent, 
            updated_at: new Date().toISOString() 
          }).eq("id", demandId);
        }
      }
      return true;
    } catch (err) {
      console.error("Save error:", err);
      return false;
    }
  }, [examId, demandId, isSimSubject, simSubjectId, isAvulsaExam, user, profile, setDemandStatus]);

  // Auto-save logic
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    if (!examId && !demandId) return;

    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    autoSaveTimerRef.current = setTimeout(async () => {
      const ok = await saveToDB(contentRef.current, examConfigRef.current);
      if (ok) {
        setSavedContent(contentRef.current);
        showInvokeSuccess("Salvo automaticamente", { duration: 2000 });
      }
    }, 30000);

    return () => { if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current); };
  }, [content, hasUnsavedChanges, examId, demandId, saveToDB, setSavedContent]);

  // Config persistence
  useEffect(() => {
    if (!examConfig) return;
    const id = examId || demandId;
    if (!id || isSimSubject) return;

    if (configSaveTimerRef.current) clearTimeout(configSaveTimerRef.current);
    configSaveTimerRef.current = setTimeout(async () => {
       await saveToDB(contentRef.current, examConfigRef.current);
       showInvokeSuccess("Configuração salva", { duration: 1500 });
    }, 1000);

    return () => { if (configSaveTimerRef.current) clearTimeout(configSaveTimerRef.current); };
  }, [examConfig, examId, demandId, isSimSubject, saveToDB]);

  return { saveToDB };
}
