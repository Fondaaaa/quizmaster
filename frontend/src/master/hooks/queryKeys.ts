export const quizKeys = {
  all: ['quizzes'] as const,
  detail: (id: number) => ['quizzes', id] as const,
}

export const gameKeys = {
  active: ['games', 'active'] as const,
  questions: (gameId: number) => ['games', gameId, 'master-questions'] as const,
}
