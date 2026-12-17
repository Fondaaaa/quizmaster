import { Link, Outlet } from '@tanstack/react-router'
import styles from './MasterLayout.module.css'

export function MasterLayout() {
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link to="/master" className={styles.brand}>
          Quizmaster · Master
        </Link>
        <nav className={styles.nav}>
          <Link to="/master" className={styles.navLink}>
            Quizzes
          </Link>
          <Link to="/play" className={styles.navLink}>
            Player View
          </Link>
        </nav>
      </header>
      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  )
}
