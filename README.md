# «Пиксель» · музей ретроигр

Тема 19. В каталоге 12 сеансов на 20 января 2027 года. Найдите игру по названию или категории, откройте карточку и забронируйте от 1 до 5 мест. Отменить бронь можно в списке заявок.

[ТЗ](docs/ТЗ.md) · [Проверки](docs/Проверки.md) · [Карта файлов](#карта-файлов) · [Контракт API](<docs/Данные и API.md>)

## Запуск

Нужны Node.js 22.22.2 и npm 10 или новее. В корне проекта выполните обе команды.

```bash
npm ci
npm start
```

Откройте [127.0.0.1:3000](http://127.0.0.1:3000). Vite собирает сайт в памяти. Для повторного запуска достаточно `npm start`.

| Команда | Что делает |
| --- | --- |
| `npm run dev` | Запускает режим разработки с автообновлением на [localhost:5173](http://localhost:5173) |
| `npm run typecheck` | Проверяет типы в клиентском и серверном коде |
| `npm run build` | Проверяет типы и собирает сайт в `dist/` |
| `npm run preview` | Показывает последнюю сборку на [localhost:4173](http://localhost:4173) |
| `npm run check` | Проверяет типы, стиль и форматирование кода, затем собирает сайт |

## Карта файлов

| Файл | Что в нём искать |
| --- | --- |
| `index.html` | Разметка страницы, окно бронирования и шаблон заявки |
| `src/main.ts` | Поиск, фильтры, выбор игры и отправка формы |
| `src/card.ts`, `src/card.css` | Как устроена и оформлена карточка игры |
| `src/styles.css` | Сетка каталога, цвета, кнопки и мобильная версия |
| `src/art/`, `src/fonts/` | Логотипы игр, рисунки и шрифт |
| `data/items.json` | Названия игр, описания, эпохи и вместимость сеансов |
| `src/models.ts` | Расписание, категории и типы данных |
| `src/rules.ts` | Проверка полей и подсчёт свободных мест |
| `src/storage.ts` | Сохранение черновика и фильтров в браузере |
| `src/api.ts` | Запросы к серверу и обработка ошибок |
| `server/index.ts` | Запуск сайта, создание и отмена заявок |
| `server/store.ts` | Чтение каталога и запись заявок в `.runtime/bookings.json` |
| `package.json`, `tsconfig.json`, `vite.config.mjs` | Команды запуска, настройки TypeScript и Vite |


## Как устроена бронь

Клиент и сервер написаны на TypeScript. Сервер читает каталог из `data/items.json` и при первом запуске создаёт `.runtime/bookings.json` для заявок. 

Фильтры хранятся в `sessionStorage` до закрытия вкладки. Черновик в `localStorage` можно открыть и позже. Он не занимает места.

При отправке формы сервер проверяет заявку и пересчитывает свободные места. Если из пяти мест на OutRun забронировать два, останется три. После отмены снова будет пять. Если мест не хватает, сервер возвращает код 409, а введённые данные остаются в форме.

Новые заявки появляются в начале списка. При одинаковом времени создания выше в списке стоит заявка, которую сервер записал последней.

**Сброс удаляет все заявки.** Остановите сервер и выполните `npm run seed`. Каталог останется прежним. 

JSON сохраняет числа и структуру записей, а Node.js читает его без дополнительных библиотек. Пример экспорта каталога в CSV с запятой и кавычками внутри полей.

```csv
id,title,category,capacity,summary
item-a,OutRun на автомате Sega,arcade,5,"Гонка на Ferrari, выбор маршрута"
item-b,Tetris на Game Boy,console,8,"Игра ""Тетрис"" на Game Boy"
```

## Источники и вклад ИИ
ИИ был использован для разметки сайта и дизайна. TS код и логика была написано самостоятельно. 

Разметка адаптирована из [HTML5 Boilerplate](https://github.com/h5bp/html5-boilerplate/blob/main/src/index.html) ([MIT](docs/HTML5-Boilerplate-LICENSE.txt)). На главном экране изображён [краб из Space Invaders](https://spaceinvaders.fandom.com/wiki/Crab_%28Medium_Invader%29). Шрифт [Press Start 2P](https://github.com/google/fonts/tree/main/ofl/pressstart2p) подключён локально ([OFL](src/fonts/OFL.txt)).

<details>
<summary>Описания и логотипы игр</summary>

Описания пересказаны по статьям Википедии. Логотипы взяты из LaunchBox Games Database.

| Игра | Статья |
| --- | --- |
| OutRun на автомате Sega | [Википедия](<https://ru.wikipedia.org/wiki/Out_Run>) |
| Tetris на Game Boy | [Википедия](<https://ru.wikipedia.org/wiki/Тетрис>) |
| Prince of Persia на Apple II | [Википедия](<https://ru.wikipedia.org/wiki/Prince_of_Persia_(игра,_1989)>) |
| Pac-Man на автомате Namco | [Википедия](<https://ru.wikipedia.org/wiki/Pac-Man>) |
| Sonic на Sega Mega Drive | [Википедия](<https://ru.wikipedia.org/wiki/Sonic_the_Hedgehog_(игра,_16_бит)>) |
| SimCity 2000 на ПК | [Википедия](<https://ru.wikipedia.org/wiki/SimCity_2000>) |
| Pong на автомате Atari | [Википедия](<https://ru.wikipedia.org/wiki/Pong_(игра)>) |
| Crash Team Racing на PlayStation | [Википедия](<https://ru.wikipedia.org/wiki/Crash_Team_Racing>) |
| Lemmings на Amiga 500 | [Википедия](<https://ru.wikipedia.org/wiki/Lemmings>) |
| Donkey Kong на автомате Nintendo | [Википедия](<https://ru.wikipedia.org/wiki/Donkey_Kong>) |
| Super Mario Bros. на NES | [Википедия](<https://ru.wikipedia.org/wiki/Super_Mario_Bros.>) |
| Manic Miner на ZX Spectrum | [Википедия (англ.)](https://en.wikipedia.org/wiki/Manic_Miner) |

</details>

## Скриншоты

![Каталог игр с поиском и фильтрами](docs/catalog.png)

![Окно бронирования сеанса](docs/booking.png)
