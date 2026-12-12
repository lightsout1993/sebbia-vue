import { mount } from '@vue/test-utils'
import { describe, expect, test } from 'vitest'
import HomePage from './HomePage.vue'

describe('HomePage', () => {
  test('показывает заголовок страницы', () => {
    const wrapper = mount(HomePage)
    expect(wrapper.get('h1').text()).toBe('Новости Sebbia')
  })
})
