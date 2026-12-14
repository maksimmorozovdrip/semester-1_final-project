import { categories, times, type Item } from './models'
import styles from './card.css?inline'

// Для светлых логотипов выбираем тёмный фон.
const darkBackground = ['item-c', 'item-d', 'item-e']

// Создаёт подпись с нужным текстом и CSS-классом.
function label(className: string, text: string) {
  const span = document.createElement('span')
  span.className = className
  span.textContent = text
  return span
}

// Находит логотип по id сеанса и подбирает фон.
function logo(item: Item) {
  const art = document.createElement('span')
  art.className = 'card__art'
  if (darkBackground.includes(item.id)) art.classList.add('card__art--dark')

  const image = document.createElement('img')
  image.alt = 'Логотип игры ' + item.title.split(' на ')[0]
  image.src = new URL(`./art/games/${item.id}.png`, import.meta.url).href
  art.append(image)
  return art
}

// Показывает игру и передаёт выбор посетителя в каталог.
export class ItemCard extends HTMLElement {
  private button = document.createElement('button')
  private itemId = ''

  // Помещает кнопку и стили карточки в Shadow DOM.
  constructor() {
    super()
    const root = this.attachShadow({ mode: 'open' })
    const style = document.createElement('style')
    style.textContent = styles
    this.button.className = 'card'
    root.append(style, this.button)
  }

  // Заполняет карточку данными сеанса.
  set item(item: Item) {
    this.itemId = item.id
    const title = document.createElement('strong')
    title.textContent = item.title
    const time = times[item.id]
    const era = 'Эпоха: ' + item.feature
    const free = item.remaining ? `Свободно: ${item.remaining} из ${item.capacity}` : 'Мест нет'

    // Собираем содержимое карточки внутри одной кнопки.
    this.button.replaceChildren(
      label('card__info', categories[item.category]),
      logo(item),
      label('card__era', time ? era + ' · ' + time : era),
      title,
      label('card__description', item.description),
      label('card__free', free),
    )
  }

  // Отправляет событие select-session с id выбранного сеанса.
  private select = () => {
    this.button.dispatchEvent(
      new CustomEvent('select-session', {
        detail: this.itemId,
        bubbles: true,
        composed: true,
      }),
    )
  }

  // При появлении карточки на странице подключает обработчик клика.
  connectedCallback() {
    this.button.addEventListener('click', this.select)
  }

  // Убирает обработчик, когда карточка исчезает со страницы.
  disconnectedCallback() {
    this.button.removeEventListener('click', this.select)
  }
}

// Регистрируем тег <item-card>.
customElements.define('item-card', ItemCard)
