import { getItems, getBookings, createBooking, cancelBooking } from './api'
import { ItemCard } from './card'
import { categories, times, type Item, type Booking } from './models'
import { errors, parseQuantity } from './rules'
import { readDraft, saveDraft, removeDraft, type Draft, readFilters, saveFilters } from './storage'

// Ищет элемент по id. Если его нет, выдаёт ошибку.
function element(id: string) {
  const node = document.getElementById(id)
  if (!node) throw Error('Нет элемента ' + id)
  return node
}

// Находим на странице каталог, форму и список заявок.
const search = document.querySelector<HTMLInputElement>('#search')!
const filters = element('filters')
const cards = element('cards')
const dialog = document.querySelector('dialog')!
const form = document.querySelector('form')!
const comment = form.querySelector<HTMLTextAreaElement>('[name="comment"]')!
const commentCount = element('comment-count')
const fields = document.querySelector('fieldset')!
const result = element('result')
const list = element('list')
const record = document.querySelector<HTMLTemplateElement>('#record')!
const refresh = document.querySelector<HTMLButtonElement>('#refresh')!
const status = element('action')

// Запоминаем загруженные игры, выбор посетителя и состояние запросов.
let items: Item[] = []
let category = ''
let selected = ''
let busy = false
let loaded = false

// Показывает игры, которые подходят и по названию, и по категории.
function renderCatalog() {
  const query = search.value.trim().toLowerCase()
  const found = items.filter((item) => {
    const matchesCategory = !category || item.category === category
    return matchesCategory && (item.description.toLowerCase().includes(query)|| item.title.toLowerCase().includes(query) )
  })

  // Обновляем счётчик и фильтры. Если совпадений нет, предлагаем сбросить поиск.
  element('total').textContent = loaded ? `${found.length} из ${items.length}` : ''
  element('empty').hidden = items.length === 0 || found.length > 0
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.value === category))
  }

  // Вместо прежних карточек выводим найденные игры.
  cards.replaceChildren()
  for (const item of found) {
    const card = new ItemCard()
    card.item = item
    card.toggleAttribute('selected', selected === item.id)
    cards.append(card)
  }
}

// Применяет фильтры и запоминает их в этой вкладке.
function filter() {
  renderCatalog()
  try {
    saveFilters(search.value, category)
  } catch {
    element('filter-error').textContent = 'Браузер не сохранил фильтры.'
  }
}

// Создаёт кнопки категорий и настраивает поиск и сброс фильтров.
function setupFilters() {
  for (const [id, title] of Object.entries({ '': 'Все', ...categories })) {
    const button = document.createElement('button')
    button.value = id
    button.textContent = title
    button.onclick = () => {
      category = id
      filter()
    }
    filters.append(button)
  }

  search.oninput = filter
  element('reset').onclick = () => {
    category = ''
    search.value = ''
    filter()
    search.focus()
  }
}

// Показывает сведения о сеансе и подставляет его id в форму.
function showSelection() {
  const item = items.find((item) => item.id === selected)
  if (loaded && selected && !item) {
    selected = ''
    result.textContent = 'Этой сессии больше нет. Выберите другую, остальные поля сохранены.'
  }

  form.querySelector<HTMLInputElement>('[name="itemId"]')!.value = selected
  element('choose').hidden = Boolean(item)
  element('details').textContent = item?.title ?? 'Бронирование'
  element('description').textContent = item?.description ?? 'Выберите сессию в каталоге.'

  // Добавляем к описанию время начала, эпоху игры и число свободных мест.
  const time = times[selected] ? times[selected] + ' · ' : ''
  element('availability').textContent = item
    ? `${time}Эпоха: ${item.feature} · Свободно мест: ${item.remaining}`
    : ''
}

// Открывает форму и прокручивает её к началу.
function openBooking() {
  showSelection()
  dialog.showModal()
  dialog.scrollTop = 0
}

// Отмечаем выбранную игру в каталоге и открываем окно бронирования.
cards.addEventListener('select-session', (event) => {
  if (busy || !(event instanceof CustomEvent) || typeof event.detail !== 'string') return
  selected = event.detail
  result.textContent = ''
  element('itemId-error').textContent = ''
  cards.querySelector('[selected]')?.removeAttribute('selected')
  if (event.target instanceof ItemCard) event.target.setAttribute('selected', '')
  openBooking()
})

// Настраиваем кнопки «Бронь», «Закрыть окно» и «Выбрать сессию».
element('open-booking').onclick = openBooking
element('close-booking').onclick = () => dialog.close()
element('choose').onclick = () => {
  dialog.close()
  search.focus()
  element('catalog').scrollIntoView()
}

// Выводит историю заявок. Для каждой записи берёт копию шаблона.
function renderHistory(bookings: Booking[]) {
  element('count').textContent = String(bookings.length)
  list.textContent = bookings.length ? '' : 'Заявок пока нет.'

  for (const booking of bookings) {
    const row = document.importNode(record.content, true)
    const item = items.find((item) => item.id === booking.itemId)
    const active = booking.status === 'active'
    const state = active ? 'Действует' : 'Отменена'
    row.querySelector('strong')!.textContent = item?.title ?? booking.itemId
    row.querySelector('.record__details')!.textContent =
      `${booking.name} · Мест: ${booking.quantity} · ${state}`
    row.querySelector('.record__comment')!.textContent = booking.comment

    // Оставляем кнопку отмены только у активных заявок.
    const cancel = row.querySelector('button')!
    if (active) cancel.onclick = () => cancelOrder(booking.id)
    else cancel.remove()
    list.append(row)
  }
}

// Включает или отключает форму и кнопки по флагу busy.
function lock(value: boolean) {
  busy = value
  fields.disabled = value
  refresh.disabled = value
  for (const button of list.querySelectorAll('button')) button.disabled = value
}

// Возвращает текст ошибки. Если его нет, сообщает о сбое.
function message(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось выполнить действие.'
}

// Обновляет каталог и историю, когда сервер пришлёт оба списка.
async function reload() {
  lock(true)
  const loading = element('loading')
  const notice = element('notice')
  loading.textContent = 'Загружаем данные…'
  notice.replaceChildren()
  try {
    const [catalog, bookings] = await Promise.all([getItems(), getBookings()])
    items = catalog
    loaded = true
    loading.textContent = items.length ? '' : 'В музее пока нет сессий.'
    showSelection()
    renderCatalog()
    renderHistory(bookings)
  } catch (error) {
    // При сбое оставляем прежние данные и предлагаем загрузить их снова.
    loading.textContent = loaded
      ? 'Показаны данные последней успешной загрузки.'
      : 'Каталог недоступен.'
    const retry = document.createElement('button')
    retry.textContent = 'Обновить данные'
    retry.onclick = reload
    notice.append('Не удалось обновить данные. ' + message(error) + ' ', retry)
  } finally {
    lock(false)
  }
}

// Отменяет бронь и заново загружает заявки и свободные места.
async function cancelOrder(id: string) {
  if (busy) return
  lock(true)
  status.textContent = 'Отменяем…'
  try {
    await cancelBooking(id)
    status.textContent = 'Заявка отменена.'
  } catch (error) {
    status.textContent = message(error)
    lock(false)
    return
  }
  await reload()
}

// Показывает длину комментария при вводе, сбросе и восстановлении формы.
function updateCommentCount() {
  commentCount.textContent = String(comment.value.length)
}

// Убираем ошибку длины, когда комментарий снова укладывается в лимит.
comment.oninput = () => {
  updateCommentCount()
  const error = element('comment-error')
  if (error.textContent && comment.value.length <= 200) {
    if (result.textContent === error.textContent) result.textContent = ''
    error.textContent = ''
  }
}

// Читает поля формы как текст, включая количество мест.
function readForm(): Draft {
  const data = new FormData(form)
  // Возвращает текст поля по имени или пустую строку.
  function field(name: string) {
    const value = data.get(name)
    return typeof value === 'string' ? value : ''
  }
  return {
    itemId: field('itemId'),
    name: field('name'),
    email: field('email'),
    quantity: field('quantity'),
    comment: field('comment'),
  }
}

// Убирает сообщения об ошибках рядом с полями.
function clearErrors() {
  for (const node of form.querySelectorAll('.error')) node.textContent = ''
}

// Проверяет форму и переводит фокус на первое поле с ошибкой.
function validateForm() {
  clearErrors()
  const draft = readForm()
  const input = { ...draft, quantity: parseQuantity(draft.quantity) }
  const issues = Object.entries(errors(input))
  if (!issues.length) return input

  for (const [key, text] of issues) element(key + '-error').textContent = text
  const [field, reason] = issues[0]
  result.textContent = reason
  if (field === 'itemId') element('choose').focus()
  else form.querySelector<HTMLElement>(`[name="${field}"]`)?.focus()
  return null
}

// Удаляет черновик. Если это не удалось, возвращает предупреждение.
function clearDraft() {
  try {
    removeDraft()
    return ''
  } catch {
    return ' Не удалось удалить локальный черновик.'
  }
}

// Проверяем форму и не даём отправить заявку дважды.
form.onsubmit = async (event) => {
  event.preventDefault()
  if (busy) return
  const input = validateForm()
  if (!input) return

  lock(true)
  result.textContent = 'Отправляем заявку…'
  try {
    await createBooking(input)
  } catch (error) {
    // Если окно уже закрыто, показываем ошибку на самой странице.
    result.textContent = message(error)
    if (!dialog.open) status.textContent = result.textContent
    lock(false)
    return
  }

  // После подтверждения удаляем черновик, закрываем форму и обновляем список заявок.
  form.reset()
  updateCommentCount()
  result.textContent = ''
  status.textContent = 'Заявка сохранена.' + clearDraft()
  dialog.close()
  await reload()
  status.focus()
  element('history').scrollIntoView()
}

// По кнопке сохраняем черновик на этом устройстве.
element('draft').onclick = () => {
  try {
    saveDraft(readForm())
    result.textContent = 'Черновик сохранён на этом устройстве. Места ещё не заняты.'
  } catch {
    result.textContent = 'Не удалось сохранить черновик в браузере.'
  }
}

// Сбрасываем форму и выбор игры, удаляем черновик.
element('clear').onclick = () => {
  form.reset()
  updateCommentCount()
  selected = ''
  clearErrors()
  result.textContent = 'Форма очищена.' + clearDraft()
  showSelection()
  cards.querySelector('[selected]')?.removeAttribute('selected')
}

// Подставляет данные из черновика и открывает форму.
function restoreDraft() {
  const draft = readDraft()
  if (!draft) return
  selected = draft.itemId
  for (const [key, value] of Object.entries(draft)) {
    const field = form.elements.namedItem(key)
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
      field.value = value
    }
  }
  updateCommentCount()
  result.textContent = 'Восстановлен черновик. Места ещё не заняты.'
  openBooking()
}

// Восстанавливает фильтры и черновик, затем загружает каталог и заявки.
function start() {
  setupFilters()
  refresh.onclick = reload
  const warning = element('filter-error')
  try {
    const saved = readFilters()
    search.value = saved.search
    category = saved.category
  } catch {
    warning.textContent = 'Не удалось прочитать фильтры вкладки. Использованы исходные значения.'
  }
  try {
    restoreDraft()
  } catch {
    warning.textContent += ' Не удалось прочитать черновик. Можно заполнить форму заново.'
  }
  reload()
}

// Запускаем приложение.
start()
