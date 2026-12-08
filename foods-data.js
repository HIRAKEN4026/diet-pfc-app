// ザバス(23品)・果物(25品)・野菜(62品) 栄養成分データ
// ザバス: 明治「ZAVAS 全商品成分表」(2026年12月8日時点・ゼリー/ヨーグルト/ドリンク/バー)
// 果物: 果物のカロリー表 (nutritionfactlabel.com / 出典: USDA FoodData Central, 1回分 & 100gあたり)
// 野菜: 野菜ナビ 栄養成分表 (yasainavi.com/eiyou/eiyouhyou/level=1, 可食部100gあたり)

window.SAVAS_ITEMS = [
  { id: 'savas-yogurt-kiwi', category: 'のむヨーグルト', name: 'MILK PROTEIN のむヨーグルト 脂肪0 キウイ風味', unitLabel: '1本 250g', kcal: 140, p: 20.0, f: 0, c: 15.4 },
  { id: 'savas-yogurt-grapefruit', category: 'のむヨーグルト', name: 'MILK PROTEIN のむヨーグルト 脂肪0 ピンクグレープフルーツ風味', unitLabel: '1本 250g', kcal: 140, p: 20.0, f: 0, c: 15.4 },
  { id: 'savas-yogurt-berry', category: 'のむヨーグルト', name: 'MILK PROTEIN のむヨーグルト 脂肪0 ベリーミックス風味', unitLabel: '1本 250g', kcal: 140, p: 20.0, f: 0, c: 15.3 },

  { id: 'savas-430-cocoa', category: 'ボトル 430ml', name: 'MILK PROTEIN 脂肪0 ココア味', unitLabel: '1本 430ml', kcal: 191, p: 30.0, f: 0, c: 18.1 },
  { id: 'savas-430-cafelatte', category: 'ボトル 430ml', name: 'MILK PROTEIN 脂肪0 カフェラテ味', unitLabel: '1本 430ml', kcal: 193, p: 30.0, f: 0, c: 18.5 },
  { id: 'savas-430-fruitmix', category: 'ボトル 430ml', name: 'MILK PROTEIN 脂肪0 フルーツミックス風味', unitLabel: '1本 430ml', kcal: 135, p: 20.0, f: 0, c: 15.8 },
  { id: 'savas-430-yogurt', category: 'ボトル 430ml', name: 'MILK PROTEIN 脂肪0 ヨーグルト風味', unitLabel: '1本 430ml', kcal: 96, p: 15.0, f: 0, c: 10.0 },

  { id: 'savas-200-choco', category: '紙パック 200ml', name: 'MILK PROTEIN 脂肪0 チョコレート風味', unitLabel: '1本 200ml', kcal: 107, p: 20.0, f: 0, c: 6.9 },
  { id: 'savas-200-caramel', category: '紙パック 200ml', name: 'MILK PROTEIN 脂肪0 キャラメル風味', unitLabel: '1本 200ml', kcal: 107, p: 20.0, f: 0, c: 6.8 },
  { id: 'savas-200-strawberry', category: '紙パック 200ml', name: 'MILK PROTEIN 脂肪0 ストロベリー風味', unitLabel: '1本 200ml', kcal: 107, p: 20.0, f: 0, c: 6.9 },
  { id: 'savas-200-almond', category: '紙パック 200ml', name: 'MILK PROTEIN 脂肪0 アーモンド風味', unitLabel: '1本 200ml', kcal: 108, p: 20.0, f: 0, c: 7.1 },
  { id: 'savas-200-pine', category: '紙パック 200ml', name: 'MILK PROTEIN 脂肪0 パインミックス風味', unitLabel: '1本 200ml', kcal: 106, p: 20.0, f: 0, c: 6.7 },

  { id: 'savas-200-cocoa15', category: '紙パック 200ml', name: 'MILK PROTEIN 脂肪0 ココア風味', unitLabel: '1本 200ml', kcal: 103, p: 15.0, f: 0, c: 10.8 },
  { id: 'savas-200-vanilla', category: '紙パック 200ml', name: 'MILK PROTEIN 脂肪0 バニラ風味', unitLabel: '1本 200ml', kcal: 103, p: 15.0, f: 0, c: 10.8 },
  { id: 'savas-200-banana', category: '紙パック 200ml', name: 'MILK PROTEIN 脂肪0 バナナ風味', unitLabel: '1本 200ml', kcal: 103, p: 15.0, f: 0, c: 10.8 },
  { id: 'savas-200-ichigo', category: '紙パック 200ml', name: 'MILK PROTEIN 脂肪0 イチゴ風味', unitLabel: '1本 200ml', kcal: 102, p: 15.0, f: 0, c: 10.7 },
  { id: 'savas-200-milk', category: '紙パック 200ml', name: 'MILK PROTEIN 脂肪0 ミルク風味', unitLabel: '1本 200ml', kcal: 102, p: 15.0, f: 0, c: 10.6 },
  { id: 'savas-200-bitter', category: '紙パック 200ml', name: 'MILK PROTEIN 脂肪0 ビターショコラ風味', unitLabel: '1本 200ml', kcal: 105, p: 15.0, f: 0, c: 11.3 },
  { id: 'savas-200-yellowveg', category: '紙パック 200ml', name: 'MILK PROTEIN +Yellow Vegetable ミックスフルーツ風味', unitLabel: '1本 200ml', kcal: 102, p: 15.0, f: 0, c: 11.7 },
  { id: 'savas-200-junior', category: '紙パック 200ml', name: 'ジュニアPROTEIN 脂肪0 チョコバナナ風味', unitLabel: '1本 200ml', kcal: 96, p: 12.0, f: 0, c: 12.0 },
  { id: 'savas-200-soy-cocoa', category: '紙パック 200ml', name: 'SOY PROTEIN 糖類0 ココア味', unitLabel: '1本 200ml', kcal: 68, p: 10.0, f: 1.1, c: 5.2 },
  { id: 'savas-200-shape-caramel', category: '紙パック 200ml', name: 'Shape&Beauty キャラメル風味', unitLabel: '1本 200ml', kcal: 65, p: 12.5, f: 1.0, c: 1.7 },

  { id: 'savas-bar-soy-bitter', category: 'バー', name: 'ソイプロテインバー ビターチョコ味', unitLabel: '1本 45g', kcal: 227, p: 16.5, f: 13.7, c: 10.7 }
];

window.FRUIT_ITEMS = [
  { id: 'fruit-avocado', name: 'アボカド', servingLabel: '1個・丸ごと (201g)', servingG: 201, servingKcal: 322, kcal100: 160, p100: 2.0, c100: 8.5, f100: 14.7 },
  { id: 'fruit-strawberry', name: 'いちご', servingLabel: '100g', servingG: 100, servingKcal: 32, kcal100: 32, p100: 0.7, c100: 7.7, f100: 0.3 },
  { id: 'fruit-fig', name: 'いちじく', servingLabel: '1個・中 (50g)', servingG: 50, servingKcal: 37, kcal100: 74, p100: 0.8, c100: 19.2, f100: 0.3 },
  { id: 'fruit-orange', name: 'オレンジ', servingLabel: '1個 (131g)', servingG: 131, servingKcal: 62, kcal100: 47, p100: 0.9, c100: 11.8, f100: 0.1 },
  { id: 'fruit-kiwi', name: 'キウイ', servingLabel: '1個 (69g)', servingG: 69, servingKcal: 42, kcal100: 61, p100: 1.1, c100: 14.7, f100: 0.5 },
  { id: 'fruit-grapefruit', name: 'グレープフルーツ', servingLabel: '中1/2個 (128g)', servingG: 128, servingKcal: 41, kcal100: 32, p100: 0.6, c100: 8.1, f100: 0.1 },
  { id: 'fruit-cherry', name: 'さくらんぼ', servingLabel: '100g', servingG: 100, servingKcal: 63, kcal100: 63, p100: 1.1, c100: 16.0, f100: 0.2 },
  { id: 'fruit-watermelon', name: 'すいか', servingLabel: '100g', servingG: 100, servingKcal: 30, kcal100: 30, p100: 0.6, c100: 7.6, f100: 0.2 },
  { id: 'fruit-dates', name: 'デーツ', servingLabel: '1粒・種なし (7.1g)', servingG: 7.1, servingKcal: 20, kcal100: 282, p100: 2.5, c100: 75.0, f100: 0.4 },
  { id: 'fruit-pineapple', name: 'パイナップル', servingLabel: '100g', servingG: 100, servingKcal: 50, kcal100: 50, p100: 0.5, c100: 13.1, f100: 0.1 },
  { id: 'fruit-banana', name: 'バナナ', servingLabel: '1本・中 (118g)', servingG: 118, servingKcal: 105, kcal100: 89, p100: 1.1, c100: 22.8, f100: 0.3 },
  { id: 'fruit-grape', name: 'ぶどう', servingLabel: '100g', servingG: 100, servingKcal: 69, kcal100: 69, p100: 0.7, c100: 18.1, f100: 0.2 },
  { id: 'fruit-plum', name: 'プラム', servingLabel: '1個 (66g)', servingG: 66, servingKcal: 30, kcal100: 46, p100: 0.7, c100: 11.4, f100: 0.3 },
  { id: 'fruit-blueberry', name: 'ブルーベリー', servingLabel: '100g', servingG: 100, servingKcal: 57, kcal100: 57, p100: 0.7, c100: 14.5, f100: 0.3 },
  { id: 'fruit-prune', name: 'プルーン', servingLabel: '100g', servingG: 100, servingKcal: 240, kcal100: 240, p100: 2.2, c100: 63.9, f100: 0.4 },
  { id: 'fruit-mango', name: 'マンゴー', servingLabel: '100g', servingG: 100, servingKcal: 60, kcal100: 60, p100: 0.8, c100: 15.0, f100: 0.4 },
  { id: 'fruit-mikan', name: 'みかん', servingLabel: '1個・中 (88g)', servingG: 88, servingKcal: 47, kcal100: 53, p100: 0.8, c100: 13.3, f100: 0.3 },
  { id: 'fruit-melon', name: 'メロン（カンタロープ）', servingLabel: 'くし切り1切れ 1/8 (69g)', servingG: 69, servingKcal: 23, kcal100: 34, p100: 0.8, c100: 8.2, f100: 0.2 },
  { id: 'fruit-apple', name: 'りんご', servingLabel: '1個・中 (182g)', servingG: 182, servingKcal: 95, kcal100: 52, p100: 0.3, c100: 13.8, f100: 0.2 },
  { id: 'fruit-raisin', name: 'レーズン', servingLabel: '30g', servingG: 30, servingKcal: 90, kcal100: 299, p100: 3.3, c100: 79.3, f100: 0.3 },
  { id: 'fruit-lemon', name: 'レモン', servingLabel: '1個 (58g)', servingG: 58, servingKcal: 17, kcal100: 29, p100: 1.1, c100: 9.3, f100: 0.3 },
  { id: 'fruit-persimmon', name: '柿', servingLabel: '1個 (168g)', servingG: 168, servingKcal: 118, kcal100: 70, p100: 0.6, c100: 18.6, f100: 0.2 },
  { id: 'fruit-green-apple', name: '青りんご', servingLabel: '1個・中 (167g)', servingG: 167, servingKcal: 97, kcal100: 58, p100: 0.4, c100: 13.6, f100: 0.2 },
  { id: 'fruit-peach', name: '桃', servingLabel: '中1個 (150g)', servingG: 150, servingKcal: 59, kcal100: 39, p100: 0.9, c100: 9.5, f100: 0.3 },
  { id: 'fruit-pear', name: '洋梨（ペア）', servingLabel: '1個・中 (178g)', servingG: 178, servingKcal: 101, kcal100: 57, p100: 0.4, c100: 15.2, f100: 0.1 }
];

window.VEGETABLE_ITEMS = [
  // あ〜こ
  { id: 'veg-asparagus', category: '葉・茎菜類', name: 'アスパラガス（若茎・ゆで）', kcal100: 25, p100: 2.6, f100: 0.1, c100: 4.6 },
  { id: 'veg-greenbean', category: '豆・実菜類', name: 'いんげんまめ（さやいんげん・ゆで）', kcal100: 25, p100: 1.8, f100: 0.2, c100: 5.5 },
  { id: 'veg-edamame', category: '豆・実菜類', name: 'えだまめ（ゆで）', kcal100: 118, p100: 11.5, f100: 6.1, c100: 8.9 },
  { id: 'veg-enoki', category: 'きのこ類', name: 'えのきたけ（ゆで）', kcal100: 34, p100: 2.8, f100: 0.1, c100: 7.8 },
  { id: 'veg-snowpea', category: '豆・実菜類', name: 'さやえんどう（若ざや・ゆで）', kcal100: 36, p100: 3.2, f100: 0.2, c100: 7.0 },
  { id: 'veg-okra', category: '豆・実菜類', name: 'オクラ（ゆで）', kcal100: 29, p100: 2.1, f100: 0.1, c100: 7.6 },
  { id: 'veg-turnip-boiled', category: '根菜類', name: 'かぶ（根・皮なし・ゆで）', kcal100: 20, p100: 0.6, f100: 0.1, c100: 5.0 },
  { id: 'veg-turnip-raw', category: '根菜類', name: 'かぶ（根・皮なし・生）', kcal100: 19, p100: 0.6, f100: 0.1, c100: 4.8 },
  { id: 'veg-pumpkin-jp', category: '果菜類', name: '日本かぼちゃ（ゆで）', kcal100: 50, p100: 1.9, f100: 0.1, c100: 13.3 },
  { id: 'veg-pumpkin-west', category: '果菜類', name: '西洋かぼちゃ（ゆで）', kcal100: 80, p100: 1.6, f100: 0.3, c100: 21.3 },
  { id: 'veg-cauliflower', category: '花菜・葉菜類', name: 'カリフラワー（花序・ゆで）', kcal100: 26, p100: 2.7, f100: 0.1, c100: 5.1 },
  { id: 'veg-cabbage-boiled', category: '花菜・葉菜類', name: 'キャベツ（結球葉・ゆで）', kcal100: 19, p100: 0.9, f100: 0.2, c100: 4.6 },
  { id: 'veg-cabbage-raw', category: '花菜・葉菜類', name: 'キャベツ（結球葉・生）', kcal100: 21, p100: 1.3, f100: 0.2, c100: 5.2 },
  { id: 'veg-cucumber', category: '果菜類', name: 'きゅうり（生）', kcal100: 13, p100: 1.0, f100: 0.1, c100: 3.0 },
  { id: 'veg-komatsuna', category: '花菜・葉菜類', name: 'こまつな（葉・ゆで）', kcal100: 14, p100: 1.6, f100: 0.1, c100: 3.0 },

  // こ〜な
  { id: 'veg-konegi', category: 'ねぎ・香味野菜', name: 'こねぎ（葉・生）', kcal100: 26, p100: 2.0, f100: 0.3, c100: 5.4 },
  { id: 'veg-nebukagi', category: 'ねぎ・香味野菜', name: '根深ねぎ（葉・軟白・生）', kcal100: 35, p100: 1.4, f100: 0.1, c100: 8.3 },
  { id: 'veg-hanegi', category: 'ねぎ・香味野菜', name: '葉ねぎ（葉・生）', kcal100: 29, p100: 1.9, f100: 0.3, c100: 6.5 },
  { id: 'veg-hakusai-boiled', category: '花菜・葉菜類', name: 'はくさい（結球葉・ゆで）', kcal100: 13, p100: 0.9, f100: 0.1, c100: 2.9 },
  { id: 'veg-hakusai-raw', category: '花菜・葉菜類', name: 'はくさい（結球葉・生）', kcal100: 13, p100: 0.8, f100: 0.1, c100: 3.2 },
  { id: 'veg-eringi', category: 'きのこ類', name: 'エリンギ（生）', kcal100: 31, p100: 2.8, f100: 0.4, c100: 6.0 },
  { id: 'veg-pepper-fried', category: '果菜類', name: '青ピーマン（油いため）', kcal100: 54, p100: 0.9, f100: 4.3, c100: 5.4 },
  { id: 'veg-pepper-raw', category: '果菜類', name: '青ピーマン（生）', kcal100: 20, p100: 0.9, f100: 0.2, c100: 5.1 },
  { id: 'veg-broccoli', category: '花菜・葉菜類', name: 'ブロッコリー（花序・ゆで）', kcal100: 30, p100: 3.9, f100: 0.4, c100: 5.2 },
  { id: 'veg-spinach', category: '花菜・葉菜類', name: 'ほうれんそう（葉・通年・ゆで）', kcal100: 23, p100: 2.6, f100: 0.5, c100: 4.0 },
  { id: 'veg-maitake', category: 'きのこ類', name: 'まいたけ（ゆで）', kcal100: 27, p100: 1.6, f100: 0.5, c100: 6.4 },
  { id: 'veg-mushroom', category: 'きのこ類', name: 'マッシュルーム（ゆで）', kcal100: 20, p100: 3.8, f100: 0.2, c100: 3.7 },
  { id: 'veg-moyashi', category: '豆・実菜類', name: 'りょくとうもやし（ゆで）', kcal100: 12, p100: 1.6, f100: 0.0, c100: 2.3 },
  { id: 'veg-nagaimo', category: 'いも・根菜類', name: 'ながいも（ながいも・生）', kcal100: 64, p100: 2.2, f100: 0.3, c100: 13.9 },
  { id: 'veg-yamatoimo', category: 'いも・根菜類', name: 'ながいも（やまといも・生）', kcal100: 119, p100: 4.5, f100: 0.2, c100: 27.1 },

  // ご〜た
  { id: 'veg-gobo', category: '根菜類', name: 'ごぼう（根・ゆで）', kcal100: 50, p100: 1.5, f100: 0.2, c100: 13.7 },
  { id: 'veg-sweetpotato-baked', category: 'いも・根菜類', name: 'さつまいも（皮なし・焼き）', kcal100: 151, p100: 1.4, f100: 0.2, c100: 39.0 },
  { id: 'veg-sweetpotato-steamed', category: 'いも・根菜類', name: 'さつまいも（皮なし・蒸し）', kcal100: 131, p100: 1.2, f100: 0.2, c100: 31.9 },
  { id: 'veg-satoimo', category: 'いも・根菜類', name: 'さといも（水煮）', kcal100: 52, p100: 1.5, f100: 0.1, c100: 13.4 },
  { id: 'veg-shiitake-34', category: 'きのこ類', name: 'しいたけ（生しいたけ・原木・生）', kcal100: 34, p100: 3.1, f100: 0.4, c100: 7.6 },
  { id: 'veg-shiitake-25', category: 'きのこ類', name: 'しいたけ（生しいたけ・菌床/ゆで）', kcal100: 25, p100: 3.1, f100: 0.3, c100: 6.4 },
  { id: 'veg-shimeji', category: 'きのこ類', name: 'ぶなしめじ（ゆで）', kcal100: 22, p100: 2.7, f100: 0.2, c100: 5.2 },
  { id: 'veg-shungiku', category: '花菜・葉菜類', name: 'しゅんぎく（葉・ゆで）', kcal100: 25, p100: 2.7, f100: 0.5, c100: 4.5 },
  { id: 'veg-ginger', category: 'ねぎ・香味野菜', name: 'しょうが（根茎・皮なし・生）', kcal100: 28, p100: 0.9, f100: 0.3, c100: 6.6 },
  { id: 'veg-potato-71', category: 'いも・根菜類', name: 'じゃがいも（皮なし・水煮/塊茎）', kcal100: 71, p100: 1.7, f100: 0.1, c100: 16.9 },
  { id: 'veg-potato-76', category: 'いも・根菜類', name: 'じゃがいも（皮なし・蒸し）', kcal100: 76, p100: 1.9, f100: 0.3, c100: 18.1 },
  { id: 'veg-celery', category: '葉・茎菜類', name: 'セロリ（葉柄・生）', kcal100: 12, p100: 0.4, f100: 0.1, c100: 3.6 },
  { id: 'veg-broadbean', category: '豆・実菜類', name: 'そらまめ（未熟豆・ゆで）', kcal100: 103, p100: 10.5, f100: 0.2, c100: 16.9 },
  { id: 'veg-takenoko', category: '葉・茎菜類', name: 'たけのこ（若茎・ゆで）', kcal100: 31, p100: 3.5, f100: 0.2, c100: 5.5 },
  { id: 'veg-onion-boiled', category: '根菜類', name: 'たまねぎ（りん茎・ゆで）', kcal100: 30, p100: 0.8, f100: 0.1, c100: 7.3 },

  // た〜に
  { id: 'veg-onion-raw', category: '根菜類', name: 'たまねぎ（りん茎・生）', kcal100: 33, p100: 1.0, f100: 0.1, c100: 8.4 },
  { id: 'veg-daikon-boiled', category: '根菜類', name: 'だいこん（根・皮なし・ゆで）', kcal100: 15, p100: 0.5, f100: 0.1, c100: 4.0 },
  { id: 'veg-daikon-raw', category: '根菜類', name: 'だいこん（根・皮なし・生）', kcal100: 15, p100: 0.4, f100: 0.1, c100: 4.1 },
  { id: 'veg-chingensai', category: '花菜・葉菜類', name: 'チンゲンサイ（葉・ゆで）', kcal100: 11, p100: 0.9, f100: 0.1, c100: 2.4 },
  { id: 'veg-corn', category: '豆・実菜類', name: 'スイートコーン（未熟種子・ゆで）', kcal100: 95, p100: 3.5, f100: 1.7, c100: 18.6 },
  { id: 'veg-tomato', category: '果菜類', name: '赤色トマト（生）', kcal100: 20, p100: 0.7, f100: 0.1, c100: 4.7 },
  { id: 'veg-minitomato', category: '果菜類', name: '赤色ミニトマト（生）', kcal100: 30, p100: 1.1, f100: 0.1, c100: 7.2 },
  { id: 'veg-eggplant-boiled', category: '果菜類', name: 'なす（ゆで）', kcal100: 17, p100: 1.0, f100: 0.1, c100: 4.5 },
  { id: 'veg-eggplant-raw', category: '果菜類', name: 'なす（生）', kcal100: 18, p100: 1.1, f100: 0.1, c100: 5.1 },
  { id: 'veg-nameko', category: 'きのこ類', name: 'なめこ（株採り・ゆで）', kcal100: 22, p100: 1.6, f100: 0.1, c100: 5.1 },
  { id: 'veg-goya', category: '果菜類', name: 'にがうり（油いため）', kcal100: 47, p100: 1.2, f100: 3.3, c100: 4.6 },
  { id: 'veg-nira', category: '花菜・葉菜類', name: 'にら（葉・ゆで）', kcal100: 27, p100: 2.6, f100: 0.5, c100: 5.7 },
  { id: 'veg-carrot-boiled', category: '根菜類', name: 'にんじん（根・皮なし・ゆで）', kcal100: 28, p100: 0.7, f100: 0.1, c100: 8.5 },
  { id: 'veg-carrot-raw', category: '根菜類', name: 'にんじん（根・皮なし・生）', kcal100: 30, p100: 0.8, f100: 0.1, c100: 8.7 },
  { id: 'veg-garlic', category: 'ねぎ・香味野菜', name: 'にんにく（りん茎・生）', kcal100: 129, p100: 6.4, f100: 0.9, c100: 27.5 },

  // れ
  { id: 'veg-lettuce', category: '花菜・葉菜類', name: 'レタス（土耕栽培・結球葉・生）', kcal100: 11, p100: 0.6, f100: 0.1, c100: 2.8 },
  { id: 'veg-renkon', category: '根菜類', name: 'れんこん（根茎・ゆで）', kcal100: 66, p100: 1.3, f100: 0.1, c100: 16.1 }
];
