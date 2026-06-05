import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function LgpdPage() {
  const { canLgpd, user } = useAuth()

  if (!canLgpd) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h2>LGPD — Proteção de Dados</h2>
          <p className="page-subtitle">Conformidade e consentimento (cenário Completo)</p>
        </div>
      </div>

      <div className="card lgpd-card">
        <h3>Política de Privacidade</h3>
        <p>
          Este sistema trata dados pessoais conforme a Lei Geral de Proteção de Dados (Lei nº
          13.709/2018). Os dados coletados são utilizados exclusivamente para gestão de chamados
          e comunicação relacionada ao atendimento.
        </p>

        <h3>Seus direitos</h3>
        <ul className="lgpd-list">
          <li>Acesso aos dados pessoais armazenados</li>
          <li>Correção de dados incompletos ou desatualizados</li>
          <li>Eliminação de dados desnecessários</li>
          <li>Revogação do consentimento a qualquer momento</li>
        </ul>

        <h3>Consentimento</h3>
        <p>
          Status atual:{' '}
          <span className={`badge ${user?.consentGiven ? 'badge-success' : 'badge-warning'}`}>
            {user?.consentGiven ? 'Consentimento registrado' : 'Pendente'}
          </span>
        </p>

        {!user?.consentGiven && (
          <button type="button" className="btn btn-primary">
            Registrar consentimento
          </button>
        )}
      </div>
    </div>
  )
}
