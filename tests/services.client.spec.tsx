// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { ServicesPanel, servicesZh } from '../src/client/ServicesPanel.tsx'
import { ServiceLinksStore } from '../src/client/service-links.ts'

afterEach(cleanup)

it('edits a service address, opens it inside DSH, and keeps a failed draft', () => {
  const values = new Map<string, string>()
  const services = new ServiceLinksStore({ getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value) } })
  const t = (key: keyof typeof servicesZh, params: Record<string, unknown> = {}) =>
    servicesZh[key].replace(/\{([^}]+)\}/g, (_match, name: string) => String(params[name]))
  render(<ServicesPanel services={services} t={t as never} />)
  expect(screen.getByRole('button', { name: '打开 Magpie' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '编辑 Magpie' }))
  fireEvent.change(screen.getByLabelText('访问地址'), { target: { value: 'javascript:alert(1)' } })
  fireEvent.click(screen.getByRole('button', { name: '保存' }))
  expect(screen.getByRole('alert').textContent).toContain('HTTP')
  fireEvent.change(screen.getByLabelText('访问地址'), { target: { value: 'http://localhost:3430' } })
  fireEvent.click(screen.getByRole('button', { name: '保存' }))
  fireEvent.click(screen.getByRole('button', { name: '打开 Magpie' }))
  const frame = screen.getByTitle('Magpie')
  expect(frame.getAttribute('src')).toBe(new URL('./services/magpie/', document.baseURI).href)
  expect(screen.queryByRole('button', { name: '添加服务' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '返回服务列表' }))
  fireEvent.click(screen.getByRole('button', { name: '删除 Magpie' }))
  expect(screen.queryByRole('button', { name: '打开 Magpie' })).toBeNull()
  expect(services.getSnapshot()).toEqual([])
})
