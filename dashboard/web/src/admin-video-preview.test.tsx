import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from './app'
import { api, setToken } from './api'
import { calls, draft, installApi, world } from './testing'

afterEach(() => vi.restoreAllMocks())

async function manageVideo(needsSelfie: boolean) {
  const lesson = draft('training', 'Service training')
  lesson.items = [{ ...lesson.items[0], kind: 'video', filename: 'training.mp4', pages: 0 }]
  const state = world({ posts: [lesson] })
  state.session.role = 'admin'
  state.session.selfie = { enabled: true, required: needsSelfie }
  state.config.selfie_enabled = true
  installApi(state)
  window.history.pushState(null, '', '/admin')
  setToken('synthetic-admin')
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: 'Manage' }, { timeout: 4000 }))
  return screen.getByRole('button', { name: 'Watch video: training.mp4' })
}

test('a ready draft video opens with its personal watermark and closes back to its Watch button', async () => {
  const ticket = { url: '/api/video/ticket', path: '/api/video/ticket', email: 'admin@example.invalid', stamp: '10:15 UTC' }
  const video = vi.spyOn(api, 'video').mockResolvedValue(ticket)
  vi.spyOn(api, 'videoProgress').mockResolvedValue({ saved: true })
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})

  const watch = await manageVideo(false)
  expect(video).not.toHaveBeenCalled()
  fireEvent.click(watch)
  const watermark = await screen.findByLabelText('Personal watermark')
  expect(watermark.textContent).toContain(ticket.email)
  expect(watermark.textContent).toContain(ticket.stamp)
  expect(video).toHaveBeenCalledWith('view-item-training')
  const player = screen.getByLabelText('training.mp4', { selector: 'video' })
  expect(player.getAttribute('src')).toBe(ticket.url)

  fireEvent.click(screen.getByRole('button', { name: 'Close preview' }))
  expect(screen.queryByRole('region', { name: 'Draft video preview' })).toBeNull()
  expect(pause).toHaveBeenCalled()
  expect(player.getAttribute('src')).toBeNull()
  expect(document.activeElement).toBe(watch)
  expect(calls.some(call => call.url.endsWith('/publish'))).toBe(false)
})

test('an administrator who needs a selfie can enroll from the draft before requesting any media', async () => {
  const video = vi.spyOn(api, 'video')
  fireEvent.click(await manageVideo(true))
  fireEvent.click(await screen.findByRole('button', { name: 'Complete enrollment' }))
  await screen.findByRole('heading', { name: 'Your enrollment selfie' })
  expect(calls.some(call => call.url.endsWith('/views'))).toBe(false)
  expect(video).not.toHaveBeenCalled()
})
