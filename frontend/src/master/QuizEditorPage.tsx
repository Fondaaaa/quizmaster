import { Link, useParams } from '@tanstack/react-router'

export function QuizEditorPage() {
  const { quizId } = useParams({ from: '/master/quizzes/$quizId' })

  return (
    <section>
      <p>
        <Link to="/master">← Back to Quizzes</Link>
      </p>
      <h1>Quiz #{quizId}</h1>
      <p>Quiz editor coming in Step 5.</p>
    </section>
  )
}
