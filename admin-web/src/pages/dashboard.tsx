import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Sidebar from '@/components/Sidebar'
import styles from '@/styles/Dashboard.module.css'

export default function Dashboard() {
  const router = useRouter()
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }
    loadDashboard()
  }, [])

  const loadDashboard = async () => {
    try {
      const token = localStorage.getItem('token')
      
      const [studentsRes, bookingsRes, classesRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/students`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/bookings`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/classes`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ])

      const students = await studentsRes.json()
      const bookings = await bookingsRes.json()
      const classesData = await classesRes.json()

      const today = new Date().toISOString().split('T')[0]
      const todayBookings = bookings.filter((b: any) => 
        new Date(b.created_at).toISOString().split('T')[0] === today
      )

      const thisWeek = bookings.filter((b: any) => {
        const bookingDate = new Date(b.created_at)
        const weekAgo = new Date()
        weekAgo.setDate(weekAgo.getDate() - 7)
        return bookingDate >= weekAgo
      })

      let totalClasses = 0
      Object.values(classesData).forEach((dayClasses: any) => {
        totalClasses += dayClasses.length
      })

      let totalCapacity = 0
      Object.values(classesData).forEach((dayClasses: any) => {
        dayClasses.forEach((c: any) => {
          totalCapacity += c.limite
        })
      })

      setStats({
        activeStudents: students.length,
        todayClasses: todayBookings.length,
        weeklyFrequency: thisWeek.length,
        cancellations: 0,
        totalClasses,
        totalCapacity,
        recentStudents: students.slice(-2),
        allBookings: bookings
      })
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className={styles.container}>
        <Sidebar activePage="dashboard" />
        <div className={styles.main}>
          <div className={styles.loading}>Carregando...</div>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <Sidebar activePage="dashboard" />
      <div className={styles.main}>
        <div className={styles.header}>
          <h1 className={styles.pageTitle}>Dashboard</h1>
          <p className={styles.pageSubtitle}>Visão geral do Gold Glove</p>
        </div>

        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statIcon}>👥</div>
            <div className={styles.statValue}>{stats?.activeStudents || 0}</div>
            <div className={styles.statLabel}>Alunos Ativos</div>
            <div className={styles.statSub}>de {stats?.activeStudents || 0} cadastrados</div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>📅</div>
            <div className={styles.statValue}>{stats?.todayClasses || 0}</div>
            <div className={styles.statLabel}>Aulas Hoje</div>
            <div className={styles.statSub}>agendamentos confirmados</div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>📈</div>
            <div className={styles.statValue}>{stats?.weeklyFrequency || 0}</div>
            <div className={styles.statLabel}>Frequência Semanal</div>
            <div className={styles.statSub}>presenças registradas</div>
          </div>

          <div className={styles.statCard}>
            <div className={styles.statIcon}>ℹ</div>
            <div className={styles.statValue}>{stats?.cancellations || 0}</div>
            <div className={styles.statLabel}>Cancelamentos</div>
            <div className={styles.statSub}>nesta semana</div>
          </div>
        </div>

        <div className={styles.grid}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3>Agenda de Hoje</h3>
              <a href="#" className={styles.viewAll}>Ver tudo ›</a>
            </div>
            <div className={styles.cardBody}>
              <p className={styles.emptyState}>Nenhuma aula agendada para hoje</p>
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3>Aulas Mais Populares</h3>
            </div>
            <div className={styles.cardBody}>
              <p className={styles.emptyState}>Nenhum dado disponível</p>
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3>Últimos Alunos</h3>
              <a href="#" className={styles.viewAll}>Ver todos ›</a>
            </div>
            <div className={styles.cardBody}>
              {stats?.recentStudents?.map((student: any) => (
                <div key={student._id} className={styles.studentItem}>
                  <div className={styles.studentAvatar}>{student.nome[0]}</div>
                  <div className={styles.studentInfo}>
                    <div className={styles.studentName}>{student.nome}</div>
                    <div className={styles.studentEmail}>{student.email}</div>
                  </div>
                  <div className={styles.badge}>Ativo</div>
                </div>
              ))}
              {!stats?.recentStudents?.length && (
                <p className={styles.emptyState}>Nenhum aluno cadastrado</p>
              )}
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3>Resumo Rápido</h3>
            </div>
            <div className={styles.summaryGrid}>
              <div className={styles.summaryItem}>
                <div className={styles.summaryValue}>{stats?.totalClasses || 0}</div>
                <div className={styles.summaryLabel}>Aulas Cadastradas</div>
              </div>
              <div className={styles.summaryItem}>
                <div className={styles.summaryValue}>{stats?.totalCapacity || 0}</div>
                <div className={styles.summaryLabel}>Vagas Totais</div>
              </div>
              <div className={styles.summaryItem}>
                <div className={styles.summaryValue}>{stats?.activeStudents || 0}</div>
                <div className={styles.summaryLabel}>Pagamentos em Dia</div>
              </div>
              <div className={styles.summaryItem}>
                <div className={styles.summaryValue}>0</div>
                <div className={styles.summaryLabel}>Pagamentos Pendentes</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}