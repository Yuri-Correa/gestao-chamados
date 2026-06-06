import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConfirmDeleteUserModal } from './ConfirmDeleteUserModal'

function ModalHarness({ onConfirm }: { onConfirm: () => void }) {
  const [password, setPassword] = useState('')
  return (
    <ConfirmDeleteUserModal
      open
      userName="Usuario Teste"
      password={password}
      error=""
      loading={false}
      onPasswordChange={setPassword}
      onConfirm={onConfirm}
      onCancel={vi.fn()}
    />
  )
}

describe('ConfirmDeleteUserModal', () => {
  afterEach(() => cleanup())

  it('exige senha e dispara confirmacao', async () => {
    const onConfirm = vi.fn()
    const user = userEvent.setup()

    render(<ModalHarness onConfirm={onConfirm} />)

    expect(screen.getByRole('dialog', { name: 'Confirmar exclusão' })).toBeInTheDocument()

    await user.type(screen.getByLabelText('Sua senha'), 'Test@123')
    await user.click(screen.getByRole('button', { name: 'Excluir usuário' }))
    expect(onConfirm).toHaveBeenCalled()
  })

  it('nao renderiza quando fechado', () => {
    render(
      <ConfirmDeleteUserModal
        open={false}
        userName="Usuario Teste"
        password=""
        error=""
        loading={false}
        onPasswordChange={vi.fn()}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
