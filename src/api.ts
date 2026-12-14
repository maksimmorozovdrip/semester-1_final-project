import { isBooking, isItem, isObject } from './rules'
import type { BookingInput } from './models'

// Отправляет запрос к API и сообщает, если с сервером нет связи.
async function request(path: string, method = 'GET', body?: unknown): Promise<unknown> {
  let response: Response
  try {
    response = await fetch('/api/' + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw Error('Нет связи с сервером. Обновите данные перед повтором.')
  }

  // Читаем ответ и при ошибке показываем причину отказа.
  const result: unknown = await response.json().catch(() => null)
  if (response.ok) return result
  if (isObject(result) && isObject(result.error) && typeof result.error.message === 'string') {
    throw Error(result.error.message)
  }
  throw Error(`Ошибка HTTP ${response.status}. Обновите данные перед повтором.`)
}

// Загружает каталог и проверяет каждый сеанс.
export async function getItems() {
  const data = await request('items')
  if (!Array.isArray(data) || !data.every(isItem)) throw Error('Неверные данные каталога.')
  return data
}

// Получает список заявок и проверяет их поля.
export async function getBookings() {
  const data = await request('bookings')
  if (!Array.isArray(data) || !data.every(isBooking)) throw Error('Неверный список заявок.')
  return data
}

// Отправляет заявку и проверяет, что сервер принял бронь.
export async function createBooking(input: BookingInput) {
  const data = await request('bookings', 'POST', input)
  if (!isBooking(data) || data.status !== 'active') {
    throw Error('Нет подтверждения. Обновите данные перед повтором.')
  }
  return data
}

// Отменяет бронь и сверяет id и статус заявки в ответе.
export async function cancelBooking(id: string) {
  const data = await request('bookings/' + encodeURIComponent(id), 'PATCH', { status: 'cancelled' })
  if (!isBooking(data) || data.id !== id || data.status !== 'cancelled') {
    throw Error('Обновите данные и проверьте статус.')
  }
  return data
}
