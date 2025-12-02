import { useEffect } from 'react'
import { useRouter } from 'next/router'
import Sidebar from '@/components/Sidebar'
import styles from '@/styles/Page.module.css'

export default function Notificacoes() {
  const router = useRouter()
  useEffect(() => { if (!localStorage.getItem('token')) router.push('/login') }, [])
  return (
    <div className={styles.container}>
      <Sidebar activePage="notificacoes" />
      <div className={styles.main}>
        <h1>Notificações</h1>
        <p>Em desenvolvimento...</p>
      </div>
    </div>
  )
}