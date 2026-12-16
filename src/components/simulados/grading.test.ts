import { describe, expect, it } from "vitest";
import { buildRules, grade, matchStudent, readAnswers, resultRow } from "./grading";

const math = { id: "m", subject_name: "Matemática", type: "objetiva" as const, question_count: 1, answer_key: "1-A" };
const language = { ...math, id: "p", subject_name: "Português", answer_key: "1-B" };
const subjects = [math, language];
const answers = { 1: "a", 2: "D" };

describe("Correção de simulados", () => {
  it("usa numeração local sem sobrescrever a disciplina anterior", () => {
    expect(buildRules(subjects).key).toEqual({ 1: "A", 2: "B" });
  });
  it("aceita números globais, letras simples e pula discursivas", () => {
    const rules = buildRules([{ ...math, answer_key: "a" }, { ...math, type: "discursiva" }, { ...language, answer_key: "2) b" }]);
    expect(grade(answers, rules).score).toBe(50);
  });
  it("mantém a mesma nota ponderada na prévia e no registro", () => {
    const rules = buildRules(subjects, { m: 3 });
    expect(grade(answers, rules).score).toBe(75);
    expect(resultRow("sim", "aluno", answers, rules)).toMatchObject({ score: 75, correct_count: 1, wrong_count: 1 });
  });
  it("aceita o formato sequencial do gerador de PDF", () => {
    const rules = buildRules([{ ...math, question_count: 2, answer_key: "A B" }]);
    expect(grade(answers, rules).score).toBe(50);
  });
  it("aplica peso específico e arredonda para uma casa", () => {
    expect(grade(answers, buildRules(subjects, { m: 3 }, { 1: 2 })).score).toBe(66.7);
  });
  it("exclui a questão anulada inclusive quando duvidosa", () => {
    const rules = buildRules(subjects, {}, { 2: 0 });
    expect(resultRow("s", "a", { 1: "A", 2: "?" }, rules)).toMatchObject({ score: 100, total_questions: 1, wrong_count: 0 });
  });
  it.each(["", "1-A", "1-A,1-B", "1-A,3-C", "A,F", "A,B,C", "A,2-B", "AB,B"])("bloqueia gabarito %s", answer_key => {
    const rules = buildRules([{ ...math, question_count: 2, answer_key }]);
    expect(() => resultRow("s", "a", answers, rules)).toThrow(/Gabarito/);
  });
  it.each([0, -1, Infinity, NaN, 11])("recusa peso inválido ou prova toda anulada %s", m => {
    expect(grade({}, buildRules([math], { m })).score).toBeNull();
  });
  it("distingue branco, ambiguidade, dupla marcação e omissão", () => {
    const values = readAnswers({ 1: "BLANK", 2: "X", 3: "A,B" }, 4);
    expect(values).toEqual({ 2: "?", 3: "?", 4: "?" });
    expect(grade(values, buildRules(subjects))).toMatchObject({ blank: 1, score: null });
    expect(() => resultRow("s", "a", values, buildRules(subjects))).toThrow(/Revise/);
  });
  it("não atribui número duplicado nem incompleto", () => {
    const student = { roll_number: "01" };
    expect(matchStudent([student, student], "01")).toBeUndefined();
    expect(matchStudent([student], "01_")).toBeUndefined();
    expect(matchStudent([student], "01")).toBe(student);
  });
});
