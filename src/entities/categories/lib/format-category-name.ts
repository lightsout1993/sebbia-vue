export const formatCategoryName = (id: number | string, name = ''): string => {
  const text = name.trim()
  return text.length > 0 ? text : `Категория №${id}`
}
