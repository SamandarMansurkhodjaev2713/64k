/** Words that appear only while something happens, so they live in the script. */
const en = {
  free: 'empty land',
  names: { 10: 'line break', 32: 'space' } as Record<number, string>,
  close: 'Close',
  prev: 'Previous byte',
  next: 'Next byte',
  source: 'Source of this page. Arrow keys walk from byte to byte.',
  b: ' B',
  units: ['MB', 'GB', 'TB'],
  how: 'Drag the city or use the arrow keys. Wheel or pinch to zoom. Press a house.',
  badName: 'Write your name here. One letter is enough.',
  badRepo: 'Write it as owner/name, for example you/your-site.',
  badRegion: 'Pick at least one region.',
  badByte: 'Write a number up to 65535 or an address such as 0x3A2F.',
  built: (n: number, at: string) =>
    `House built: ${n} byte${n > 1 ? 's' : ''} at ${at}. The usual page is 37 such cities.`,
  steps: ['Cloning', 'Building', 'Weighing index.html: 38,204\u00a0B', 'Copied to'],
  over: 'Weighing index.html: 65,537\u00a0B. Stopped at 0x10000, one byte over the limit.',
  offline: 'No answer from the repository. Try again.',
  busy: 'Deploying',
  again: 'Once more',
  done: 'Deployed. In the real thing its address would be here.',
};
type Live = typeof en;
const ru: Live = {
  free: 'пустая земля',
  names: { 10: 'перевод строки', 32: 'пробел' },
  close: 'Закрыть',
  prev: 'Предыдущий байт',
  next: 'Следующий байт',
  source: 'Исходник страницы. Стрелки ведут от байта к байту.',
  b: ' Б',
  units: ['МБ', 'ГБ', 'ТБ'],
  how: 'Тяните город или жмите стрелки. Ближе: колесо, два пальца. Нажмите дом.',
  badName: 'Впишите сюда имя. Хватит одной буквы.',
  badRepo: 'Напишите владелец/имя, например you/your-site.',
  badRegion: 'Выберите хотя бы один регион.',
  badByte: 'Напишите число до 65535 или адрес, например 0x3A2F.',
  built: (n, at) =>
    `Дом построен: ${n} байт${/(^|[^1])[234]$/.test(String(n)) ? 'а' : ''}, адрес\u00a0${at}. Обычная страница это 37\u00a0таких городов.`,
  steps: ['Клонируем', 'Собираем', 'Взвешиваем index.html: 38\u00a0204\u00a0Б', 'Скопировано:'],
  over: 'Взвешиваем index.html: 65\u00a0537\u00a0Б. Стоп на 0x10000, один байт лишний.',
  offline: 'Репозиторий не ответил. Попробуйте ещё раз.',
  busy: 'Деплоим',
  again: 'Ещё раз',
  done: 'Готово. В настоящем сервисе здесь был бы адрес сайта.',
};
export const live = { en, ru };
export type Lang = keyof typeof live;
