import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Sidebar from '@/components/Sidebar'
import styles from '@/styles/Page.module.css'

export default function Aulas() {
  const router = useRouter()
  const [classes, setClasses] = useState<any[]>([])
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({ nome: '', dia_semana: 'Segunda', hora: '', limite: '20', tipo: '' })

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }
    loadClasses()
  }, [])

  const loadClasses = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/classes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      const allClasses: any[] = []
      Object.values(data).forEach((dayClasses: any) => allClasses.push(...dayClasses))
      setClasses(allClasses)
    } catch (error) {
      console.error(error)
    }
  }

  const handleSubmit = async (e: any) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/classes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({...formData, limite: parseInt(formData.limite), tipo: formData.nome})
      })
      if (response.ok) {
        alert('Aula criada!')
        setShowModal(false)
        loadClasses()
      }
    } catch (error) {
      alert('Erro ao criar aula')
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm('Excluir esta aula?')) {
      try {
        const token = localStorage.getItem('token')
        await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/classes/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        })
        loadClasses()
      } catch (error) {
        alert('Erro')
      }
    }
  }

  return (
    <div className={styles.container}>
      <Sidebar activePage="aulas" />
      <div className={styles.main}>
        <div className={styles.header}>
          <div>
            <h1>Aulas</h1>
            <p>Gestão de aulas e horários</p>
          </div>
          <button className={styles.primaryBtn} onClick={() => setShowModal(true)}>+ Nova Aula</button>
        </div>

        <div className={styles.tableCard}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Aula</th>
                <th>Dia</th>
                <th>Hora</th>
                <th>Vagas</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {classes.map(c => (
                <tr key={c._id}>
                  <td><strong>{c.nome}</strong></td>
                  <td>{c.dia_semana}</td>
                  <td>{c.hora}</td>
                  <td>{c.vagas_disponiveis}/{c.limite}</td>
                  <td><button className={styles.deleteBtn} onClick={() => handleDelete(c._id)}>Excluir</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {showModal && (
          <div className={styles.modal} onClick={() => setShowModal(false)}>
            <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
              <h2>Nova Aula</h2>
              <form onSubmit={handleSubmit}>
                <input placeholder="Nome" value={formData.nome} onChange={e => setFormData({...formData, nome: e.target.value})} required />
                <select value={formData.dia_semana} onChange={e => setFormData({...formData, dia_semana: e.target.value})}>
                  <option>Segunda</option>
                  <option>Terça</option>
                  <option>Quarta</option>
                  <option>Quinta</option>
                  <option>Sexta</option>
                  <option>Sábado</option>
                </select>
                <input placeholder="Hora (HH:MM)" value={formData.hora} onChange={e => setFormData({...formData, hora: e.target.value})} required />
                <input type="number" placeholder="Limite" value={formData.limite} onChange={e => setFormData({...formData, limite: e.target.value})} required />
                <div className={styles.modalActions}>
                  <button type="button" onClick={() => setShowModal(false)}>Cancelar</button>
                  <button type="submit" className={styles.primaryBtn}>Criar</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}