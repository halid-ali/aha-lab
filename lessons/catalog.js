/* All lessons, in the order the portal shows them. `path` is the folder below lessons/. */
const CATALOG = [
  {subject: {tr: 'Matematik', de: 'Mathe'}, topics: [
    {title: {tr: 'Tam sayılar', de: 'Ganze Zahlen'}, lessons: [
      {path: 'mathe/klammern-aufloesen', minutes: 3, title: {tr: 'Parantez açma', de: 'Klammern auflösen'},
        text: {tr: 'Eksi eksi neden artı olur? Çöp adam sayı doğrusunda gösteriyor.', de: 'Warum wird aus zwei Minus ein Plus? Das Strichmännchen zeigt es auf der Zahlengeraden.'}}
    ]},
    {title: {tr: 'Metin soruları', de: 'Sachaufgaben'}, lessons: [
      {path: 'mathe/hoehenunterschied', minutes: 3, title: {tr: 'Yükseklik farkı', de: 'Höhenunterschied'},
        text: {tr: '“Daha yüksek” her zaman artı mı demek? Bir dağ çizimiyle nokta ve oku ayır.', de: 'Heißt „höher als“ immer plus? Eine Bergskizze trennt den Punkt vom Pfeil.'}}
    ]},
    {title: {tr: 'Doğal sayılar', de: 'Natürliche Zahlen'}, lessons: [
      {path: 'mathe/zahlenmauer', minutes: 3, title: {tr: 'Sayı duvarı', de: 'Zahlenmauer'},
        text: {tr: 'Yalnızca üç taş belliyken nereden başlanır? Duvar açılıyor ve ortadaki taş iki kere görünüyor.', de: 'Nur drei Steine sind bekannt: Wo fängt man an? Die Mauer öffnet sich und zeigt den mittleren Stein zweimal.'}}
    ]}
  ]}
];
