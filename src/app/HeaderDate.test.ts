import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { nextTick } from 'vue'
import HeaderDate from './HeaderDate.vue'

enableAutoUnmount(afterEach)

describe('Дата в шапке', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 59))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('обновляет день недели, дату и год в местную полночь', async () => {
    const wrapper = mount(HeaderDate)
    expect(wrapper.text()).toContain('четверг, 31 декабря 2026')
    await vi.advanceTimersByTimeAsync(1000)
    expect(wrapper.text()).toContain('пятница, 1 января 2027')
    expect(wrapper.get('time').attributes('datetime')).toBe('2027-01-01')
  })

  test('после пробуждения вкладки заново планирует ближайшую полночь', async () => {
    const wrapper = mount(HeaderDate)
    vi.setSystemTime(new Date(2027, 0, 2, 23, 59, 58))
    document.dispatchEvent(new Event('visibilitychange'))
    await nextTick()
    expect(wrapper.get('time').attributes('datetime')).toBe('2027-01-02')
    await vi.advanceTimersByTimeAsync(2000)
    expect(wrapper.get('time').attributes('datetime')).toBe('2027-01-03')
  })
})
