import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Sidebar from '@/components/Sidebar'
import styles from '@/styles/Page.module.css'

export default function Alunos() {
  const router = useRouter()
  const [students, setStudents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({ nome: '', email: '', telefone: '', password: '' })

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }
    loadStudents()
  }, [])

  const loadStudents = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/students`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      const data = await response.json()
      setStudents(data)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: any) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/register-student`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(formData)
      })
      if (response.ok) {
        alert('Aluno criado com sucesso!')
        setShowModal(false)
        setFormData({ nome: '', email: '', telefone: '', password: '' })
        loadStudents()
      }
    } catch (error) {
      alert('Erro ao criar aluno')
    }
  }

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este aluno?')) {
      try {
        const token = localStorage.getItem('token')
        await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/admin/students/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        })
        loadStudents()
      } catch (error) {
        alert('Erro ao excluir aluno')
      }
    }
  }

  return (
    <div className={styles.container}>
      <Sidebar activePage="alunos" />
      <div className={styles.main}>
        <div className={styles.header}>
          <div>
            <h1>Alunos</h1>
            <p>Gestão de alunos do ginásio</p>
          </div>
          <button className={styles.primaryBtn} onClick={() => setShowModal(true)}>
            + Novo Aluno
          </button>
        </div>

        <div className={styles.tableCard}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Email</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {students.map(student => (
                <tr key={student._id}>
                  <td>
                    <div className={styles.userCell}>
                      <div className={styles.avatar}>{student.nome[0]}</div>
                      <span>{student.nome}</span>
                    </div>
                  </td>
                  <td>{student.email}</td>
                  <td><span className={styles.badge}>Ativo</span></td>
                  <td>
                    <button className={styles.deleteBtn} onClick={() => handleDelete(student._id)}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {showModal && (
          <div className={styles.modal} onClick={() => setShowModal(false)}>
            <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
              <h2>Novo Aluno</h2>
              <form onSubmit={handleSubmit}>
                <input placeholder="Nome" value={formData.nome} onChange={e => setFormData({...formData, nome: e.target.value})} required />
                <input type="email" placeholder="Email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} required />
                <input placeholder="Telefone" value={formData.telefone} onChange={e => setFormData({...formData, telefone: e.target.value})} />
                <input type="password" placeholder="Senha" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} required />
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