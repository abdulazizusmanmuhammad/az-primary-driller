import { useCallback, useEffect, useState } from 'react';
import {
  createInitialStudentProgress,
  DEMO_STUDENT_PROGRESS,
} from '../data/studentProgress';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

function loadAllProgressMap() {
  const stored = readStorage(STORAGE_KEYS.STUDENT_PROGRESS, null);
  if (stored && typeof stored === 'object') {
    return stored;
  }
  writeStorage(STORAGE_KEYS.STUDENT_PROGRESS, DEMO_STUDENT_PROGRESS);
  return DEMO_STUDENT_PROGRESS;
}

export function useStudentProgress(studentId) {
  const [progressMap, setProgressMap] = useState(loadAllProgressMap);

  const studentProgress =
    (studentId && progressMap[studentId]) ||
    (studentId && DEMO_STUDENT_PROGRESS[studentId]) ||
    createInitialStudentProgress(studentId || 'guest');

  useEffect(() => {
    writeStorage(STORAGE_KEYS.STUDENT_PROGRESS, progressMap);
  }, [progressMap]);

  const saveStudentUpdate = useCallback(
    (updater) => {
      if (!studentId) return;
      setProgressMap((prev) => {
        const latestMap = readStorage(STORAGE_KEYS.STUDENT_PROGRESS, prev) || prev;
        const current =
          latestMap[studentId] ||
          DEMO_STUDENT_PROGRESS[studentId] ||
          createInitialStudentProgress(studentId);
        const updated = updater(current);
        return { ...latestMap, [studentId]: updated };
      });
    },
    [studentId]
  );

  const setDailyGoalTarget = useCallback(
    (target) => {
      const numericTarget = Number(target);
      if (!Number.isFinite(numericTarget) || numericTarget < 5) return;
      saveStudentUpdate((current) => ({
        ...current,
        dailyGoalTarget: numericTarget,
      }));
    },
    [saveStudentUpdate]
  );

  const refreshFromStorage = useCallback(() => {
    setProgressMap(loadAllProgressMap());
  }, []);

  return {
    progress: studentProgress,
    saveStudentUpdate,
    setDailyGoalTarget,
    refreshFromStorage,
  };
}
