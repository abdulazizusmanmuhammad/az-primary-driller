import { useCallback, useState } from 'react';
import { PRIMARY_CLASSES, SUBJECT_CATALOG } from '../data/curriculumPreview';
import { DEFAULT_TOPICS } from '../data/curriculumTopics';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';

function loadOrSeed(key, fallback) {
  const stored = readStorage(key, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  writeStorage(key, fallback);
  return fallback;
}

export function useCurriculum() {
  const [classes, setClasses] = useState(() => loadOrSeed(STORAGE_KEYS.CLASSES, PRIMARY_CLASSES));
  const [subjects, setSubjects] = useState(() =>
    loadOrSeed(STORAGE_KEYS.SUBJECTS, SUBJECT_CATALOG)
  );
  const [topics, setTopics] = useState(() => loadOrSeed(STORAGE_KEYS.TOPICS, DEFAULT_TOPICS));

  const getTopicsFor = useCallback(
    (classId, subjectId) =>
      topics.filter(
        (topic) =>
          (!classId || topic.classId === classId) &&
          (!subjectId || topic.subjectId === subjectId)
      ),
    [topics]
  );

  const reloadCurriculum = useCallback(() => {
    setClasses(loadOrSeed(STORAGE_KEYS.CLASSES, PRIMARY_CLASSES));
    setSubjects(loadOrSeed(STORAGE_KEYS.SUBJECTS, SUBJECT_CATALOG));
    setTopics(loadOrSeed(STORAGE_KEYS.TOPICS, DEFAULT_TOPICS));
  }, []);

  return {
    classes,
    subjects,
    topics,
    getTopicsFor,
    reloadCurriculum,
  };
}
