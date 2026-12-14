import { isCategory, isObject } from './rules'

// Описывает черновик. Количество мест здесь ещё хранится как текст.
export interface Draft {
  itemId: string
  name: string
  email: string
  quantity: string
  comment: string
}

const draftKey = 'pixel.draft'

// Читает черновик из localStorage и проверяет типы полей.
export function readDraft(): Draft | null {
  const raw = localStorage.getItem(draftKey)
  if (raw === null) return null
  const data: unknown = JSON.parse(raw)
  if (!isObject(data)) throw Error('Неверный черновик')

  const { itemId, name, email, quantity, comment } = data
  if (
    typeof itemId !== 'string' ||
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof quantity !== 'string' ||
    typeof comment !== 'string'
  ) {
    throw Error('Неверные поля черновика')
  }
  return { itemId, name, email, quantity, comment }
}

// Сохраняет черновик, чтобы его можно было открыть после закрытия вкладки.
export function saveDraft(data: Draft) {
  localStorage.setItem(draftKey, JSON.stringify(data))
}

// Удаляет из localStorage только черновик музея.
export function removeDraft() {
  localStorage.removeItem(draftKey)
}

const filtersKey = 'pixel.filters'

// Восстанавливает поиск и категорию из sessionStorage.
export function readFilters() {
  const raw = sessionStorage.getItem(filtersKey)
  if (raw === null) return { search: '', category: '' }

  const data: unknown = JSON.parse(raw)
  if (!isObject(data) || typeof data.search !== 'string') throw Error('Неверные фильтры')
  if (data.category !== '' && !isCategory(data.category)) throw Error('Неизвестная категория')
  return { search: data.search, category: data.category }
}

// Запоминает фильтры до закрытия вкладки.
export function saveFilters(search: string, category: string) {
  sessionStorage.setItem(filtersKey, JSON.stringify({ search, category }))
}
