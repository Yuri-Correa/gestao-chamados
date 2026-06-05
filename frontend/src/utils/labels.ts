export const ticketStatusLabels: Record<string, string> = {
  Open: 'Aberto',
  InAnalysis: 'Em análise',
  InProgress: 'Em andamento',
  WaitingClient: 'Aguardando cliente',
  Resolved: 'Resolvido',
  Closed: 'Fechado',
  Cancelled: 'Cancelado',
}

export const ticketPriorityLabels: Record<string, string> = {
  Low: 'Baixa',
  Medium: 'Média',
  High: 'Alta',
  Critical: 'Crítica',
}

export const ticketCategoryLabels: Record<string, string> = {
  Access: 'Acesso',
  System: 'Sistema',
  Infrastructure: 'Infraestrutura',
  General: 'Geral',
}

export const roleLabels: Record<string, string> = {
  Admin: 'Administrador',
  Attendant: 'Atendente',
  Requester: 'Solicitante',
}

export const scenarioLabels: Record<string, string> = {
  Essential: 'Essencial',
  Recommended: 'Recomendado',
  Complete: 'Completo',
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
