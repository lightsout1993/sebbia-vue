import { createPinia } from 'pinia'
import { expect, test } from 'vitest'
import { useNewsArchive } from './archive'

const story = (id: number) => ({
  id,
  title: `Публикация №${id}`,
  date: '2016-09-10',
  shortDescription: 'Анонс',
})

test('при сдвиге ленты сбрасывает только последующие страницы этой категории', () => {
  const archive = useNewsArchive(createPinia())
  archive.savePage(0, 1, [story(1)])
  archive.savePage(0, 2, [story(2)])
  archive.savePage(0, 3, [story(3)])
  archive.savePage(0, 4, [])
  archive.savePage(1, 3, [story(4)])

  archive.savePage(0, 2, [story(5)])
  expect(archive.readPage(0, 1)).toStrictEqual([story(1)])
  expect(archive.readPage(0, 2)).toStrictEqual([story(5)])
  expect(archive.readPage(0, 3)).toBeUndefined()
  expect(archive.readPage(0, 4)).toBeUndefined()
  expect(archive.readPage(1, 3)).toStrictEqual([story(4)])
})

test('правка заголовка без сдвига ленты сохраняет следующую страницу в кэше', () => {
  const archive = useNewsArchive(createPinia())
  archive.savePage(0, 1, [story(1)])
  archive.savePage(0, 2, [story(2)])
  const edited = { ...story(1), title: 'Уточнённый заголовок' }
  archive.savePage(0, 1, [edited])
  expect(archive.readPage(0, 1)).toStrictEqual([edited])
  expect(archive.readPage(0, 2)).toStrictEqual([story(2)])
})
