import { useRouter } from 'next/router'
import styles from '@/styles/Sidebar.module.css'

interface SidebarProps {
  activePage: string
}

export default function Sidebar({ activePage }: SidebarProps) {
  const router = useRouter()

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'alunos', label: 'Alunos', icon: '👥' },
    { id: 'aulas', label: 'Aulas', icon: '📅' },
    { id: 'frequencia', label: 'Frequência', icon: '✓' },
    { id: 'notificacoes', label: 'Notificações', icon: '🔔' },
    { id: 'configuracoes', label: 'Configurações', icon: '⚙' },
  ]

  const handleLogout = () => {
    if (confirm('Tem certeza que deseja sair?')) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      router.push('/login')
    }
  }

  return (
    <div className={styles.sidebar}>
      <div className={styles.logo}>
        <h1>GOLD GLOVE</h1>
      </div>

      <nav className={styles.nav}>
        {menuItems.map((item) => (
          <button
            key={item.id}
            className={`${styles.navItem} ${activePage === item.id ? styles.active : ''}`}
            onClick={() => router.push(`/${item.id}`)}
          >
            <span className={styles.icon}>{item.icon}</span>
            <span>{item.label}</span>
            {activePage === item.id && <span className={styles.arrow}>›</span>}
          </button>
        ))}
      </nav>

      <div className={styles.profile}>
        <div className={styles.avatar}>G</div>
        <div className={styles.profileInfo}>
          <div className={styles.profileName}>Gold Glove</div>
          <div className={styles.profileEmail}>admin@goldglove.com</div>
        </div>
        <button className={styles.logoutBtn} onClick={handleLogout} title="Sair">
          ⏻
        </button>
      </div>
    </div>
  )
}