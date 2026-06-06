import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ThemeProvider } from '../context/ThemeContext'
import type { FeatureFlags } from '../features/featureGates'
import { NewTicketPage } from './NewTicketPage'

const mockNavigate = vi.fn()

const defaultFlags: FeatureFlags = {
  notifications: true,
  attachments: true,
  slaOverdueBadges: true,
  reports: true,
  roleDashboards: true,
  lgpdPages: true,
  emailFeatures: true,
  slaConfig: true,
}

let mockFlags: FeatureFlags = { ...defaultFlags }

const mockCreate = vi.fn()
const mockUploadAttachment = vi.fn()
const mockListActiveTree = vi.fn()

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  }
})

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ flags: mockFlags }),
}))

vi.mock('../api/client', () => ({
  api: {
    tickets: {
      create: (...args: unknown[]) => mockCreate(...args),
      uploadAttachment: (...args: unknown[]) => mockUploadAttachment(...args),
    },
    ticketCategories: {
      listActiveTree: () => mockListActiveTree(),
    },
  },
}))

const sampleCategories = [
  {
    id: 'cat-1',
    name: 'Suporte',
    defaultPriority: 'Medium' as const,
    children: [],
  },
]

function renderNewTicket() {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))

  return render(
    <ThemeProvider>
      <MemoryRouter>
        <NewTicketPage />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('NewTicketPage attachments', () => {
  beforeEach(() => {
    mockFlags = { ...defaultFlags, attachments: true }
    mockNavigate.mockReset()
    mockCreate.mockReset()
    mockUploadAttachment.mockReset()
    mockListActiveTree.mockResolvedValue(sampleCategories)
    mockCreate.mockResolvedValue({ id: 'ticket-1', number: 42 })
    mockUploadAttachment.mockResolvedValue(undefined)
  })

  afterEach(() => cleanup())

  it('exibe botão de anexar quando feature attachments está ativa', async () => {
    renderNewTicket()
    expect(await screen.findByText('Anexos (opcional)')).toBeInTheDocument()
    expect(screen.getByText('Anexar arquivo')).toBeInTheDocument()
  })

  it('não exibe seção de anexos quando feature attachments está desativada', async () => {
    mockFlags = { ...defaultFlags, attachments: false }
    renderNewTicket()
    await screen.findByRole('button', { name: /Abrir chamado/i })
    expect(screen.queryByText('Anexos (opcional)')).not.toBeInTheDocument()
    expect(screen.queryByText('Anexar arquivo')).not.toBeInTheDocument()
  })

  it('adiciona arquivo pendente e permite remover', async () => {
    renderNewTicket()
    await screen.findByText('Anexar arquivo')

    const user = userEvent.setup()
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['pdf-content'], 'relatorio.pdf', { type: 'application/pdf' })
    await user.upload(input, file)

    expect(screen.getByText('relatorio.pdf')).toBeInTheDocument()
    expect(screen.getByText('11 B')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remover relatorio.pdf' }))
    expect(screen.queryByText('relatorio.pdf')).not.toBeInTheDocument()
  })

  it('rejeita arquivo maior que 10 MB', async () => {
    renderNewTicket()
    await screen.findByText('Anexar arquivo')

    const user = userEvent.setup()
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    const bigFile = new File([new ArrayBuffer(10 * 1024 * 1024 + 1)], 'grande.pdf', {
      type: 'application/pdf',
    })
    await user.upload(input, bigFile)

    expect(screen.getByText('Arquivo excede 10 MB.')).toBeInTheDocument()
    expect(screen.queryByText('grande.pdf')).not.toBeInTheDocument()
  })

  it('cria chamado e envia anexos pendentes', async () => {
    renderNewTicket()
    await screen.findByText('Anexar arquivo')

    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Título'), 'Chamado com anexo')
    await user.type(screen.getByLabelText('Descrição'), 'Descrição do chamado')

    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    const file = new File(['pdf-content'], 'evidencia.pdf', { type: 'application/pdf' })
    await user.upload(input, file)

    await user.click(screen.getByRole('button', { name: /Abrir chamado/i }))

    await waitFor(() => {
      expect(mockCreate).toHaveBeenCalledOnce()
      expect(mockUploadAttachment).toHaveBeenCalledWith('ticket-1', file)
      expect(mockNavigate).toHaveBeenCalledWith('/tickets/ticket-1')
    })
  })
})
