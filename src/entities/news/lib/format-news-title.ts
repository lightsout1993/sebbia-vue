export const formatNewsTitle = (id: number | string, title = ''): string => {
  const text = title.trim()
  return text.length > 0 ? text : `Новость №${id}`
}
