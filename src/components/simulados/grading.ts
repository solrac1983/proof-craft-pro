import type { SimuladoSubject } from "@/hooks/useSimulados";

type Subject = Pick<SimuladoSubject, "id" | "subject_name" | "type" | "question_count" | "answer_key">;
export type Weights = Record<string, number>;
export type Rules = { key: Record<number, string>; weights: number[]; error: string; bySubject?: Weights; byQuestion?: Weights };

export function buildRules(subjects: Subject[], bySubject: Weights = {}, byQuestion: Weights = {}): Rules {
  const key: Rules["key"] = {};
  const weights: number[] = [];
  const invalid = (error: string) => ({ key, weights, error });
  for (const subject of subjects) {
    if (subject.type === "discursiva") continue;
    const offset = weights.length;
    const count = subject.question_count;
    const raw = (subject.answer_key || "").trim();
    const parts = /^[A-E](?:\s+[A-E])+$/i.test(raw) ? raw.split(/\s+/) : raw.split(/[,;\n]+/);
    const entries = parts.map(part =>
      part.trim().toUpperCase().match(/^(?:(\d+)\s*[-).:\s]+\s*)?([A-E])$/)
    );
    const error = "Gabarito incompleto ou inválido em " + subject.subject_name;
    if (!Number.isInteger(count) || count < 1 || entries.length !== count || entries.some(entry => !entry)) return invalid(error);
    // The editor numbers locally. Older imports may use global numbers.
    const numbered = entries.every(entry => entry![1]);
    if (!numbered && entries.some(entry => entry![1])) return invalid(error);
    const global = numbered && entries.some(entry => Number(entry![1]) > count);
    for (const [index, entry] of entries.entries()) {
      const local = numbered ? Number(entry![1]) - (global ? offset : 0) : index + 1;
      const q = offset + local;
      if (local < 1 || local > count || key[q]) return invalid(error);
      key[q] = entry![2];
    }
    for (let i = 1; i <= count; i++) {
      const weight = byQuestion[offset + i] ?? bySubject[subject.id] ?? 1;
      if (!Number.isFinite(weight) || weight < 0 || weight > 10) return invalid("Use pesos entre 0 e 10.");
      weights.push(weight);
    }
  }
  if (!weights.some(w => w > 0)) return invalid("É necessária uma questão objetiva com peso positivo.");
  return { key, weights, bySubject, byQuestion, error: "" };
}

export function grade(answers: Record<string, string>, rules: Rules) {
  let correct = 0, wrong = 0, blank = 0, annulled = 0, earned = 0, total = 0;
  const review: number[] = [];
  rules.weights.forEach((weight, index) => {
    const q = index + 1;
    if (!weight) { annulled++; return; }
    total += weight;
    const answer = answers[q]?.trim().toUpperCase();
    if (!answer) blank++;
    else if (!/^[A-E]$/.test(answer)) review.push(q);
    else if (answer === rules.key[q]) { correct++; earned += weight; }
    else wrong++;
  });
  const error = rules.error || (review.length ? "Revise as questões " + review.join(", ") + ". Use A–E ou apague para confirmar em branco." : "");
  const score = error ? null : Math.round(earned / total * 1000) / 10;
  return { correct, wrong, blank, annulled, score, error };
}

export function readAnswers(raw: Record<string, unknown>, count: number) {
  const answers: Record<string, string> = {};
  for (let q = 1; q <= count; q++) {
    const value = String(raw[q] ?? "").trim().toUpperCase();
    if (value !== "BLANK") answers[q] = /^[A-E]$/.test(value) ? value : "?";
  }
  return answers;
}

export function matchStudent<T extends { roll_number: string }>(students: T[], roll?: string) {
  const number = String(roll ?? "").trim();
  if (!/^\d+$/.test(number)) return undefined;
  const matches = students.filter(s => s.roll_number?.trim() === number);
  return matches.length === 1 ? matches[0] : undefined;
}

export function resultRow(simuladoId: string, studentId: string, answers: Record<string, string>, rules: Rules) {
  const result = grade(answers, rules);
  if (result.error) throw new Error(result.error);
  return {
    simulado_id: simuladoId, student_id: studentId, answers, grading_rules: rules,
    score: result.score, correct_count: result.correct, wrong_count: result.wrong,
    total_questions: rules.weights.length - result.annulled, updated_at: new Date().toISOString(),
  };
}
