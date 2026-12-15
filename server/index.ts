import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { build } from 'vite'
import { extname } from 'node:path'
import { randomUUID } from 'node:crypto'
import { initialize, load, save } from './store.ts'
import type { Booking } from '../src/models.ts'
import { errors, isBookingInput, isObject, remaining, fits } from '../src/rules.ts'

// При запуске с --seed очищаем заявки и завершаем программу.
if (process.argv[2] === '--seed') {
  initialize(true)
  console.log('Список заявок очищен.')
  process.exit(0)
}

// Возвращает список HTTP-методов, доступных по этому адресу.
function allowedMethods(resource: string, id?: string) {
  if (resource === 'items') return ['GET']
  if (id) return ['PATCH']
  return ['GET', 'POST']
}

// Читает запрос по частям и разбирает полученный JSON.
async function readJson(req: IncomingMessage): Promise<unknown> {
  let raw = ''
  req.setEncoding('utf8')
  for await (const part of req) raw += part
  return JSON.parse(raw)
}

// Обрабатывает запросы к каталогу и заявкам.
async function api(req: IncomingMessage, res: ServerResponse, path: string) {
  // Отправляет код ответа и данные в формате JSON.
  function reply(status: number, value: unknown) {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    })
    res.end(JSON.stringify(value))
  }

  // Возвращает код ошибки и её описание.
  function fail(status: number, code: string, message: string) {
    reply(status, { error: { code: `Не удалось загрузить каталог: ${message}. Повторите попытку.` } })
  }

  // Проверяем, существует ли адрес и разрешён ли для него этот метод.
  const route = path.match(/^\/api\/(items|bookings)(?:\/([^/]+))?$/)
  if (!route) return fail(404, 'NOT_FOUND', 'Маршрут не найден.')
  const [, resource, id] = route
  const methods = allowedMethods(resource, id)
  const method = req.method ?? ''
  if (!methods.includes(method)) {
    res.setHeader('Allow', methods.join(', '))
    return fail(405, 'METHOD_NOT_ALLOWED', 'Метод недоступен.')
  }

  // Для POST и PATCH проверяем Content-Type и читаем тело запроса.
  let body: Record<string, unknown> = {}
  if (method !== 'GET') {
    const type = req.headers['content-type']?.split(';')[0].trim().toLowerCase()
    if (type !== 'application/json') {
      return fail(415, 'UNSUPPORTED_MEDIA_TYPE', 'Ожидается application/json.')
    }
    try {
      const value = await readJson(req)
      if (!isObject(value)) return fail(400, 'VALIDATION_ERROR', 'Ожидается объект.')
      body = value
    } catch {
      return fail(400, 'INVALID_JSON', 'Не удалось прочитать JSON.')
    }

    // Для PATCH разрешаем только смену статуса на cancelled.
    if (method === 'PATCH' && (Object.keys(body).length !== 1 || body.status !== 'cancelled')) {
      return fail(400, 'VALIDATION_ERROR', 'Можно только отменить заявку.')
    }
  }

  // Читаем и сохраняем данные после проверки запроса.
  try {
    if (method === 'POST') {
      // Проверяем поля заявки и отклоняем лишние.
      const allowed = ['itemId', 'name', 'email', 'quantity', 'comment']
      if (Object.keys(body).some((key) => !allowed.includes(key))) {
        return fail(400, 'VALIDATION_ERROR', 'Лишнее поле.')
      }
      const input = { comment: '', ...body }
      if (!isBookingInput(input)) {
        return fail(400, 'VALIDATION_ERROR', Object.values(errors(input))[0])
      }

      // Находим сеанс и проверяем, хватит ли мест.
      const { items, bookings } = load()
      const item = items.find((item) => item.id === input.itemId)
      if (!item) return fail(404, 'NOT_FOUND', 'Сессия не найдена.')
      const free = remaining(item, bookings)
      if (!fits(input.quantity, free)) {
        return fail(409, 'CAPACITY_EXCEEDED', 'Недостаточно мест. Свободно: ' + free)
      }

      // Сначала сохраняем заявку в файле, затем подтверждаем бронь.
      const booking: Booking = {
        id: randomUUID(),
        itemId: item.id,
        name: input.name.trim(),
        email: input.email.trim(),
        quantity: input.quantity,
        comment: input.comment,
        status: 'active',
        createdAt: new Date().toISOString(),
      }
      bookings.unshift(booking)
      save(bookings)
      return reply(201, booking)
    }

    const { items, bookings } = load()

    // Считаем свободные места и возвращаем один сеанс или весь каталог.
    if (resource === 'items') {
      const catalog = items.map((item) => ({ ...item, remaining: remaining(item, bookings) }))
      if (!id) return reply(200, catalog)
      const item = catalog.find((item) => item.id === id)
      if (!item) return fail(404, 'NOT_FOUND', 'Сессия не найдена.')
      return reply(200, item)
    }

    // Возвращаем все заявки, в том числе отменённые.
    if (method === 'GET') return reply(200, bookings)

    // Отменяем заявку по id. При повторной отмене просто возвращаем ту же запись.
    if (method === 'PATCH') {
      const booking = bookings.find((booking) => booking.id === id)
      if (!booking) return fail(404, 'NOT_FOUND', 'Заявка не найдена.')
      if (booking.status === 'active') {
        booking.status = 'cancelled'
        save(bookings)
      }
      return reply(200, booking)
    }
  } catch (error) {
    console.error(error)
    fail(500, 'STORAGE_ERROR', 'Не удалось прочитать или сохранить данные музея.')
  }
}

// При первом запуске создаём файл для заявок.
try {
  initialize()
} catch (error) {
  console.error(error)
}

// Подбираем Content-Type по расширению файла.
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
}

// Собираем сайт в памяти, чтобы не создавать папку dist.
const result = await build({ build: { write: false } })
if (!('output' in result)) throw Error('Ожидалась одна сборка сайта')

// Связываем каждый адрес с содержимым файла из сборки.
const files = new Map<string, string | Uint8Array>()
for (const file of result.output) {
  const content = file.type === 'chunk' ? file.code : file.source
  files.set('/' + file.fileName, content)
}

// Отдаёт запрошенный файл или возвращает 404, если файла нет.
function serveFile(path: string, res: ServerResponse) {
  const file = path === '/' ? '/index.html' : path
  const content = files.get(file)
  if (content === undefined) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    return res.end('Файл не найден.')
  }
  res.writeHead(200, { 'Content-Type': types[extname(file)] })
  res.end(content)
}

// Запросы к /api передаём функции api, остальные обрабатывает serveFile.
const server = createServer((req, res) => {
  const path = (req.url ?? '/').split('?')[0]
  if (path === '/api' || path.startsWith('/api/')) return api(req, res, path)
  serveFile(path, res)
})

// Запускаем сервер на этом компьютере.
const port = Number(process.env.PORT || 3000)
server.listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
