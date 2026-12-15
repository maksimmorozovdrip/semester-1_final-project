// Сопоставляем коды категорий с названиями для каталога.
export const categories = { arcade: 'Аркады', console: 'Консоли', computer: 'Домашние компьютеры' }
export type Category = keyof typeof categories

// Описывает один сеанс из items.json.
export interface Session {
  id: string
  title: string
  category: Category
  description: string
  feature: string
  capacity: number
}

// Дополняет сеанс числом свободных мест.
export interface Item extends Session {
  remaining: number
}
33
// Задаёт поля, которые форма отправляет на сервер.
export interface BookingInput {
  itemId: string
  name: string
  email: string
  quantity: number
  comment: string
}

// Добавляет к заявке id, статус и дату создания.
export interface Booking extends BookingInput {
  id: string
  status: 'active' | 'cancelled'
  createdAt: string
}

// Сопоставляем каждому сеансу время начала.
export const times: Record<string, string> = {
  'item-a': '10:00',
  'item-b': '10:30',
  'item-c': '11:00',
  'item-d': '11:30',
  'item-e': '12:00',
  'item-f': '12:30',
  'item-g': '13:00',
  'item-h': '13:30',
  'item-i': '14:00',
  'item-j': '14:30',
  'item-k': '15:00',
  'item-l': '15:30',
}
