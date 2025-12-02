import { useEffect } from 'react'
import { useRouter } from 'next/router'
import Sidebar from '@/components/Sidebar'
import styles from '@/styles/Page.module.css'

export default function Frequencia() {
  const router = useRouter()
  useEffect(() => { if (!localStorage.getItem('token')) router.push('/login') }, [])
  return (
    <div className={styles.container}>
      <Sidebar activePage="frequencia" />
      <div className={styles.main}>
        <h1>Frequência</h1>
        <p>Em desenvolvimento...</p>
      </div>
    </div>
  )
}