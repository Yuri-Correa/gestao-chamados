import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConfirmDeactivateCategoryModal } from './ConfirmDeactivateCategoryModal'

describe('ConfirmDeactivateCategoryModal', () => {
  afterEach(() => cleanup())

  it('renderiza dialogo e mensagem da categoria', () => {
    render(
      <ConfirmDeactivateCategoryModal
        open
        categoryName="Infraestrutura"
        hasChildren={false}
        loading={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.getByRole('dialog', { name: 'Confirmar desativação' })).toBeInTheDocument()
    expect(screen.getByText('Infraestrutura')).toBeInTheDocument()
  })

  it('exibe aviso quando ha subcategorias', () => {
    render(
      <ConfirmDeactivateCategoryModal
        open
        categoryName="Sistemas"
        hasChildren
        loading={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(
      screen.getByText(/As subcategorias ativas vinculadas a esta categoria também serão desativadas/i),
    ).toBeInTheDocument()
  })

  it('dispara confirmacao e cancelamento', async () => {
    const onConfirm = vi.fn()
    const onCancel = vi.fn()
    const user = userEvent.setup()

    render(
      <ConfirmDeactivateCategoryModal
        open
        categoryName="Acesso"
        hasChildren={false}
        loading={false}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Desativar categoria' }))
    expect(onConfirm).toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onCancel).toHaveBeenCalled()
  })

  it('nao renderiza quando fechado', () => {
    render(
      <ConfirmDeactivateCategoryModal
        open={false}
        categoryName="Acesso"
        hasChildren={false}
        loading={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
