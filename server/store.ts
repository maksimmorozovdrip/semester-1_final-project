import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Booking, Session } from '../src/models.ts'
import { isSession, isBooking, remaining } from '../src/rules.ts'

// Объединяет данные сеансов и заявок на время запроса.
interface MuseumData {
  items: Session[]
  bookings: Booking[]
}

// Выбираем папку из DATA_DIR или используем .runtime.
const directory = process.env.DATA_DIR || '.runtime'
const file = join(directory, 'bookings.json')

// Заменяет файл заявок только после успешной записи временной копии.
export function save(bookings: Booking[]) {
  mkdirSync(directory, { recursive: true })
  const temporary = file + '.tmp'
  writeFileSync(temporary, JSON.stringify(bookings, null, 2))
  renameSync(temporary, file)
}

// Создаёт пустой список при первом запуске и очищает его при сбросе.
export function initialize(reset = false) {
  if (!reset && existsSync(file)) return
  readCatalog()
  save([])
}

// Читает items.json и проверяет каждый сеанс.
function readCatalog(): Session[] {
  const items: unknown = JSON.parse(readFileSync('data/items.json', 'utf8'))
  if (!Array.isArray(items) || !items.every(isSession)) throw Error('Повреждён каталог')
  return items
}

// Сверяет заявки с каталогом и возвращает оба списка.
export function load(): MuseumData {
  const items = readCatalog()
  const bookings: unknown = JSON.parse(readFileSync(file, 'utf8'))
  if (!Array.isArray(bookings) || !bookings.every(isBooking)) throw Error('Повреждены заявки')

  // Ищем повторяющиеся id отдельно в каталоге и в списке заявок.
  const itemIds = new Set(items.map((item) => item.id))
  const bookingIds = new Set(bookings.map((booking) => booking.id))
  if (itemIds.size !== items.length || bookingIds.size !== bookings.length) {
    throw Error('Повторяющийся id')
  }

  // Ищем заявки на неизвестные сеансы и проверяем, нет ли лишних броней.
  if (bookings.some((booking) => !itemIds.has(booking.itemId))) {
    throw Error('Заявка ссылается на неизвестную сессию')
  }
  if (items.some((item) => remaining(item, bookings) < 0)) {
    throw Error('Превышено число мест')
  }
  return { items, bookings }
}
