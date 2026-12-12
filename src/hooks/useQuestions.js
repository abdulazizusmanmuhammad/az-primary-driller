import { useCallback, useState } from 'react';
import { readStorage, STORAGE_KEYS, writeStorage } from '../utils/storage';
import { SEED_QUESTIONS } from '../data/questions';

function loadOrSeedQuestions() {
  const stored = readStorage(STORAGE_KEYS.QUESTIONS, null);
  if (Array.isArray(stored) && stored.length > 0) {
    return stored;
  }
  writeStorage(STORAGE_KEYS.QUESTIONS, SEED_QUESTIONS);
  return SEED_QUESTIONS;
}

export function useQuestions() {
  const [questions, setQuestions] = useState(loadOrSeedQuestions);

  const refreshFromStorage = useCallback(() => {
    const stored = readStorage(STORAGE_KEYS.QUESTIONS, null);
    setQuestions(Array.isArray(stored) ? stored : SEED_QUESTIONS);
  }, []);

  const getQuestionsByTopic = useCallback(
    (topicId, includeUnpublished = false) =>
      questions.filter(
        (q) =>
          (!topicId || q.topicId === topicId) &&
          (includeUnpublished || q.isPublished)
      ),
    [questions]
  );

  const getPublishedQuestionsByTopic = useCallback(
    (topicId) => getQuestionsByTopic(topicId, false),
    [getQuestionsByTopic]
  );

  const getQuestionById = useCallback(
    (id) => questions.find((q) => q.id === id),
    [questions]
  );

  const saveQuestion = useCallback(
    (question) => {
      const next = question.id
        ? questions.map((q) => (q.id === question.id ? { ...question, updatedAt: new Date().toISOString() } : q))
        : [...questions, { ...question, id: `q-${Date.now()}`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
      setQuestions(next);
      writeStorage(STORAGE_KEYS.QUESTIONS, next);
      return next.find((q) => q.id === question.id) || next[next.length - 1];
    },
    [questions]
  );

  const deleteQuestion = useCallback(
    (id) => {
      const next = questions.filter((q) => q.id !== id);
      setQuestions(next);
      writeStorage(STORAGE_KEYS.QUESTIONS, next);
    },
    [questions]
  );

  const publishQuestion = useCallback(
    (id, isPublished) => {
      const next = questions.map((q) =>
        q.id === id ? { ...q, isPublished, updatedAt: new Date().toISOString() } : q
      );
      setQuestions(next);
      writeStorage(STORAGE_KEYS.QUESTIONS, next);
    },
    [questions]
  );

  return {
    questions,
    getQuestionsByTopic,
    getPublishedQuestionsByTopic,
    getQuestionById,
    saveQuestion,
    deleteQuestion,
    publishQuestion,
    refreshFromStorage,
  };
}