// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { ServicesPanel, servicesZh } from '../src/client/ServicesPanel.tsx'
import { ServiceLinksStore } from '../src/client/service-links.ts'

afterEach(cleanup)

it('sets a service address, opens it in a new tab, and keeps a failed draft', () => {
  const values = new Map<string, string>()
  const services = new ServiceLinksStore({ getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value) } })
  const t = (key: keyof typeof servicesZh, params: Record<string, unknown> = {}) =>
    servicesZh[key].replace(/\{([^}]+)\}/g, (_match, name: string) => String(params[name]))
  render(<ServicesPanel services={services} t={t as never} />)
  expect(screen.getByRole('link', { name: '打开 Magpie' }).getAttribute('href')).toBe('http://127.0.0.1:3430/')
  fireEvent.click(screen.getByRole('button', { name: '编辑 Magpie' }))
  fireEvent.change(screen.getByLabelText('访问地址'), { target: { value: 'javascript:alert(1)' } })
  fireEvent.click(screen.getByRole('button', { name: '保存' }))
  expect(screen.getByRole('alert').textContent).toContain('HTTP')
  fireEvent.change(screen.getByLabelText('访问地址'), { target: { value: 'http://localhost:3430' } })
  fireEvent.click(screen.getByRole('button', { name: '保存' }))
  const link = screen.getByRole('link', { name: '打开 Magpie' })
  expect(link.getAttribute('href')).toBe('http://localhost:3430/')
  expect(link.getAttribute('target')).toBe('_blank')
  expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  fireEvent.click(screen.getByRole('button', { name: '删除 Magpie' }))
  expect(screen.queryByRole('link', { name: '打开 Magpie' })).toBeNull()
  expect(services.getSnapshot()).toEqual([])
})
