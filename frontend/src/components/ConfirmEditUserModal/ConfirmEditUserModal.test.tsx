import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConfirmEditUserModal } from './ConfirmEditUserModal'

function ModalHarness({ onConfirm }: { onConfirm: () => void }) {
  const [password, setPassword] = useState('')
  return (
    <ConfirmEditUserModal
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

describe('ConfirmEditUserModal', () => {
  afterEach(() => cleanup())

  it('exige senha e dispara confirmacao', async () => {
    const onConfirm = vi.fn()
    const user = userEvent.setup()

    render(<ModalHarness onConfirm={onConfirm} />)

    expect(screen.getByRole('dialog', { name: 'Confirmar alteração' })).toBeInTheDocument()

    await user.type(screen.getByLabelText('Sua senha'), 'Test@123')
    await user.click(screen.getByRole('button', { name: 'Atualizar usuário' }))
    expect(onConfirm).toHaveBeenCalled()
  })
})
