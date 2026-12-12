const formatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export const formatNewsDate = (value: string): string => {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Дата неизвестна' : formatter.format(date)
}
