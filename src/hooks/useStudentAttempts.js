import { useCallback, useState } from 'react';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

function loadOrSeedAttempts() {
  const stored = readStorage(STORAGE_KEYS.STUDENT_ATTEMPTS, null);
  if (stored && typeof stored === 'object') {
    return stored;
  }
  const seed = {};
  writeStorage(STORAGE_KEYS.STUDENT_ATTEMPTS, seed);
  return seed;
}

function loadOrSeedAnswers() {
  const stored = readStorage(STORAGE_KEYS.STUDENT_ANSWERS, null);
  if (stored && typeof stored === 'object') {
    return stored;
  }
  const seed = {};
  writeStorage(STORAGE_KEYS.STUDENT_ANSWERS, seed);
  return seed;
}

export function useStudentAttempts(studentId) {
  const [attempts, setAttempts] = useState(loadOrSeedAttempts);
  const [, setAnswers] = useState(loadOrSeedAnswers);

  const studentAttempts =
    (studentId && attempts[studentId]) || [];

  const refreshFromStorage = useCallback(() => {
    const a = readStorage(STORAGE_KEYS.STUDENT_ATTEMPTS, null);
    const ans = readStorage(STORAGE_KEYS.STUDENT_ANSWERS, null);
    setAttempts(a && typeof a === 'object' ? a : {});
    setAnswers(ans && typeof ans === 'object' ? ans : {});
  }, []);

  const saveAttempt = useCallback(
    (attempt) => {
      if (!studentId) return null;
      const all = readStorage(STORAGE_KEYS.STUDENT_ATTEMPTS, {}) || {};
      const studentList = all[studentId] || [];
      const existingIndex = studentList.findIndex((a) => a.id === attempt.id);
      let nextList;
      if (existingIndex >= 0) {
        nextList = [...studentList];
        nextList[existingIndex] = { ...attempt, updatedAt: new Date().toISOString() };
      } else {
        nextList = [...studentList, { ...attempt, id: attempt.id || `attempt-${Date.now()}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
      }
      const nextAll = { ...all, [studentId]: nextList };
      setAttempts(nextAll);
      writeStorage(STORAGE_KEYS.STUDENT_ATTEMPTS, nextAll);
      return nextList[nextList.length - 1];
    },
    [studentId]
  );

  const saveAnswer = useCallback(
    (answer) => {
      const all = readStorage(STORAGE_KEYS.STUDENT_ANSWERS, {}) || {};
      const attemptAnswers = all[answer.attemptId] || [];
      const existingIndex = attemptAnswers.findIndex((a) => a.questionId === answer.questionId);
      let nextAnswers;
      if (existingIndex >= 0) {
        nextAnswers = [...attemptAnswers];
        nextAnswers[existingIndex] = { ...answer, updatedAt: new Date().toISOString() };
      } else {
        nextAnswers = [...attemptAnswers, { ...answer, id: `ans-${Date.now()}-${answer.questionId}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
      }
      const nextAll = { ...all, [answer.attemptId]: nextAnswers };
      setAnswers(nextAll);
      writeStorage(STORAGE_KEYS.STUDENT_ANSWERS, nextAll);
    },
    []
  );

  const getAttemptAnswers = useCallback(
    (attemptId) => {
      const all = readStorage(STORAGE_KEYS.STUDENT_ANSWERS, {}) || {};
      return all[attemptId] || [];
    },
    []
  );

  const getAttemptById = useCallback(
    (attemptId) => {
      const all = readStorage(STORAGE_KEYS.STUDENT_ATTEMPTS, {}) || {};
      for (const sid of Object.keys(all)) {
        const found = all[sid].find((a) => a.id === attemptId);
        if (found) return found;
      }
      return null;
    },
    []
  );

  const getAttemptsByStudent = useCallback(
    (sid) => {
      const all = readStorage(STORAGE_KEYS.STUDENT_ATTEMPTS, {}) || {};
      return all[sid] || [];
    },
    []
  );

  return {
    attempts: studentAttempts,
    saveAttempt,
    saveAnswer,
    getAttemptAnswers,
    getAttemptById,
    getAttemptsByStudent,
    refreshFromStorage,
  };
}