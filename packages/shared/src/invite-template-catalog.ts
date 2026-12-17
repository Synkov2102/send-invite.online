/**
 * Каталог шаблонов — единая точка регистрации.
 *
 * Чтобы добавить шаблон на существующем движке:
 * 1. Добавьте объект в `inviteTemplateCatalog` ниже.
 * 2. Укажите `kind` и `editorReady: true`.
 * 3. Положите скриншот в frontend/public/images/templates/ и mobile-версию `*-mobile.webp`
 *    (можно собрать: `node frontend/scripts/capture-template-screenshots.mjs` при запущенном frontend).
 *
 * Чтобы добавить новый движок рендера:
 * 1. Создайте папку frontend/src/invitation-templates/<kind>/.
 * 2. Добавьте kind в TemplateKind и loader в invitation-templates/registry.ts.
 */
import type { InviteState } from "./invite-state";
import type { CoverType, InviteTemplate } from "./schemas/invite-template.schema";

export type { CoverType, InviteTemplate };
export { isInviteTemplate } from "./schemas/invite-template.schema";

export type TemplateKind =
  | "terra"
  | "ribbon"
  | "sol"
  | "heirloom"
  | "glass"
  | "nineties"
  | "lace"
  | "alpine"
  | "aqua"
  | "chapter"
  | "chrome"
  | "clarity"
  | "cinema"
  | "crimson"
  | "editorial"
  | "electric"
  | "manor"
  | "memoir"
  | "minimal"
  | "petal"
  | "scribble"
  | "silk"
  | "skazka"
  | "thread"
  | "voyage"
  | "velvet"
  | "villa";

export type InviteTemplateDefinition = InviteTemplate & {
  /** Какой React-движок рисует шаблон. */
  kind: TemplateKind;
  /** Показывать в каталоге и открывать в редакторе. */
  editorReady: boolean;
  /** Демо-тексты при первом открытии в редакторе (необязательно). */
  editorPreset?: Partial<InviteState>;
};

const aquaEditorPreset: Partial<InviteState> = {
  bride: "Марина",
  groom: "Артём",
  city: "Сочи",
  venue: "Прибрежная вилла",
  address: "Набережная, 1",
  lead:
    "Под шум волн и тёплый закат мы приглашаем вас разделить с нами самый счастливый день. Будет море, музыка и бесконечная любовь.",
  dressCodeColors: ["#eafcff", "#7fd0d6", "#159aa6", "#0b3a44", "#e7d3a8"],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+lagoon-guests",
  groupChatText:
    "Общий чат гостей у воды: координация трансфера, новости дня и тёплые фото с праздника.",
  showAdditionalInfo: true,
  additionalInfo:
    "До площадки удобнее добираться такси или шаттлом от отеля. Парковка у виллы ограничена — лучше без машины. Если остаётесь на ночь, напишите нам заранее.",
  paletteId: "aqua",
};

const silkEditorPreset: Partial<InviteState> = {
  bride: "Анна",
  groom: "Максим",
  date: "2026-05-05",
  time: "15:00",
  city: "Москва",
  venue: "Golden Hall",
  address: "ул. 1 Мая, 118",
  lead:
    "Один день в этом году будет для нас особенным, и мы хотим провести его в кругу близких и друзей. С большим удовольствием приглашаем вас на знаменательный праздник - нашу свадьбу.",
  dressCode:
    "Нам будет особенно приятно видеть вас в нарядах цветовой гаммы нашей свадьбы.",
  dressCodeColors: ["#b9a78f", "#a9aaa5", "#f4f0e5", "#e7dccd"],
  schedule: [
    { time: "15:00", title: "Регистрация", description: "Торжественная церемония" },
    { time: "16:00", title: "Фуршет", description: "Легкое общение и поздравления" },
    { time: "16:30", title: "Банкет", description: "Праздничный ужин" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+silk-guests",
  groupChatText:
    "Общий чат гостей: детали дня, размещение и тёплые новости перед торжеством.",
  showAdditionalInfo: true,
  additionalInfo:
    "Просим подтвердить присутствие заранее. Если планируете остаться в городе на ночь — напишите нам, подскажем отели рядом с площадкой.",
  rsvpText: "Ваши ответы очень помогут нам при организации свадьбы.",
  rsvpDate: "2026-04-20",
  paletteId: "silk",
};

const clarityEditorPreset: Partial<InviteState> = {
  bride: "Маша",
  groom: "Саша",
  date: "2026-06-26",
  time: "15:00",
  city: "Москва",
  venue: "Svoy Hamovniki",
  address: "ул. Льва Толстого, 23",
  lead:
    "Это всё потому, что два человека влюбились. С радостью приглашаем вас разделить с нами самый трогательный и важный момент нашей жизни.",
  dressCode:
    "Мы очень трепетно готовим наше торжество и будем благодарны, если вы поддержите его цветовую гамму и стилистику в своих образах.",
  dressCodeColors: ["#d9dfeb", "#f4f1e5", "#817017", "#49413f"],
  schedule: [
    { time: "15:00", title: "Сбор гостей", description: "Общение с гостями и праздничный фуршет" },
    { time: "15:30", title: "Церемония", description: "Пожалуйста, не стесняйтесь проявлять ваши искренние эмоции" },
    { time: "16:30", title: "Банкет", description: "Время танцев, веселья, ваших поздравлений и вкусной еды" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+clarity-guests",
  groupChatText:
    "В чате — тайминг дня, логистика и короткие обновления. Пишите сюда, если появятся вопросы до свадьбы.",
  showAdditionalInfo: true,
  additionalInfo:
    "Парковка во дворе комплекса. Если остаётесь в городе на ночь — напишите нам, подскажем отели в пешей доступности.",
  rsvpText:
    "Пожалуйста, подтвердите ваше присутствие. Ответы помогут нам внимательно подготовить этот день.",
  rsvpDate: "2026-06-01",
  paletteId: "clarity",
};

const minimalEditorPreset: Partial<InviteState> = {
  bride: "Анна",
  groom: "Михаил",
  date: "2026-08-22",
  time: "16:00",
  city: "Москва",
  venue: "Усадьба Муравьёвых-Апостолов",
  address: "Старая Басманная ул., 23/9с1",
  lead:
    "Совсем скоро наступит день, который мы хотим разделить с самыми близкими. Будем счастливы видеть вас рядом и вместе прожить эту красивую историю.",
  dressCode:
    "Для нас главное — ваше присутствие. Будем рады, если в образах появятся спокойные природные и молочные оттенки.",
  dressCodeColors: ["#f4efe6", "#d7c7b2", "#9d8270", "#6f7667", "#3f453e"],
  schedule: [
    { time: "15:30", title: "Сбор гостей", description: "Приветственный бокал и первые встречи" },
    { time: "16:00", title: "Церемония", description: "Самый важный момент этого дня" },
    { time: "17:00", title: "Ужин", description: "Тёплый вечер, музыка и танцы" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+minimal-guests",
  groupChatText:
    "В общем чате — мягкие напоминания о дне, логистика и ответы на вопросы без спешки.",
  showAdditionalInfo: true,
  additionalInfo:
    "Если планируете остаться в городе на ночь, напишите нам — подскажем спокойные отели рядом с усадьбой. Парковка во дворе ограничена.",
  rsvpDate: "2026-07-22",
  paletteId: "porcelain",
};

const electricEditorPreset: Partial<InviteState> = {
  bride: "Лера",
  groom: "Макс",
  date: "2027-07-17",
  time: "16:00",
  city: "Москва",
  venue: "LOFT HALL",
  address: "ул. Ленинская Слобода, 26",
  lead:
    "Мы решили устроить день, в котором будет много цвета, громкой музыки, объятий и любимых людей. Будем счастливы разделить его с вами.",
  dressCode:
    "Поддержите настроение праздника яркой деталью или соберите образ в цветах нашей палитры.",
  dressCodeColors: ["#fff600", "#5824ff", "#ff5c35", "#111111", "#fffaf0"],
  schedule: [
    { time: "15:30", title: "Встречаемся", description: "Приветственный бар и первые фотографии" },
    { time: "16:00", title: "Церемония", description: "Самая важная часть нашего дня" },
    { time: "17:00", title: "Ужин", description: "Тосты, разговоры и праздничный стол" },
    { time: "20:00", title: "Танцы", description: "Музыка громче, каблуки — в сторону" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+electric-guests",
  groupChatText:
    "Чат гостей: тайминг, плейлист и срочные апдейты. Пишите туда — ответим быстро.",
  showAdditionalInfo: true,
  additionalInfo:
    "Парковка у лофта платная. Если остаётесь в городе — напишите, кинем пару отелей рядом.",
  rsvpDate: "2027-06-17",
  paletteId: "electric-lemon",
};

const editorialEditorPreset: Partial<InviteState> = {
  bride: "Елизавета",
  groom: "Максим",
  date: "2027-04-10",
  time: "16:00",
  city: "Санкт-Петербург",
  venue: "Галерея на Неве",
  address: "Английская наб., 28",
  lead: "С любовью и радостью приглашаем вас разделить с нами этот особенный день. Будем счастливы видеть рядом самых близких.",
  dressCode:
    "Будем благодарны, если в своих образах вы поддержите спокойную гамму нашего праздника.",
  dressCodeColors: ["#ded0cb", "#48647c", "#0d0b0d"],
  schedule: [
    { time: "16:00", title: "Сбор гостей", description: "Приветственный бокал и первые встречи" },
    { time: "16:30", title: "Церемония", description: "Самый важный момент этого дня" },
    { time: "17:30", title: "Ужин", description: "Поздравления, музыка и разговоры" },
    { time: "20:00", title: "Фотосессия", description: "Поймаем мягкий вечерний свет" },
    { time: "21:00", title: "Финал", description: "Торт, танцы и объятия" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+editorial-guests",
  groupChatText:
    "В общем чате гостей будут новости дня, детали трансфера и фотографии после праздника.",
  showAdditionalInfo: true,
  additionalInfo:
    "После свадьбы мы отправимся в путешествие. Если вы захотите сделать подарок, будем рады вкладу в наши будущие впечатления вместо цветов.",
  rsvpText:
    "Пожалуйста, подтвердите присутствие. Ваши ответы помогут нам внимательно подготовить этот день.",
  rsvpDate: "2027-03-15",
  paletteId: "ivory-noir",
};

const crimsonEditorPreset: Partial<InviteState> = {
  bride: "Надя",
  groom: "Дима",
  date: "2027-07-17",
  time: "15:00",
  city: "Санкт-Петербург",
  venue: "Бутик-отель «Вилла Анна»",
  address: "Курортный проспект, 72/7",
  mapUrl:
    "https://yandex.ru/maps/?text=%D0%92%D0%B8%D0%BB%D0%BB%D0%B0%20%D0%90%D0%BD%D0%BD%D0%B0%20%D0%A1%D0%B0%D0%BD%D0%BA%D1%82-%D0%9F%D0%B5%D1%82%D0%B5%D1%80%D0%B1%D1%83%D1%80%D0%B3",
  lead: "Мы давно ждали момента, когда сможем разделить с вами самый важный и счастливый день в нашей жизни. Совсем скоро состоится наша свадьба — будем рады видеть вас рядом.",
  dressCode:
    "Вы будете прекрасны в любых нарядах. Если захочется поддержать настроение дня, выбирайте бордовый, молочный, графитовый и чёрный.",
  dressCodeColors: ["#fffdf9", "#d8c7c5", "#9a3e53", "#6c1c22", "#161313"],
  schedule: [
    {
      time: "14:30",
      title: "Сбор гостей",
      description: "Игристое, объятия и первые фотографии",
    },
    {
      time: "15:00",
      title: "Свадебная церемония",
      description: "Самый важный момент нашей истории",
    },
    {
      time: "16:00",
      title: "Ужин",
      description: "Тёплые слова, музыка и праздничный стол",
    },
    {
      time: "20:00",
      title: "Танцы",
      description: "Оставляем формальности и празднуем",
    },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+crimson-guests",
  groupChatText:
    "В чате гостей поделимся новостями дня, деталями трансфера и фотографиями после праздника.",
  showAdditionalInfo: true,
  additionalInfo:
    "Будем благодарны, если вместо цветов вы выберете бутылку любимого напитка или открытку с пожеланием. Главный подарок для нас — ваше присутствие.",
  rsvpText:
    "Пожалуйста, подтвердите присутствие. Ваш ответ поможет нам сохранить для вас место за общим столом.",
  rsvpDate: "2027-06-17",
  paletteId: "crimson-paper",
};

const velvetEditorPreset: Partial<InviteState> = {
  bride: "Наталья",
  groom: "Олег",
  date: "2027-07-11",
  time: "16:00",
  city: "Москва",
  venue: "Особняк Леман",
  address: "Гранатный пер., 7",
  mapUrl: "https://yandex.ru/maps/?text=%D0%9E%D1%81%D0%BE%D0%B1%D0%BD%D1%8F%D0%BA%20%D0%9B%D0%B5%D0%BC%D0%B0%D0%BD%20%D0%9C%D0%BE%D1%81%D0%BA%D0%B2%D0%B0",
  lead: "Мы женимся и мечтаем разделить этот день с вами. Будем счастливы видеть рядом самых родных и близких — тех, с кем хочется смеяться, обниматься и хранить этот вечер в памяти.",
  dressCode: "Нам будет приятно, если ваши образы поддержат палитру вечера: глубокий винный, молочный, пудровый, графитовый и чёрный.",
  dressCodeColors: ["#f4e5d8", "#d5bca8", "#b56a70", "#650817", "#211719"],
  schedule: [
    { time: "15:30", title: "Сбор гостей", description: "Игристое, объятия и первые фотографии" },
    { time: "16:00", title: "Церемония", description: "Главные слова этого дня" },
    { time: "17:00", title: "Праздничный ужин", description: "Тёплые тосты и любимая музыка" },
    { time: "20:00", title: "Танцы", description: "Оставляем формальности и празднуем" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+velvet-guests",
  groupChatText: "В чате гостей появятся новости дня, детали маршрута и фотографии после праздника.",
  showAdditionalInfo: true,
  additionalInfo: "Главное для нас — ваше присутствие. Если захочется подарить цветы, замените их бутылкой любимого вина или открыткой с пожеланием.",
  rsvpText: "Пожалуйста, подтвердите присутствие — ваш ответ поможет нам сохранить для вас место за общим столом.",
  rsvpDate: "2027-06-11",
  paletteId: "crimson-rosewood",
};

const threadEditorPreset: Partial<InviteState> = {
  bride: "Ирина",
  groom: "Михаил",
  date: "2027-06-18",
  time: "12:00",
  city: "Москва",
  venue: "Ресторан Royal",
  address: "ул. Октябрьская, 18",
  mapUrl: "https://yandex.ru/maps/?text=%D0%A0%D0%B5%D1%81%D1%82%D0%BE%D1%80%D0%B0%D0%BD%20Royal%20%D0%9C%D0%BE%D1%81%D0%BA%D0%B2%D0%B0",
  lead: "Приглашаем вас разделить с нами радостный день, в который мы станем семьёй!",
  dressCode: "Мы очень долго готовились к свадьбе и будем рады, если вы поддержите наше цветовое решение в своих образах.",
  dressCodeColors: ["#8a1117", "#e2b08f", "#6f8a2f", "#666666"],
  schedule: [
    { time: "12:00", title: "Сбор гостей", description: "Время пролетит незаметно за играми и общением с другими гостями" },
    { time: "14:00", title: "Церемония", description: "Будет много танцев, веселья, поздравлений и, конечно, любви" },
    { time: "18:00", title: "Праздничный ужин", description: "Тёплые тосты, живая музыка и любимые блюда" },
    { time: "21:00", title: "Окончание", description: "Вы станете свидетелями создания новой семьи — нашей семьи" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+thread-guests",
  groupChatText: "В чате гостей появятся новости дня, детали маршрута и фотографии после праздника.",
  showAdditionalInfo: true,
  additionalInfo: "Главное для нас — ваше присутствие. Если захочется сделать подарок, мы будем рады конверту на мечту о путешествии.",
  rsvpText: "Подтвердите, пожалуйста, своё участие в торжестве.",
  rsvpDate: "2027-05-18",
  paletteId: "thread-garnet",
};

const heirloomEditorPreset: Partial<InviteState> = {
  bride: "Валерия",
  groom: "Георгий",
  date: "2027-09-18",
  time: "16:00",
  city: "Московская область",
  venue: "Усадьба Середниково",
  address: "деревня Лигачёво, 1",
  mapUrl: "https://yandex.ru/maps/?text=%D0%A3%D1%81%D0%B0%D0%B4%D1%8C%D0%B1%D0%B0%20%D0%A1%D0%B5%D1%80%D0%B5%D0%B4%D0%BD%D0%B8%D0%BA%D0%BE%D0%B2%D0%BE",
  lead: "Приглашаем вас разделить с нами самый важный день — день, с которого начнётся история нашей семьи.",
  dressCode: "Будем признательны, если вы поддержите настроение вечера и выберете наряд в этих оттенках.",
  dressCodeColors: ["#f3ebde", "#cdbba3", "#a39a8d", "#7c8069", "#4d4036"],
  schedule: [
    { time: "16:00", title: "Сбор гостей", description: "Игристое, лёгкие закуски и прогулка по парку" },
    { time: "17:00", title: "Церемония", description: "Скажем друг другу «да» в парадном зале" },
    { time: "18:00", title: "Ужин при свечах", description: "Тосты, живая музыка и семейные истории" },
    { time: "22:00", title: "Торт и салют", description: "Последний танец под огнями" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+heirloom-guests",
  groupChatText: "В чате гостей — маршрут, новости дня и фотографии после праздника.",
  showAdditionalInfo: true,
  additionalInfo: "Вместо букета подарите нам бутылку любимого вина — откроем её вместе на первую годовщину.",
  rsvpText: "Подтвердите, пожалуйста, своё присутствие.",
  rsvpDate: "2027-08-18",
  paletteId: "heirloom-linen",
};

const ninetiesEditorPreset: Partial<InviteState> = {
  bride: "Наташа",
  groom: "Серёжа",
  date: "2027-08-21",
  time: "15:00",
  city: "Москва",
  venue: "Ресторан «Огонёк»",
  address: "Мичуринский проспект, 12",
  mapUrl:
    "https://yandex.ru/maps/?text=%D0%9C%D0%BE%D1%81%D0%BA%D0%B2%D0%B0%2C%20%D0%9C%D0%B8%D1%87%D1%83%D1%80%D0%B8%D0%BD%D1%81%D0%BA%D0%B8%D0%B9%20%D0%BF%D1%80%D0%BE%D1%81%D0%BF%D0%B5%D0%BA%D1%82%2C%2012",
  lead: "Перематываем плёнку в девяностые: ковёр на стене, кассеты, медляк под зеркальным шаром. Приходите разделить с нами день, когда мы станем семьёй.",
  dressCode:
    "Достаньте из шкафа самое яркое: малиновый пиджак, джинсовка, лосины и начёс приветствуются.",
  dressCodeColors: ["#8e1f2b", "#1f3f8a", "#147a74", "#e0a526", "#2b2523"],
  schedule: [
    {
      time: "15:00",
      title: "Сбор гостей",
      description: "Лимонад «Буратино», бутерброды со шпротами и фото на фоне ковра",
    },
    {
      time: "16:00",
      title: "Регистрация",
      description: "Скажем друг другу «да» под марш Мендельсона",
    },
    { time: "17:00", title: "Банкет", description: "Оливье, тосты и конкурсы от тамады" },
    { time: "20:00", title: "Дискотека", description: "Хиты девяностых, медляк и танцы до утра" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+nineties-guests",
  groupChatText: "В чате гостей — плейлист вечера, маршрут и фотографии после праздника.",
  showAdditionalInfo: true,
  additionalInfo:
    "Цветы дарить не нужно — лучше принесите свою любимую кассету или фото из девяностых для нашего семейного альбома.",
  rsvpText:
    "Подтвердите, пожалуйста, своё присутствие — как в старые добрые, только без звонка на домашний.",
  rsvpDate: "2027-07-21",
  paletteId: "nineties-ruby",
};

const chromeEditorPreset: Partial<InviteState> = {
  bride: "Алина",
  groom: "Роман",
  date: "2026-08-09",
  time: "15:30",
  city: "Москва",
  venue: "Loft Hall Small",
  address: "ул. Ленинская Слобода, 26",
  mapUrl: "https://yandex.ru/maps/?text=Loft%20Hall%20Small%20Москва",
  lead: "Есть встречи, после которых всё становится иначе. Мы нашли друг друга и хотим, чтобы начало нашей новой главы случилось рядом с вами.",
  dressCode:
    "Поддержите атмосферу вечера образами в глубоких природных оттенках, графите, молочном и холодном серебре.",
  dressCodeColors: ["#f0eee7", "#c7d0ce", "#1d211f", "#334336", "#747d61"],
  schedule: [
    { time: "15:30", title: "Сбор гостей", description: "Игристое и первые встречи" },
    { time: "16:30", title: "Церемония", description: "Главный момент нашей истории" },
    { time: "17:30", title: "Ужин", description: "Тосты, музыка и разговоры" },
    { time: "23:30", title: "Финал", description: "Последний танец вечера" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+chrome-guests",
  groupChatText:
    "В свадебном чате появятся новости дня, детали трансфера и фотографии после праздника.",
  showAdditionalInfo: true,
  additionalInfo:
    "Формат вечера — фуршет и открытый микрофон. Вместо цветов будем рады помощи фонду защиты животных. Пожалуйста, оставьте детей в надёжных руках на этот вечер.",
  rsvpText: "Подтвердите присутствие, чтобы мы сохранили для вас место за общим столом.",
  rsvpDate: "2026-07-20",
  paletteId: "chrome-forest",
};

const chapterEditorPreset: Partial<InviteState> = {
  bride: "Настя",
  groom: "Андрей",
  date: "2026-05-23",
  time: "15:00",
  city: "Липецкая область, с. Ленино",
  venue: "Romanovo Hotel",
  address: "ул. Боярская, д. 1",
  lead: "Мы счастливы пригласить вас на семейное торжество — день нашей свадьбы. Будет тёплый вечер, живая музыка и самые близкие рядом.",
  dressCode:
    "Будем рады, если ваши образы поддержат тёплую гамму праздника: терракота, песок и молочный.",
  dressCodeColors: ["#f4ece0", "#dcc7a8", "#b8503a", "#7c4230", "#2f2721"],
  schedule: [
    { time: "15:00", title: "Сбор гостей", description: "Приветственный бокал и первые встречи" },
    { time: "16:00", title: "Церемония", description: "Самый важный момент нашего дня" },
    { time: "17:00", title: "Ужин", description: "Поздравления, музыка и разговоры" },
    { time: "21:00", title: "Танцы", description: "Оставляем формальности и празднуем" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+chapter-guests",
  groupChatText:
    "В общем чате гостей — тайминг дня, детали трансфера и фотографии после праздника.",
  showAdditionalInfo: true,
  additionalInfo:
    "Торжество проходит на территории отеля, часть программы — на улице. Позаботьтесь об удобной обуви и тёплой накидке на вечер.",
  rsvpText:
    "Пожалуйста, подтвердите присутствие. Ваш ответ поможет нам сохранить для вас место за общим столом.",
  rsvpDate: "2026-04-23",
  paletteId: "chapter-cocoa",
};

const memoirEditorPreset: Partial<InviteState> = {
  bride: "Тая",
  groom: "Миша",
  date: "2027-07-23",
  time: "13:00",
  city: "Москва",
  venue: "Дом культуры «Рассвет»",
  address: "Столярный пер., 3, корп. 15",
  mapUrl:
    "https://yandex.ru/maps/?text=%D0%94%D0%9A%20%D0%A0%D0%B0%D1%81%D1%81%D0%B2%D0%B5%D1%82%20%D0%9C%D0%BE%D1%81%D0%BA%D0%B2%D0%B0",
  lead: "Мы выросли, нашли друг друга и теперь начинаем новую главу. Приглашаем вас разделить с нами день, который навсегда останется в семейном фотоальбоме.",
  dressCode:
    "Выбирайте элегантные образы в глубоких синих, молочных, графитовых и приглушённых природных оттенках.",
  dressCodeColors: ["#202057", "#596377", "#e5ddca", "#f7f4ed", "#17171c"],
  schedule: [
    { time: "13:00", title: "Сбор гостей", description: "Игристое, объятия и первые кадры" },
    { time: "14:00", title: "Церемония", description: "Главный момент нашей истории" },
    { time: "15:00", title: "Праздничный ужин", description: "Тёплые слова и любимые люди рядом" },
    { time: "18:00", title: "Танцы", description: "Музыка громче, формальности — в сторону" },
    { time: "22:30", title: "Финальный кадр", description: "Обнимаемся до следующей встречи" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+memoir-guests",
  groupChatText: "В общем чате будут тайминг дня, детали дороги и фотографии после праздника.",
  showAdditionalInfo: true,
  additionalInfo:
    "Будем рады вкладу в наше свадебное путешествие вместо цветов. И пожалуйста, захватите плёночную камеру, если она у вас есть.",
  rsvpText:
    "Пожалуйста, подтвердите присутствие. Ваш ответ поможет нам сохранить для вас место за общим столом.",
  rsvpDate: "2027-06-23",
  paletteId: "memoir-indigo",
};

const scribbleEditorPreset: Partial<InviteState> = {
  bride: "Катя",
  groom: "Вова",
  date: "2027-07-19",
  time: "15:30",
  city: "Тула",
  venue: "Усадьба «Двор Смайл»",
  address: "Сиреневая аллея, 7",
  lead: "Да-да, это мы! Время пронеслось незаметно, и у этих взрослых мальчика и девочки скоро свадьба. Будем счастливы разделить этот день с вами.",
  dressCode:
    "Поддержите настроение нашей свадьбы: выбирайте молочные, винные, графитовые и пудровые оттенки.",
  dressCodeColors: ["#f6efe3", "#8f001b", "#c9a2a7", "#3a3032", "#d8c6b3"],
  schedule: [
    {
      time: "15:30",
      title: "Сбор гостей",
      description: "Обнимаемся и знакомимся за бокалом игристого",
    },
    { time: "16:00", title: "Церемония", description: "Немного посмеёмся и немного поплачем" },
    { time: "17:00", title: "Праздничный ужин", description: "Тёплые слова, вкусная еда и танцы" },
    {
      time: "23:00",
      title: "Финал вечера",
      description: "Загадываем желание и сохраняем этот день в памяти",
    },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+scribble-guests",
  groupChatText: "В чате гостей будут новости, детали трансфера и фотографии после праздника.",
  showAdditionalInfo: true,
  additionalInfo: "Церемония пройдёт на улице. Захватите удобную обувь и лёгкую накидку на вечер.",
  rsvpText:
    "Пожалуйста, подтвердите присутствие — так мы сможем всё подготовить и никого не потерять.",
  rsvpDate: "2027-06-19",
  paletteId: "crimson-paper",
};

const manorEditorPreset: Partial<InviteState> = {
  bride: "Ева",
  groom: "Даниил",
  date: "2026-08-26",
  time: "14:00",
  city: "Санкт-Петербург",
  venue: "Особняк Кушелева-Безбородко",
  address: "Свердловская наб., 40",
  mapUrl:
    "https://yandex.ru/maps/?text=%D0%9E%D1%81%D0%BE%D0%B1%D0%BD%D1%8F%D0%BA%20%D0%9A%D1%83%D1%88%D0%B5%D0%BB%D0%B5%D0%B2%D0%B0-%D0%91%D0%B5%D0%B7%D0%BE%D1%80%D0%BE%D0%B4%D0%BA%D0%BE",
  lead: "Мы рады сообщить, что назначили дату. Приглашаем вас разделить с нами день, когда наша история получит своё продолжение — в кругу тех, кто дорог нам больше всего.",
  dressCode:
    "Тема нашей свадьбы — old money: сдержанные силуэты, благородные ткани и спокойные оттенки. Белый цвет мы оставляем невесте — спасибо за понимание.",
  dressCodeColors: ["#e6dbd0", "#c9a89c", "#8a6a58", "#4a3d28"],
  schedule: [
    { time: "14:00", title: "Церемония", description: "Сбор гостей за 30 минут до начала" },
    { time: "16:00", title: "Фотосессия", description: "Общий кадр и портреты с гостями" },
    { time: "18:00", title: "Коктейль", description: "Игристое, канапе и живая музыка" },
    { time: "20:00", title: "Ужин", description: "Тёплые слова, тосты и танцы до ночи" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+manor-guests",
  groupChatText:
    "Закрытый чат для гостей: маршрут до особняка, где оставить машину и ответы на всё, что возникнет по дороге.",
  showAdditionalInfo: true,
  additionalInfo:
    "Часть церемонии пройдёт во внутреннем дворе — возьмите лёгкую накидку на вечер. Парковка у особняка ограничена, удобнее приехать такси. Если остаётесь в городе на ночь, напишите нам — подскажем отели рядом.",
  rsvpText:
    "Гостей мы рассадим за одним длинным столом, поэтому нам важно знать заранее, кого ждать. Несколько вопросов — и мы всё подготовим.",
  rsvpQuestions: [
    {
      title: "Ждать ли вас в особняке?",
      type: "single",
      options: ["Буду", "Будем вдвоём", "К сожалению, не смогу"],
    },
    {
      title: "Что подать вам за ужином?",
      type: "single",
      options: ["Мясо", "Рыбу", "Вегетарианское меню"],
    },
    {
      title: "Что налить для тоста?",
      type: "multiple",
      options: ["Шампанское", "Красное вино", "Белое вино", "Без алкоголя"],
    },
  ],
  rsvpDate: "2026-07-26",
  paletteId: "manor-ivory",
};

const alpineEditorPreset: Partial<InviteState> = {
  showGroupChat: true,
  groupChatUrl: "https://t.me/+invite-guests",
  groupChatText:
    "Присоединяйтесь к общему чату гостей — там будут новости, координация и ответы на вопросы.",
  showAdditionalInfo: true,
  additionalInfo:
    "Если планируете остаться на ночь, напишите нам заранее — подскажем варианты проживания рядом с площадкой. Парковка бесплатная.",
};

const skazkaEditorPreset: Partial<InviteState> = {
  bride: "Марья",
  groom: "Иван",
  date: "2026-08-16",
  time: "14:00",
  city: "Кострома",
  venue: "Терем «Берендеевка»",
  address: "Волжская наб., 8",
  mapUrl:
    "https://yandex.ru/maps/?text=%D0%A2%D0%B5%D1%80%D0%B5%D0%BC%20%D0%91%D0%B5%D1%80%D0%B5%D0%BD%D0%B4%D0%B5%D0%B5%D0%B2%D0%BA%D0%B0",
  lead: "Жили-были, встретились да сердцем прикипели. Долго ли, коротко ли — а решили сыграть свадьбу честную, весёлую, на радость родне да друзьям. Ждём вас в этот день — без вас праздник не праздник.",
  dressCode:
    "Наряжайтесь нарядно, да с душой: подойдут платья, костюмы или рубаха-косоворотка — главное, чтобы вы сияли и улыбались.",
  dressCodeColors: ["#7d1a26", "#b3273a", "#e8b7bd", "#f6ead8", "#3a231a"],
  schedule: [
    { time: "14:00", title: "Сбор гостей", description: "Встречаем хлебом-солью у ворот терема" },
    { time: "14:30", title: "Церемония", description: "Самый заветный момент дня" },
    { time: "16:00", title: "Пир на весь мир", description: "Застолье, тосты да задушевные песни" },
    { time: "19:00", title: "Гуляния", description: "Хороводы, пляски и веселье до звёзд" },
  ],
  showGroupChat: true,
  groupChatUrl: "https://t.me/+skazka-guests",
  groupChatText:
    "Завели чат для гостей — там дорога до терема, программа праздника и фото да видео на память.",
  showAdditionalInfo: true,
  additionalInfo:
    "Гуляем всей семьёй — будут и малые дети, и почтенные гости. От всей души просим воздержаться от криков «горько» после полуночи, чтобы не будить малышню.",
  rsvpText:
    "Чтобы всё удалось на славу, отзовитесь да подтвердите, ждать ли вас. Ответьте на несколько вопросов ниже.",
  rsvpQuestions: [
    {
      title: "Пожалуете ли на праздник?",
      type: "single",
      options: ["Буду", "Будем вдвоём", "Не смогу, увы"],
    },
    {
      title: "Понадобится ли вам транспорт до терема?",
      type: "single",
      options: ["Да, буду рад(а)", "Нет, доберусь сам(а)"],
    },
    {
      title: "Что налить для тоста?",
      type: "multiple",
      options: ["Шампанское", "Наливочка", "Квас да морс", "Без алкоголя"],
    },
  ],
  rsvpDate: "2026-07-16",
  paletteId: "skazka-hohloma",
};

export const inviteTemplateCatalog: InviteTemplateDefinition[] = [
  {
    id: "alpine-rings",
    name: "Кольца",
    description: "Обложка с 3D-кольцами и спокойной горной палитрой.",
    coverType: "rings",
    kind: "alpine",
    editorReady: true,
    editorPreset: alpineEditorPreset,
    defaultPaletteId: "alpine",
    recommendedPaletteIds: [
      "alpine",
      "pine",
      "granite",
      "frost",
      "dawn",
      "pearl",
      "alpine-twilight",
      "alpine-lilac",
      "alpine-berry",
      "alpine-terracotta",
    ],
    tags: ["3D", "минимализм"],
    screenshot: "/images/templates/alpine-rings-mobile.webp?v=20260830-1",
    preview: {
      background: "#dfe8e7",
      surface: "#f7fbf8",
      ink: "#26383a",
      accent: "#46767a",
    },
  },
  {
    id: "lagoon-wave",
    name: "Лагуна",
    description: "Живой водный фон, матовые стеклянные секции и морская палитра.",
    coverType: "wave",
    kind: "aqua",
    editorReady: true,
    editorPreset: aquaEditorPreset,
    defaultPaletteId: "aqua",
    recommendedPaletteIds: [
      "aqua",
      "deep-ocean",
      "aquamarine",
      "glacier",
      "sea-mist",
      "mint-shore",
      "fjord",
    ],
    tags: ["анимация", "вода"],
    screenshot: "/images/templates/lagoon-wave-mobile.webp?v=20260830-1",
    preview: {
      background: "#0e3a44",
      surface: "#eafaf9",
      ink: "#0b2a33",
      accent: "#16a3ad",
    },
  },
  {
    id: "silk-monogram",
    name: "Шёлк",
    description: "Классическое приглашение с шелковым фоном, черно-белыми фото и монограммой пары.",
    coverType: "arch",
    kind: "silk",
    editorReady: true,
    editorPreset: silkEditorPreset,
    defaultPaletteId: "silk",
    recommendedPaletteIds: ["silk", "pearl", "graphite", "champagne", "nocturne"],
    tags: ["фото", "классика"],
    screenshot: "/images/templates/silk-monogram-mobile.webp?v=20260830-1",
    preview: {
      background: "#d5c7bd",
      surface: "#fffefd",
      ink: "#171514",
      accent: "#b9a78f",
    },
  },
  {
    id: "clarity-editorial",
    name: "Ясность",
    description:
      "Минималистичное приглашение с журнальной типографикой, крупной фотографией и ясной композицией.",
    coverType: "arch",
    kind: "clarity",
    editorReady: true,
    editorPreset: clarityEditorPreset,
    defaultPaletteId: "clarity",
    recommendedPaletteIds: ["clarity", "graphite", "pearl", "silk", "nocturne"],
    tags: ["фото", "editorial"],
    screenshot: "/images/templates/clarity-editorial-mobile.webp?v=20260830-1",
    preview: {
      background: "#b8b4aa",
      surface: "#f5f3e9",
      ink: "#302f2c",
      accent: "#817017",
    },
  },
  {
    id: "electric-vows",
    name: "Неон",
    description:
      "Яркое плакатное приглашение с контрастной типографикой, цветными полями и дерзкой журнальной сеткой.",
    coverType: "arch",
    kind: "electric",
    editorReady: true,
    editorPreset: electricEditorPreset,
    defaultPaletteId: "electric-lemon",
    recommendedPaletteIds: [
      "electric-lemon",
      "ultraviolet",
      "electric-lime",
      "signal-orange",
      "electric-cobalt",
      "hot-pink",
      "mint-noir",
      "cherry-flash",
      "sky-coral",
      "lavender-pop",
    ],
    tags: ["яркий", "editorial"],
    screenshot: "/images/templates/electric-vows-mobile.webp?v=20260830-1",
    preview: {
      background: "#fff600",
      surface: "#fffaf0",
      ink: "#0a0a0a",
      accent: "#5824ff",
    },
  },
  {
    id: "minimal-paper",
    name: "Бумага",
    description:
      "Фарфорово-синее приглашение с рукописной типографикой, воздушной вёрсткой и авторской line-art иллюстрацией.",
    coverType: "arch",
    kind: "minimal",
    editorReady: true,
    editorPreset: minimalEditorPreset,
    defaultPaletteId: "porcelain",
    recommendedPaletteIds: [
      "porcelain",
      "aqua-splash",
      "paper-herbarium",
      "paper-terracotta",
      "paper-burgundy",
      "paper-lavender",
      "paper-midnight",
      "paper-peach-sage",
      "paper-mocha",
      "paper-mint-bronze",
      "paper-noir-blush",
    ],
    tags: ["минимализм", "бумага"],
    screenshot: "/images/templates/minimal-paper-mobile.webp?v=20260830-1",
    preview: {
      background: "#d9e0e5",
      surface: "#f7f3ea",
      ink: "#26394c",
      accent: "#466f96",
    },
  },
  {
    id: "chrome-affair",
    name: "Хром",
    description:
      "Модное приглашение с тёмным стеклом, молочной бумагой, серебряными бликами и журнальной типографикой.",
    coverType: "arch",
    kind: "chrome",
    editorReady: true,
    editorPreset: chromeEditorPreset,
    defaultPaletteId: "chrome-forest",
    recommendedPaletteIds: [
      "chrome-forest",
      "chrome-graphite",
      "chrome-midnight",
      "chrome-burgundy",
      "chrome-plum",
      "chrome-mocha",
      "chrome-copper",
      "chrome-ice",
      "chrome-champagne",
      "chrome-rose",
    ],
    tags: ["editorial", "хром"],
    screenshot: "/images/templates/chrome-affair-mobile.webp?v=20260830-1",
    preview: {
      background: "#101712",
      surface: "#f3f0e8",
      ink: "#151816",
      accent: "#7b8580",
    },
  },
  {
    id: "editorial-vow",
    name: "Галерея",
    description:
      "Контрастное приглашение с тёплой бумагой, чёрными деталями, крупной антиквой и атмосферной фотосерией.",
    coverType: "arch",
    kind: "editorial",
    editorReady: true,
    editorPreset: editorialEditorPreset,
    defaultPaletteId: "ivory-noir",
    recommendedPaletteIds: [
      "ivory-noir",
      "editorial-oxblood",
      "editorial-midnight",
      "editorial-forest",
      "editorial-terracotta",
      "editorial-plum",
      "editorial-mocha",
      "editorial-dusty-rose",
      "editorial-slate",
      "editorial-sepia",
    ],
    tags: ["фото", "editorial"],
    screenshot: "/images/templates/editorial-vow-mobile.webp?v=20260830-1",
    preview: {
      background: "#09090b",
      surface: "#f6f1e9",
      ink: "#121113",
      accent: "#48647c",
    },
  },
  {
    id: "crimson-letter",
    name: "Бордо",
    description:
      "Бордовое приглашение с чёрно-белой фотосерией, крупной антиквой, журнальной сеткой и выразительными типографическими акцентами.",
    coverType: "arch",
    kind: "crimson",
    editorReady: true,
    editorPreset: crimsonEditorPreset,
    defaultPaletteId: "crimson-paper",
    recommendedPaletteIds: [
      "crimson-paper",
      "aqua-splash",
      "crimson-black-tie",
      "crimson-rosewood",
      "crimson-midnight-ruby",
      "crimson-emerald-gold",
      "crimson-plum-orchid",
      "crimson-terracotta",
      "crimson-mocha-copper",
      "crimson-slate-blue",
      "crimson-champagne-ink",
    ],
    tags: ["фото", "editorial"],
    screenshot: "/images/templates/crimson-letter-mobile.webp?v=20260830-1",
    preview: {
      background: "#6c1c22",
      surface: "#fffdf9",
      ink: "#161313",
      accent: "#b3000b",
    },
  },
  {
    id: "velvet-ticket",
    name: "Бархатный билет",
    description:
      "Бордовое приглашение-билет с конвертом, рваными бумажными кромками, жемчужной нитью и кружевными деталями.",
    coverType: "arch",
    kind: "velvet",
    editorReady: true,
    editorPreset: velvetEditorPreset,
    defaultPaletteId: "crimson-rosewood",
    recommendedPaletteIds: [
      "crimson-rosewood",
      "aqua-splash",
      "crimson-paper",
      "crimson-black-tie",
      "crimson-midnight-ruby",
      "crimson-plum-orchid",
      "crimson-mocha-copper",
      "crimson-champagne-ink",
      "crimson-emerald-gold",
      "crimson-terracotta",
      "crimson-slate-blue",
    ],
    tags: ["винтаж", "коллаж"],
    screenshot: "/images/templates/velvet-ticket-mobile.webp?v=20260830-1",
    preview: {
      background: "#650817",
      surface: "#f4e5d8",
      ink: "#5b1020",
      accent: "#7b0018",
    },
  },
  {
    id: "midnight-memoir",
    name: "Фотоархив",
    description:
      "История от детского снимка до свадьбы: тёплая бумага, глубокий индиго, рукописные акценты и живая чёрно-белая хроника.",
    coverType: "arch",
    kind: "memoir",
    editorReady: true,
    editorPreset: memoirEditorPreset,
    defaultPaletteId: "memoir-indigo",
    recommendedPaletteIds: [
      "memoir-indigo",
      "aqua-splash",
      "paper-midnight",
      "editorial-midnight",
      "ivory-noir",
      "crimson-midnight-ruby",
      "chapter-indigo",
      "chrome-midnight",
      "crimson-black-tie",
      "nocturne",
      "graphite",
    ],
    tags: ["фотоархив", "рукописный"],
    screenshot: "/images/templates/midnight-memoir-mobile.webp?v=20260830-1",
    preview: {
      background: "#171821",
      surface: "#f4f2ec",
      ink: "#18181c",
      accent: "#202057",
    },
  },
  {
    id: "chapter-ticket",
    name: "Глава",
    description:
      "Ретро-билет на тёплой бумаге: крупная узкая типографика, курсивные акценты, терракотовые плашки и вырубка по краям.",
    coverType: "arch",
    kind: "chapter",
    editorReady: true,
    editorPreset: chapterEditorPreset,
    defaultPaletteId: "chapter-cocoa",
    recommendedPaletteIds: [
      "chapter-cocoa",
      "chapter-brick",
      "chapter-espresso",
      "chapter-olive",
      "chapter-sand",
      "chapter-indigo",
      "chapter-plum",
      "chapter-forest",
      "crimson-terracotta",
      "nocturne",
    ],
    tags: ["ретро", "editorial"],
    screenshot: "/images/templates/chapter-ticket-mobile.webp?v=20260830-1",
    preview: {
      background: "#2f2721",
      surface: "#f7f0e2",
      ink: "#241d18",
      accent: "#b8503a",
    },
  },
  {
    id: "handwritten-note",
    name: "От руки",
    description:
      "Тёплая свадебная записка с бордовыми каракулями, живым календарём, полароидами и неровными бумажными акцентами.",
    coverType: "arch",
    kind: "scribble",
    editorReady: true,
    editorPreset: scribbleEditorPreset,
    defaultPaletteId: "crimson-paper",
    recommendedPaletteIds: [
      "crimson-paper",
      "aqua-splash",
      "scribble-cherry",
      "scribble-ink-linen",
      "scribble-pine",
      "scribble-terracotta",
      "scribble-plum",
      "scribble-petrol",
      "scribble-cocoa",
      "scribble-olive",
      "scribble-graphite",
      "scribble-bronze",
    ],
    tags: ["рукописный", "коллаж"],
    screenshot: "/images/templates/handwritten-note-mobile.webp?v=20260830-1",
    preview: {
      background: "#8f001b",
      surface: "#f8f1e7",
      ink: "#2d2627",
      accent: "#8f001b",
    },
  },
  {
    id: "manor-stripe",
    name: "Особняк",
    description:
      "Приглашение в духе old money: полосатый кант, дидон-антиква со свэшами, лента-бант, обратный отсчёт и тёмный разворот с адресами.",
    coverType: "arch",
    kind: "manor",
    editorReady: true,
    editorPreset: manorEditorPreset,
    defaultPaletteId: "manor-ivory",
    recommendedPaletteIds: [
      "manor-ivory",
      "manor-graphite",
      "manor-navy",
      "manor-petrol",
      "manor-emerald",
      "manor-olive",
      "manor-cognac",
      "manor-claret",
      "manor-cocoa",
      "manor-plum",
    ],
    tags: ["old money", "editorial"],
    screenshot: "/images/templates/manor-stripe-mobile.webp?v=20260830-1",
    preview: {
      background: "#271c0c",
      surface: "#f4ede4",
      ink: "#1d160b",
      accent: "#2f2820",
    },
  },
  {
    id: "skazka-lubok",
    name: "Сказ",
    description:
      "Русский народный стиль: хохломская роспись, старинная вязь в заголовках, берёзы и лубочные орнаменты на кремовой бумаге.",
    coverType: "arch",
    kind: "skazka",
    editorReady: true,
    editorPreset: skazkaEditorPreset,
    defaultPaletteId: "skazka-hohloma",
    recommendedPaletteIds: [
      "skazka-hohloma",
      "skazka-malina",
      "skazka-zoloto",
      "skazka-gzhel",
      "skazka-len",
      "skazka-izumrud",
      "skazka-mezen",
      "skazka-severnaya",
      "skazka-zhostovo",
      "skazka-oblepikha",
    ],
    tags: ["народный стиль", "хохлома"],
    screenshot: "/images/templates/skazka-lubok-mobile.webp?v=20260830-1",
    preview: {
      background: "#2a0e12",
      surface: "#f7ebd8",
      ink: "#25140c",
      accent: "#8f1722",
    },
  },
  {
    id: "petal-party",
    name: "Лепестки",
    description:
      "Крупные цветы, рисованные детали и чёрно-белая фотоистория в десяти мягких цветовых сочетаниях.",
    coverType: "arch",
    kind: "petal",
    editorReady: true,
    defaultPaletteId: "petal-cornflower",
    recommendedPaletteIds: [
      "petal-cornflower",
      "aqua-splash",
      "petal-pistachio",
      "petal-lavender",
      "petal-butter",
      "petal-powder",
      "petal-aqua",
      "petal-sand",
      "petal-apricot",
      "petal-mauve",
      "petal-mist",
    ],
    tags: ["яркий", "цветы"],
    screenshot: "/images/templates/petal-party-mobile.webp",
    preview: { background: "#dce5f3", surface: "#faf9f4", ink: "#252c3d", accent: "#9aafda" },
    editorPreset: {
      groom: "Артём",
      bride: "Анна",
      date: "2027-06-15",
      time: "15:00",
      city: "Москва",
      venue: "Загородная усадьба",
      address: "ул. Центральная, 10",
      lead: "С радостью приглашаем вас на нашу свадьбу! Мы будем очень рады видеть всех вас в этот особенный день и разделить с вами радость нашего союза.",
      dressCode:
        "Будем рады, если вы поддержите настроение нашего праздника и выберете наряды в мягких оттенках нашей палитры. Самое главное — ваше хорошее настроение!",
      dressCodeColors: ["#dce5f3", "#9aafda", "#f5f1e8", "#c9c8c6", "#687995"],
      showSchedule: true,
      schedule: [
        { time: "15:00", title: "Церемония", description: "Тот самый момент — мы говорим «да»" },
        { time: "16:00", title: "Аперитив", description: "Объятия, фотографии и первые тосты" },
        { time: "18:00", title: "Ужин", description: "Тёплые слова и праздничный вечер" },
        { time: "21:00", title: "Танцы", description: "Веселье до самого утра" },
      ],
      showAdditionalInfo: true,
      additionalInfo:
        "Ваше присутствие — самый ценный подарок. Если хочется порадовать нас ещё чем-то, будем рады бутылочке любимого вина вместо цветов. А ваши пожелания сохраним на долгую память!",
      rsvpDate: "2027-05-15",
      rsvpText:
        "Пожалуйста, подтвердите ваше присутствие и расскажите о предпочтениях. Это поможет нам сделать праздник уютным для каждого.",
      paletteId: "petal-cornflower",
    },
  },
  {
    id: "voyage-ticket",
    name: "Билет в счастье",
    description:
      "Свадебный билет в большое путешествие: глубокий синий, перфорированная бумага, воздушные маршруты и чёрно-белые фотографии.",
    coverType: "arch",
    kind: "voyage",
    editorReady: true,
    defaultPaletteId: "voyage-navy",
    recommendedPaletteIds: [
      "voyage-navy",
      "voyage-burgundy",
      "voyage-graphite",
      "voyage-forest",
      "voyage-petrol",
      "voyage-plum",
      "voyage-terracotta",
      "voyage-olive",
      "voyage-champagne",
      "voyage-sky",
    ],
    tags: ["путешествия", "билет"],
    screenshot: "/images/templates/voyage-ticket-mobile.webp",
    preview: { background: "#17233d", surface: "#f5f3ef", ink: "#17233d", accent: "#a73747" },
    editorPreset: {
      groom: "Дмитрий",
      bride: "Виктория",
      date: "2027-06-21",
      time: "12:00",
      city: "Санкт-Петербург",
      venue: "Особняк у Невы",
      address: "Английская набережная, 28",
      lead: "Мы отправляемся в самое важное путешествие — семейную жизнь. И очень хотим, чтобы в день его начала рядом были вы. Приглашаем вас разделить с нами радость, объятия и первый праздник нашей семьи!",
      dressCode:
        "Будем рады, если вы поддержите настроение нашего дня нарядами в палитре праздника: молочный, песочный, глубокий синий и графитовый.",
      dressCodeColors: ["#f5f3ef", "#d3c5b9", "#17233d", "#303033"],
      showSchedule: true,
      showDressCode: true,
      schedule: [
        {
          time: "12:00",
          title: "Сбор гостей",
          description: "Знакомимся, обнимаемся, поднимаем первые бокалы",
        },
        { time: "12:30", title: "Церемония", description: "Начало нашего большого путешествия" },
        {
          time: "13:30",
          title: "Праздничный ужин",
          description: "Тёплые слова, любимая музыка и танцы",
        },
        { time: "23:00", title: "Завершение вечера", description: "До новых счастливых встреч" },
      ],
      showAdditionalInfo: true,
      additionalInfo:
        "Главный подарок для нас — ваше присутствие. Вместо цветов будем рады открытке с пожеланием или советом для нашего первого семейного путешествия.",
      rsvpDate: "2027-05-21",
      rsvpText:
        "Подтвердите, пожалуйста, ваше присутствие. Так мы сможем позаботиться о каждом госте на борту нашего праздника.",
      paletteId: "voyage-navy",
    },
  },
  {
    id: "quiet-cinema",
    name: "Тихое кино",
    description:
      "Чёрно-белая история любви с рукописными заголовками, фотографиями на всю ширину и воздушными белыми секциями.",
    coverType: "arch",
    kind: "cinema",
    editorReady: true,
    defaultPaletteId: "cinema-monochrome",
    recommendedPaletteIds: [
      "cinema-monochrome",
      "cinema-ivory",
      "cinema-taupe",
      "cinema-blush",
      "cinema-lilac",
      "cinema-sage",
      "cinema-blue",
      "cinema-burgundy",
      "cinema-midnight",
      "cinema-nocturne",
    ],
    tags: ["фото", "минимализм"],
    screenshot: "/images/templates/quiet-cinema-mobile.webp",
    preview: { background: "#292929", surface: "#ffffff", ink: "#252525", accent: "#555555" },
    editorPreset: {
      groom: "Виктор",
      bride: "Мария",
      date: "2027-06-24",
      time: "15:00",
      city: "Солнечногорск",
      venue: "Солнечный берег",
      address: "Озёрная улица, 36",
      lead: "Дорогие родные и близкие!\n\nПриглашаем вас разделить радость особенного для нас события и стать частью начала нашей семейной истории.",
      dressCode: "Нам будет очень приятно, если вы поддержите цветовую гамму нашего торжества.",
      dressCodeColors: ["#eee9de", "#d3c6ae", "#a7a7a7", "#393939"],
      showSchedule: true,
      showDressCode: true,
      schedule: [
        {
          time: "15:00",
          title: "Сбор гостей",
          description: "Объятия, новые знакомства и первые бокалы",
        },
        { time: "16:30", title: "Церемония", description: "Самое главное событие в нашей жизни" },
        { time: "17:00", title: "Фотографии", description: "Запомним этот момент навсегда" },
        {
          time: "17:30",
          title: "Ужин и танцы",
          description: "Время вкусной еды, тёплых слов и веселья",
        },
        { time: "21:30", title: "Свадебный торт", description: "Сладкий момент нашего вечера" },
        { time: "22:00", title: "Вечеринка", description: "Танцуем под любимые песни" },
      ],
      showAdditionalInfo: true,
      additionalInfo:
        "Главное для нас — ваше присутствие на свадьбе и внимание. Если захотите сделать подарок, будем благодарны за вклад в нашу семейную мечту.",
      rsvpDate: "2027-05-24",
      paletteId: "cinema-monochrome",
    },
  },
  {
    id: "villa-amore",
    name: "Вилла Аморе",
    description:
      "Винная палитра, молочная бумага, итальянский сад и цветочный медальон — изысканная свадебная полиграфия.",
    kind: "villa",
    coverType: "arch",
    editorReady: true,
    defaultPaletteId: "villa-wine",
    recommendedPaletteIds: [
      "villa-wine",
      "villa-navy",
      "villa-forest",
      "villa-espresso",
      "villa-plum",
      "villa-petrol",
      "villa-terracotta",
      "villa-graphite",
      "villa-taupe",
      "villa-rose",
    ],
    tags: ["классика", "италия"],
    screenshot: "/images/templates/villa-amore-mobile.webp?v=20261004-2",
    preview: { background: "#542630", surface: "#fffaf1", ink: "#542630", accent: "#80414c" },
    editorPreset: {
      groom: "Александр",
      bride: "София",
      date: "2027-09-18",
      time: "16:00",
      city: "Москва",
      venue: "Вилла Ротонда",
      address: "Парковая улица, 18",
      lead: "Есть моменты, которые хочется разделить с самыми близкими. Наш свадебный день — один из них.\n\nПриглашаем вас в красивый сад, чтобы вместе написать первую страницу нашей семейной истории.",
      dressCode:
        "Будем счастливы, если ваши наряды поддержат палитру нашего вечера: оттенки вина, пудровой розы и тёплой слоновой кости.",
      dressCodeColors: ["#542630", "#80414c", "#c59a9e", "#e5d4c7", "#fffaf1"],
      showDressCode: true,
      showSchedule: true,
      schedule: [
        { time: "16:00", title: "Встреча в саду", description: "Объятия и бокал игристого" },
        { time: "16:30", title: "Церемония", description: "Самые важные слова" },
        { time: "17:30", title: "Праздничный ужин", description: "Вечер в кругу любимых людей" },
        { time: "20:00", title: "Первый танец", description: "Музыка, которая останется с нами" },
        { time: "22:00", title: "Свадебный торт", description: "Сладкий финал прекрасного дня" },
      ],
      showAdditionalInfo: true,
      additionalInfo:
        "Ваше присутствие — наш главный подарок. Вместо цветов будем рады бутылочке любимого вина с вашим пожеланием: откроем её в один из наших особенных вечеров.",
      showGroupChat: false,
      showRsvp: true,
      rsvpDate: "2027-08-18",
      rsvpText:
        "Подтвердите, пожалуйста, ваше присутствие. Мы хотим позаботиться о каждом госте и сделать этот вечер особенным для всех.",
      paletteId: "villa-wine",
    },
  },
  {
    id: "lace-letter",
    name: "Кружевное письмо",
    description: "Кружевные овалы, молочная бумага и каллиграфия на дымчато-синем фоне.",
    kind: "lace",
    coverType: "arch",
    editorReady: true,
    defaultPaletteId: "lace-slate",
    recommendedPaletteIds: [
      "lace-slate",
      "aqua-splash",
      "lace-ivory",
      "lace-noir",
      "lace-wine",
      "lace-jade",
      "lace-olive",
      "lace-lilac",
      "lace-terracotta",
      "lace-rose",
      "lace-honey",
    ],
    tags: ["классика", "кружево"],
    screenshot: "/images/templates/lace-letter-mobile.webp",
    preview: { background: "#46515e", surface: "#fff8e7", ink: "#46515e", accent: "#7f8c9a" },
    editorPreset: {
      bride: "Марина",
      groom: "Алексей",
      date: "2027-06-26",
      time: "15:00",
      city: "Санкт-Петербург",
      venue: "Усадьба у озера",
      address: "Озёрная улица, 26",
      lead: "Этот день для нас — начало новой главы. Мы мечтаем разделить его с самыми родными людьми: смеяться, обниматься и создавать воспоминания, которые останутся с нами навсегда.",
      dressCode:
        "Будем рады, если вы поддержите атмосферу нашего дня нарядами в мягких пастельных и глубоких природных оттенках.",
      dressCodeColors: ["#c7959d", "#a198b6", "#c4b27e", "#7c8964", "#46515e"],
      paletteId: "lace-slate",
      showDressCode: true,
      showSchedule: true,
      schedule: [
        { time: "15:00", title: "Сбор гостей", description: "Приветственный фуршет" },
        { time: "16:30", title: "Церемония", description: "Самые важные слова" },
        {
          time: "17:30",
          title: "Праздничный ужин",
          description: "Поздравления и тёплые разговоры",
        },
        { time: "20:00", title: "Первый танец", description: "Вечер в кругу любимых людей" },
      ],
      showAdditionalInfo: true,
      additionalInfo:
        "Ваше присутствие — самый дорогой подарок. Вместо цветов будем рады открытке с тёплыми словами: сохраним её в нашей семейной истории.",
      showGroupChat: false,
      showRsvp: true,
      rsvpDate: "2027-05-26",
      rsvpText: "Пожалуйста, подтвердите присутствие, чтобы мы могли позаботиться о каждом из вас.",
    },
  },
  {
    id: "sol-letter",
    name: "Солнечное письмо",
    description: "Солнечные полосы, фигурная бумага и тонкая типографика летнего праздника.",
    kind: "sol",
    coverType: "arch",
    editorReady: true,
    defaultPaletteId: "sol-yellow",
    recommendedPaletteIds: [
      "sol-yellow",
      "aqua-splash",
      "sol-honey",
      "sol-rose",
      "sol-peach",
      "sol-lavender",
      "sol-sky",
      "sol-sage",
      "sol-olive",
      "sol-dusty-rose",
      "sol-linen",
    ],
    tags: ["лето", "типографика"],
    screenshot: "/images/templates/sol-letter-mobile.webp?v=20261017-2",
    preview: { background: "#fff8da", surface: "#fffff8", ink: "#181810", accent: "#E6B800" },
    editorPreset: {
      bride: "Ксения",
      groom: "Кирилл",
      date: "2027-08-16",
      time: "15:00",
      city: "Москва",
      venue: "The Sun Lake",
      address: "Площадка Veranda",
      paletteId: "sol-yellow",
      showAdditionalInfo: true,
      additionalInfo:
        "Ваше присутствие — самый важный подарок для нас. Если вы захотите дополнить его, будем благодарны за вклад в наше свадебное путешествие.",
      dressCodeColors: ["#ffcc00", "#fff0a8", "#fffff8", "#d6b981", "#181810"],
    },
  },

  {
    id: "burgundy-ribbon",
    name: "Бордовый бант",
    description:
      "Молочная бумага, бордовые банты, парные фотокарточки и рукописная история вашего дня.",
    coverType: "arch",
    kind: "ribbon",
    editorReady: true,
    defaultPaletteId: "ribbon-cream",
    recommendedPaletteIds: [
      "ribbon-cream",
      "ribbon-rose",
      "ribbon-porcelain",
      "ribbon-midnight",
      "ribbon-emerald",
      "ribbon-olive",
      "ribbon-chocolate",
      "ribbon-terracotta",
      "ribbon-plum",
      "ribbon-petrol",
    ],
    tags: ["романтика", "фото"],
    screenshot: "/images/templates/burgundy-ribbon-mobile.webp?v=20261102-1",
    preview: { background: "#ece3da", surface: "#fff6ef", ink: "#292220", accent: "#870d29" },
    editorPreset: {
      bride: "Марина",
      groom: "Виктор",
      date: "2027-09-20",
      rsvpDate: "2027-09-01",
      paletteId: "ribbon-cream",
      time: "15:00",
      city: "Новосибирск",
      venue: "Оранжерея",
      address: "ул. Новая Заря, 53а",
      mapUrl: "https://yandex.ru/maps/?text=Новосибирск%2C%20Новая%20Заря%2053а",
      dressCode:
        "Нам будет приятно, если вы поддержите стилистику нашей свадьбы и используете в ваших нарядах предложенные цвета.",
      dressCodeColors: ["#111110", "#705018", "#870d29", "#74721c", "#777a40", "#e5dfd4"],
      schedule: [
        { time: "15:00", title: "сбор гостей", description: "" },
        { time: "15:30", title: "фуршет", description: "" },
        { time: "16:00", title: "свадебная церемония", description: "" },
        { time: "17:00", title: "начало банкета", description: "" },
        { time: "23:00", title: "завершение торжества", description: "" },
      ],
      showGroupChat: true,
      groupChatText:
        "Мы создали чат, посвящённый нашему празднику, где вы можете узнать всю актуальную информацию, а после — поделиться самыми впечатляющими фото и видео.",
      lead: "Совсем скоро в нашей жизни произойдёт очень важное событие — наша свадьба! Мы верим, что этот день станет красивым началом долгой и счастливой жизни. Приглашаем вас разделить с нами его радость.",
      showRsvp: false,
      showAdditionalInfo: true,
      additionalInfo:
        "Дорогие родные и близкие! Ваше присутствие — лучший подарок для нас. Вместо букетов будем рады вашим тёплым пожеланиям и улыбкам.",
    },
  },

  {
    id: "terracotta-forever",
    name: "Вместе навсегда",
    description:
      "Кирпичные плашки, крупная плакатная типографика, бегущая строка и календарь с сердцем.",
    coverType: "arch",
    kind: "terra",
    editorReady: true,
    defaultPaletteId: "terra-brick",
    recommendedPaletteIds: [
      "terra-brick",
      "terra-rust",
      "terra-wine",
      "terra-rose",
      "terra-plum",
      "terra-cocoa",
      "terra-olive",
      "terra-forest",
      "terra-navy",
      "terra-graphite",
    ],
    tags: ["типографика", "фото"],
    screenshot: "/images/templates/terracotta-forever-mobile.webp?v=20261031",
    preview: { background: "#eadbcb", surface: "#fbeedf", ink: "#3a1f18", accent: "#8e2b1b" },
    editorPreset: {
      bride: "Вероника",
      groom: "Руслан",
      date: "2027-08-15",
      rsvpDate: "2027-08-01",
      paletteId: "terra-brick",
      time: "15:30",
      city: "Санкт-Петербург",
      venue: "Ресторан «Времена года»",
      address: "Английская набережная, 10",
      mapUrl: "https://yandex.ru/maps/?text=Санкт-Петербург%2C%20Английская%20набережная%2010",
      lead: "Приглашаем вас разделить радость особенного для нас события и стать частью начала нашей семейной истории. Мы будем очень рады видеть вас на нашей свадьбе!",
      dressCode:
        "Будем благодарны, если в своих нарядах вы поддержите цветовую гамму нашего праздника.",
      dressCodeColors: ["#8e2b1b", "#5a3a27", "#c9a27e", "#e8d6c0", "#2e2219"],
      schedule: [
        { time: "15:30", title: "Сбор гостей", description: "Тёплая встреча и фуршет в оранжерее" },
        {
          time: "16:00",
          title: "Церемония",
          description: "Готовьте платочки, камеры и поздравления",
        },
        {
          time: "17:00",
          title: "Банкет",
          description: "Вкусная еда, весёлые танцы и, конечно, любовь",
        },
        {
          time: "23:00",
          title: "Финал вечера",
          description: "Много объятий и напутствий в семейную жизнь",
        },
      ],
      showGroupChat: true,
      groupChatText:
        "Мы создали общий чат: там вся актуальная информация, а после праздника — фото и видео.",
      showAdditionalInfo: true,
      additionalInfo:
        "Пожалуйста, не ломайте голову над подарком — мы будем рады вашему вкладу в наше свадебное путешествие.",
      showRsvp: true,
    },
  },
  {
    id: "red-thread",
    name: "Красная нить",
    description:
      "Бордовая обложка с чёрно-белым снимком, одна рукописная нить через всю страницу, обведённая от руки дата и программа вдоль извилистой линии.",
    coverType: "arch",
    kind: "thread",
    editorReady: true,
    editorPreset: threadEditorPreset,
    defaultPaletteId: "thread-garnet",
    recommendedPaletteIds: [
      "thread-garnet",
      "crimson-paper",
      "scribble-cherry",
      "aqua-splash",
      "crimson-black-tie",
      "crimson-plum-orchid",
      "scribble-pine",
      "scribble-graphite",
      "scribble-petrol",
      "scribble-terracotta",
    ],
    tags: ["рукописный", "минимализм"],
    screenshot: "/images/templates/red-thread-mobile.webp?v=20261208-1",
    preview: {
      background: "#8a1117",
      surface: "#ffffff",
      ink: "#3a1a1c",
      accent: "#8a1117",
    },
  },
  {
    id: "heirloom-silver",
    name: "Фамильное серебро",
    description:
      "Хрустальная люстра и портрет в старинной овальной раме, живое кружево, адрес на серебряном подносе, жемчуг и карманные часы у программы дня.",
    coverType: "arch",
    kind: "heirloom",
    editorReady: true,
    editorPreset: heirloomEditorPreset,
    defaultPaletteId: "heirloom-linen",
    recommendedPaletteIds: [
      "heirloom-linen",
      "heirloom-pearl",
      "heirloom-chocolate",
      "heirloom-emerald",
      "heirloom-sage",
      "heirloom-wine",
      "heirloom-powder",
      "heirloom-midnight",
      "heirloom-mist",
      "heirloom-noir",
    ],
    tags: ["винтаж", "кружево"],
    screenshot: "/images/templates/heirloom-silver-mobile.webp",
    preview: {
      background: "#c6b8a6",
      surface: "#fffcf5",
      ink: "#3d342a",
      accent: "#7d664b",
    },
  },
  {
    id: "nineties-carpet",
    name: "Девяностые",
    description:
      "Ковёр на стене и телевизор с вашим фото, вращающийся зеркальный шар, отрывной календарь, программа дня трек-листом на кассете, крышки от лимонада в дресс-коде и пейджер у анкеты.",
    coverType: "arch",
    kind: "nineties",
    editorReady: true,
    editorPreset: ninetiesEditorPreset,
    defaultPaletteId: "nineties-ruby",
    recommendedPaletteIds: [
      "nineties-ruby",
      "nineties-emerald",
      "nineties-navy",
      "nineties-mustard",
      "nineties-raspberry",
      "nineties-chocolate",
      "nineties-teal",
      "nineties-plum",
    ],
    tags: ["ретро", "90-е"],
    screenshot: "/images/templates/nineties-carpet-mobile.webp",
    preview: {
      background: "#7c1d1b",
      surface: "#f8f2e4",
      ink: "#27201b",
      accent: "#28509e",
    },
  },
  {
    id: "glass-flower",
    name: "Цветок под стеклом",
    description:
      "Белый тюльпан за рифлёным стеклом, матовые поверхности и прозрачные линзы с параллаксом.",
    coverType: "arch",
    kind: "glass",
    editorReady: true,
    defaultPaletteId: "glass-graphite",
    recommendedPaletteIds: [
      "glass-graphite",
      "glass-smoke",
      "glass-sepia",
      "glass-emerald",
      "glass-sapphire",
      "glass-amethyst",
      "glass-rose",
      "glass-garnet",
      "glass-amber",
      "glass-olive",
    ],
    tags: ["монохром", "цветы"],
    screenshot: "/images/templates/glass-flower-mobile.webp",
    preview: {
      background: "#1d1d1e",
      surface: "#f3eee7",
      ink: "#242224",
      accent: "#514b48",
    },
    editorPreset: {
      groom: "Лев",
      bride: "Алиса",
      date: "2027-06-19",
      time: "16:00",
      city: "Москва",
      venue: "Старинная оранжерея",
      address: "Проспект Мира, 26",
      mapUrl: "https://yandex.ru/maps/?text=Москва%2C%20Проспект%20Мира%2C%2026",
      lead: "Мы женимся и хотим провести этот день среди близких. Приезжайте обнять нас, поднять первый бокал и остаться на танцы.",
      schedule: [
        { time: "16:00", title: "Сбор гостей", description: "Встречаемся в оранжерее и знакомимся за бокалом игристого." },
        { time: "16:30", title: "Церемония", description: "Момент, ради которого мы все собрались." },
        { time: "17:30", title: "Ужин", description: "Садимся за общий стол. Дальше — тосты и танцы." },
      ],
      dressCode: "Будем рады, если вы выберете чёрный, графитовый или серебристый наряд.",
      dressCodeColors: ["#1d1d1e", "#494749", "#8c8885", "#c5c1bb"],
      showAdditionalInfo: true,
      additionalInfo: "Если захотите сделать нам подарок, будем рады вкладу в наше первое семейное путешествие.",
      showRsvp: true,
      rsvpDate: "2027-06-05",
      rsvpText: "Расскажите, получится ли у вас приехать. Мы учтём ваши ответы при подготовке ужина.",
      paletteId: "glass-graphite",
    },
  },
];

const templateDefinitionById = new Map(
  inviteTemplateCatalog.map((template) => [template.id, template]),
);

export function toPublicTemplate(definition: InviteTemplateDefinition): InviteTemplate {
  return {
    coverType: definition.coverType,
    defaultPaletteId: definition.defaultPaletteId,
    recommendedPaletteIds: definition.recommendedPaletteIds,
    description: definition.description,
    id: definition.id,
    name: definition.name,
    preview: definition.preview,
    screenshot: definition.screenshot,
    tags: definition.tags,
  };
}

export function getTemplateDefinition(id: string | null | undefined) {
  if (!id) {
    return inviteTemplateCatalog[0];
  }

  return templateDefinitionById.get(id) ?? inviteTemplateCatalog[0];
}

export function getTemplateKind(templateId: string): TemplateKind {
  return getTemplateDefinition(templateId).kind;
}

export function getInviteTemplateName(templateId: string) {
  return getTemplateDefinition(templateId).name;
}

export function isEditorReadyTemplate(templateId: string) {
  return getTemplateDefinition(templateId).editorReady;
}

/** Каталог пополняется в конце — разворачиваем, чтобы на странице шаблонов новые были первыми. */
export function getEditorReadyTemplates() {
  return inviteTemplateCatalog
    .filter((template) => template.editorReady)
    .map(toPublicTemplate)
    .reverse();
}

export function getEditorPreset(templateId: string) {
  return getTemplateDefinition(templateId).editorPreset;
}

export function isWideTemplateKind(kind: TemplateKind) {
  return kind !== "alpine";
}

export const defaultInviteTemplates: InviteTemplate[] =
  inviteTemplateCatalog.map(toPublicTemplate);

export function getInviteTemplate(id: string | null | undefined): InviteTemplate {
  return toPublicTemplate(getTemplateDefinition(id));
}
