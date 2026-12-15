import {
  categories,
  type Category,
  type Session,
  type Item,
  type Booking,
  type BookingInput,
} from './models.ts'

// Считает свободные места на сеансе. Отменённые заявки пропускает.
export function remaining(item: Session, bookings: Booking[]): number {
  let free = item.capacity
  for (const booking of bookings) {
    if (booking.itemId === item.id && booking.status === 'active') {
      free -= booking.quantity
    }
  }
  return free
}

// Проверяет, что число мест целое, от 1 до 3 и не больше остатка.
export function fits(quantity: number, free = Infinity): boolean {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= 3 && quantity <= free
}

// Проверяет, что передан объект. Массивы и null не подходят.
export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Проверяет длину текста без пробелов по краям.
function text(value: unknown, min: number, max = Infinity): value is string {
  if (typeof value !== 'string') return false
  const length = value.trim().length
  return length >= min && length <= max
}

// Проверяет, что число целое и попадает в заданный диапазон.
function integer(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
}

// Ищет код категории в справочнике.
export function isCategory(value: unknown): value is Category {
  return typeof value === 'string' && Object.hasOwn(categories, value)
}

// Проверяет все поля сеанса из каталога.
export function isSession(value: unknown): value is Session {
  return (
    isObject(value) &&
    text(value.id, 1) &&
    text(value.title, 3, 80) &&
    isCategory(value.category) &&
    text(value.description, 40, 400) &&
    text(value.feature, 1, 80) &&
    integer(value.capacity, 3, 20)
  )
}

// Проверяет сеанс из ответа API, в том числе остаток мест.
export function isItem(value: unknown): value is Item {
  return isSession(value) && 'remaining' in value && integer(value.remaining, 0, value.capacity)
}

// Убирает пробелы по краям и превращает строку из цифр в число.
export function parseQuantity(value: unknown): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value.trim())) return NaN
  return Number(value)
}

// Возвращает ошибки формы по полям.
export function errors(data: Record<string, unknown>) {
  const issues: Partial<Record<keyof BookingInput, string>> = {}
  if (!text(data.itemId, 1)) issues.itemId = 'Выберите сессию в каталоге.'
  if (!text(data.name, 2, 60)) issues.name = 'Введите от 2 до 60 символов.'
  if (!text(data.email, 3, 120) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    issues.email = 'Введите адрес вида name@example.org.'
  }
  if (typeof data.quantity !== 'number' || !fits(data.quantity)) {
    issues.quantity = 'Введите целое число от 1 до 3.'
  }
  // Считаем все символы комментария, включая пробелы.
  if (typeof data.comment !== 'string' || data.comment.length > 200) {
    issues.comment = 'Допустимо до 200 символов.'
  }
  return issues
}

// Проверяет, подходит ли объект для создания заявки.
export function isBookingInput(value: unknown): value is BookingInput {
  return isObject(value) && Object.keys(errors(value)).length === 0
}

// Проверяет сохранённую заявку вместе с её id, статусом и датой.
export function isBooking(value: unknown): value is Booking {
  return (
    isObject(value) &&
    isBookingInput(value) &&
    text(value.id, 1) &&
    (value.status === 'active' || value.status === 'cancelled') &&
    typeof value.createdAt === 'string' &&
    Number.isFinite(Date.parse(value.createdAt))
  )
}
