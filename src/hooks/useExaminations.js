import { useCallback, useState } from 'react';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

function loadOrSeedExaminations() {
  const stored = readStorage(STORAGE_KEYS.EXAMINATIONS, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  const seed = [];
  writeStorage(STORAGE_KEYS.EXAMINATIONS, seed);
  return seed;
}

function loadOrSeedExamQuestions() {
  const stored = readStorage(STORAGE_KEYS.EXAM_QUESTIONS, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  const seed = [];
  writeStorage(STORAGE_KEYS.EXAM_QUESTIONS, seed);
  return seed;
}

export function useExaminations() {
  const [examinations, setExaminations] = useState(loadOrSeedExaminations);
  const [examQuestions, setExamQuestions] = useState(loadOrSeedExamQuestions);

  const refreshFromStorage = useCallback(() => {
    const exams = readStorage(STORAGE_KEYS.EXAMINATIONS, null);
    const eqs = readStorage(STORAGE_KEYS.EXAM_QUESTIONS, null);
    setExaminations(Array.isArray(exams) ? exams : []);
    setExamQuestions(Array.isArray(eqs) ? eqs : []);
  }, []);

  const getExaminationById = useCallback(
    (id) => examinations.find((e) => e.id === id),
    [examinations]
  );

  const getQuestionsForExamination = useCallback(
    (examinationId) => {
      const ids = examQuestions
        .filter((eq) => eq.examinationId === examinationId)
        .sort((a, b) => a.order - b.order)
        .map((eq) => eq.questionId);
      return ids;
    },
    [examQuestions]
  );

  const saveExamination = useCallback(
    (examination) => {
      const next = examination.id
        ? examinations.map((e) =>
            e.id === examination.id ? { ...examination, updatedAt: new Date().toISOString() } : e
          )
        : [
            ...examinations,
            {
              ...examination,
              id: `exam-${Date.now()}`,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          ];
      setExaminations(next);
      writeStorage(STORAGE_KEYS.EXAMINATIONS, next);
      return next.find((e) => e.id === examination.id) || next[next.length - 1];
    },
    [examinations]
  );

  const deleteExamination = useCallback(
    (id) => {
      const nextExams = examinations.filter((e) => e.id !== id);
      const nextEqs = examQuestions.filter((eq) => eq.examinationId !== id);
      setExaminations(nextExams);
      setExamQuestions(nextEqs);
      writeStorage(STORAGE_KEYS.EXAMINATIONS, nextExams);
      writeStorage(STORAGE_KEYS.EXAM_QUESTIONS, nextEqs);
    },
    [examinations, examQuestions]
  );

  const setExaminationQuestions = useCallback(
    (examinationId, questionIds) => {
      const next = questionIds.map((qid, index) => ({
        id: `eq-${examinationId}-${index}`,
        examinationId,
        questionId: qid,
        order: index,
        marks: 1,
      }));
      const filtered = examQuestions.filter((eq) => eq.examinationId !== examinationId);
      const combined = [...filtered, ...next];
      setExamQuestions(combined);
      writeStorage(STORAGE_KEYS.EXAM_QUESTIONS, combined);
    },
    [examQuestions]
  );

  const publishExamination = useCallback(
    (id, isPublished) => {
      const next = examinations.map((e) =>
        e.id === id ? { ...e, isPublished, updatedAt: new Date().toISOString() } : e
      );
      setExaminations(next);
      writeStorage(STORAGE_KEYS.EXAMINATIONS, next);
    },
    [examinations]
  );

  return {
    examinations,
    examQuestions,
    getExaminationById,
    getQuestionsForExamination,
    saveExamination,
    deleteExamination,
    setExaminationQuestions,
    publishExamination,
    refreshFromStorage,
  };
}