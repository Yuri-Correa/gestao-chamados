import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  CheckCircleIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  MenuIcon,
  PlusIcon,
  XIcon,
} from './Icons'

describe('Icons', () => {
  it('renderiza ícones novos com aria-hidden', () => {
    const { container } = render(
      <div>
        <PlusIcon size={16} />
        <CheckCircleIcon />
        <ExternalLinkIcon />
        <ChevronDownIcon />
        <MenuIcon />
        <XIcon />
      </div>,
    )
    const svgs = container.querySelectorAll('svg')
    expect(svgs.length).toBe(6)
    svgs.forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'))
  })
})
