// 初期搭載する食事パターン（全6パターン A〜F）と定数定義
window.MEAL_APP_CONSTANTS = {
  STORAGE_KEY: 'meal_pattern_tracker_v1',
  MEAL_SLOTS: [
    { id: 'morning', label: '朝', icon: '🌅' },
    { id: 'lunch', label: '昼', icon: '☀️' },
    { id: 'snack', label: '間食 / 運動前', icon: '⚡' },
    { id: 'dinner', label: '夕', icon: '🌙' }
  ],
  STATUS_TYPES: {
    pending: { id: 'pending', label: '未食', badge: '未食' },
    done: { id: 'done', label: '達成', badge: '食べた' },
    partial: { id: 'partial', label: '一部・置換', badge: '一部/置換' },
    missed: { id: 'missed', label: '未達', badge: '未達' }
  },
  QUICK_MEMOS: [
    'ご飯150gにした',
    '塩麹鶏むね肉160gに置換',
    '半分だけ食べた',
    '別メニューに変更',
    '外食・コンビニ品に置換'
  ],
  ACTIVITY_LEVELS: [
    { value: 1.2, label: 'ほぼ座り仕事・運動なし (×1.2)' },
    { value: 1.375, label: '軽い活動・週1〜2回運動 (×1.375)' },
    { value: 1.55, label: '中程度の運動・筋トレ習慣 (×1.55)' },
    { value: 1.725, label: 'かなり活発・毎日運動 (×1.725)' }
  ],
  DEFAULT_PROFILE: {
    isConfigured: false,
    heightCm: 170,
    baseWeightKg: 65.0,
    age: 30,
    sex: 'male',
    activityFactor: 1.55,
    proteinPerKg: 1.8,
    fatPercent: 25,
    dailyCalorieDelta: -500,
    useLbmCalc: true
  }
};

window.DEFAULT_PATTERNS = [
  {
    id: 'pattern-ume-shiso',
    name: 'A: 前半・和風梅しそ',
    description: '約1,480kcal / P:94g / F:20g / C:229g',
    isDefault: true,
    items: [
      // 朝 (474 kcal, P:18.0, F:11.0, C:75.5)
      { id: 'p1-m1', slot: 'morning', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p1-m2', slot: 'morning', name: 'ゆで卵2個', kcal: 148, p: 12.5, f: 10.3, c: 0.4 },
      { id: 'p1-m3', slot: 'morning', name: 'レタス1/4玉（ポン酢）', kcal: 14, p: 0.5, f: 0.1, c: 2.1 },
      { id: 'p1-m4', slot: 'morning', name: 'マルチビタミン＆ミネラル', kcal: 0, p: 0.0, f: 0.0, c: 0.0 },
      // 昼 (482 kcal, P:38.0, F:2.3, C:76.5)
      { id: 'p1-l1', slot: 'lunch', name: 'ご飯200g（刻み海苔・梅干し）', kcal: 316, p: 5.3, f: 0.6, c: 73.7 },
      { id: 'p1-l2', slot: 'lunch', name: 'サラダチキン1.5P', kcal: 157, p: 32.2, f: 1.6, c: 0.8 },
      { id: 'p1-l3', slot: 'lunch', name: 'レタス1/4玉', kcal: 9, p: 0.5, f: 0.1, c: 2.0 },
      // 夕 (524 kcal, P:38.0, F:6.7, C:77.0)
      { id: 'p1-d1', slot: 'dinner', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p1-d2', slot: 'dinner', name: 'サラダチキン1.5P', kcal: 157, p: 32.2, f: 1.6, c: 0.8 },
      { id: 'p1-d3', slot: 'dinner', name: 'レンジ蒸し無限レタス1/2玉（鶏ガラ・ごま油小さじ1・おろしニンニク）', kcal: 55, p: 0.8, f: 4.5, c: 3.2 }
    ]
  },
  {
    id: 'pattern-spicy',
    name: 'B: 前半・スパイシー系',
    description: '約1,480kcal / P:94g / F:20g / C:229g',
    isDefault: true,
    items: [
      // 朝 (474 kcal, P:18.0, F:11.0, C:75.5)
      { id: 'p2-m1', slot: 'morning', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p2-m2', slot: 'morning', name: 'カレー風味潰しゆで卵2個', kcal: 153, p: 12.5, f: 10.3, c: 0.5 },
      { id: 'p2-m3', slot: 'morning', name: 'レタス1/4玉', kcal: 9, p: 0.5, f: 0.1, c: 2.0 },
      // 昼 (482 kcal, P:38.0, F:2.3, C:76.2)
      { id: 'p2-l1', slot: 'lunch', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p2-l2', slot: 'lunch', name: 'タンドリー/ハーブチキン1.5P', kcal: 161, p: 32.5, f: 1.6, c: 1.2 },
      { id: 'p2-l3', slot: 'lunch', name: 'レタス1/4玉', kcal: 9, p: 0.5, f: 0.1, c: 2.0 },
      // 夕 (524 kcal, P:38.0, F:6.7, C:77.3)
      { id: 'p2-d1', slot: 'dinner', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p2-d2', slot: 'dinner', name: 'タコライス風チキン1.5P＆細切りレタス1/2玉（サルサまたはケチャップ小さじ2＋タバスコ＋オリーブオイル小さじ1）', kcal: 212, p: 33.0, f: 6.1, c: 4.3 }
    ]
  },
  {
    id: 'pattern-soup-zosui',
    name: 'C: 前半・温活スープ＆雑炊系',
    description: '約1,480kcal / P:94g / F:20g / C:229g',
    isDefault: true,
    items: [
      // 朝 (474 kcal, P:18.0, F:11.0, C:75.6)
      { id: 'p3-m1', slot: 'morning', name: 'ご飯200g＆卵2個の和風卵雑炊', kcal: 465, p: 17.5, f: 10.9, c: 73.6 },
      { id: 'p3-m2', slot: 'morning', name: 'レタス1/4玉', kcal: 9, p: 0.5, f: 0.1, c: 2.0 },
      // 昼 (482 kcal, P:38.0, F:2.3, C:76.3)
      { id: 'p3-l1', slot: 'lunch', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p3-l2', slot: 'lunch', name: 'サラダチキン1.5P', kcal: 157, p: 32.5, f: 1.6, c: 0.8 },
      { id: 'p3-l3', slot: 'lunch', name: 'レタス1/4玉（ノンオイル青じそ）', kcal: 13, p: 0.5, f: 0.1, c: 2.5 },
      // 夕 (524 kcal, P:38.0, F:6.7, C:77.1)
      { id: 'p3-d1', slot: 'dinner', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p3-d2', slot: 'dinner', name: 'レタス1/2玉とチキン1.5Pのコンソメスープ（オリーブオイル小さじ1・黒コショウ）', kcal: 212, p: 33.0, f: 6.1, c: 4.1 }
    ]
  },
  {
    id: 'pattern-maintenance-1800',
    name: 'D: 後半・代謝維持（日替わり1,800kcal）',
    description: '約1,800kcal / P:120g / F:40g / C:230g',
    isDefault: true,
    items: [
      // 朝 (565 kcal, P:26.0, F:16.0, C:79.0)
      { id: 'p4-m1', slot: 'morning', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p4-m2', slot: 'morning', name: '卵2個', kcal: 148, p: 12.5, f: 10.3, c: 0.4 },
      { id: 'p4-m3', slot: 'morning', name: '納豆1パック', kcal: 96, p: 8.0, f: 5.0, c: 3.6 },
      { id: 'p4-m4', slot: 'morning', name: 'レタス1/4玉', kcal: 9, p: 0.5, f: 0.1, c: 2.0 },
      { id: 'p4-m5', slot: 'morning', name: 'マルチビタミン＆ミネラル', kcal: 0, p: 0.0, f: 0.0, c: 0.0 },
      // 昼 (570 kcal, P:32.0, F:14.0, C:76.5)
      { id: 'p4-l1', slot: 'lunch', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p4-l2', slot: 'lunch', name: '日替わり主菜（サバ水煮缶1缶／焼き鮭1切れ／牛赤身120g／マグロ赤身刺身／豚ヒレ120g）', kcal: 235, p: 25.0, f: 13.0, c: 0.5 },
      { id: 'p4-l3', slot: 'lunch', name: 'レタス・ブロッコリー・海藻', kcal: 23, p: 2.0, f: 0.4, c: 3.0 },
      // 間食 / 運動前 (100 kcal, P:20.0, F:0.0, C:5.0)
      { id: 'p4-s1', slot: 'snack', name: 'ザバス ミルクプロテイン脂肪0（またはプロテイン）1本', kcal: 100, p: 20.0, f: 0.0, c: 5.0 },
      // 夕 (565 kcal, P:42.0, F:10.0, C:69.5)
      { id: 'p4-d1', slot: 'dinner', name: 'ご飯200g（または150g）', kcal: 273, p: 4.4, f: 0.5, c: 63.8 },
      { id: 'p4-d2', slot: 'dinner', name: 'サラダチキン1.5〜2P（または塩麹漬け鶏むね肉150〜200g）', kcal: 215, p: 34.0, f: 5.5, c: 1.0 },
      { id: 'p4-d3', slot: 'dinner', name: 'レタス1/2玉', kcal: 18, p: 0.9, f: 0.2, c: 2.8 },
      { id: 'p4-d4', slot: 'dinner', name: '具だくさん味噌汁（わかめ・きのこ・豆腐）', kcal: 59, p: 2.7, f: 3.8, c: 1.9 }
    ]
  },
  {
    id: 'pattern-maintenance-e',
    name: 'E: 後半・代謝維持（鮭＆納豆・和食）',
    description: '約1,800kcal / P:120g / F:40g / C:230g',
    isDefault: true,
    items: [
      // 朝 (565 kcal, P:26.0, F:16.0, C:79.0)
      { id: 'p5-m1', slot: 'morning', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p5-m2', slot: 'morning', name: 'ゆで卵2個', kcal: 148, p: 12.5, f: 10.3, c: 0.4 },
      { id: 'p5-m3', slot: 'morning', name: '納豆1パック', kcal: 96, p: 8.0, f: 5.0, c: 3.6 },
      { id: 'p5-m4', slot: 'morning', name: 'レタス1/4玉', kcal: 9, p: 0.5, f: 0.1, c: 2.0 },
      { id: 'p5-m5', slot: 'morning', name: 'マルチビタミン＆ミネラル', kcal: 0, p: 0.0, f: 0.0, c: 0.0 },
      // 昼 (537 kcal, P:31.2, F:12.2, C:78.3)
      { id: 'p5-l1', slot: 'lunch', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p5-l2', slot: 'lunch', name: '焼き鮭1切れ（約100g）', kcal: 195, p: 22.3, f: 11.2, c: 0.1 },
      { id: 'p5-l3', slot: 'lunch', name: 'ブロッコリー100g', kcal: 30, p: 3.9, f: 0.4, c: 5.2 },
      // 間食 / 運動前 (149 kcal, P:20.8, F:0.3, C:17.0)
      { id: 'p5-s1', slot: 'snack', name: 'ザバス MILK PROTEIN 脂肪0 200ml', kcal: 107, p: 20.0, f: 0.0, c: 6.9 },
      { id: 'p5-s2', slot: 'snack', name: 'キウイ1個（またはみかん1個）', kcal: 42, p: 0.8, f: 0.3, c: 10.1 },
      // 夕 (540 kcal, P:42.8, F:10.8, C:62.5)
      { id: 'p5-d1', slot: 'dinner', name: 'ご飯150g', kcal: 234, p: 3.8, f: 0.5, c: 54.8 },
      { id: 'p5-d2', slot: 'dinner', name: 'サラダチキン1.4P（または鶏むね150g）', kcal: 147, p: 30.0, f: 1.6, c: 0.8 },
      { id: 'p5-d3', slot: 'dinner', name: '冷奴1パック（150g・ごま油少し＆ポン酢）', kcal: 110, p: 7.5, f: 8.2, c: 2.5 },
      { id: 'p5-d4', slot: 'dinner', name: 'わかめとえのきの味噌汁', kcal: 49, p: 1.5, f: 0.5, c: 4.4 }
    ]
  },
  {
    id: 'pattern-maintenance-f',
    name: 'F: 後半・代謝維持（豚ヒレ＆アボカド・洋風）',
    description: '約1,800kcal / P:120g / F:40g / C:230g',
    isDefault: true,
    items: [
      // 朝 (619 kcal, P:28.3, F:21.5, C:78.7)
      { id: 'p6-m1', slot: 'morning', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p6-m2', slot: 'morning', name: '目玉焼き2個（オイル少し）', kcal: 168, p: 12.5, f: 12.5, c: 0.4 },
      { id: 'p6-m3', slot: 'morning', name: 'ロースハム4枚（約60g）', kcal: 118, p: 9.9, f: 8.3, c: 0.8 },
      { id: 'p6-m4', slot: 'morning', name: 'レタス・ミニトマト4個', kcal: 21, p: 0.9, f: 0.1, c: 4.5 },
      { id: 'p6-m5', slot: 'morning', name: 'マルチビタミン＆ミネラル', kcal: 0, p: 0.0, f: 0.0, c: 0.0 },
      // 昼 (528 kcal, P:38.2, F:6.0, C:78.5)
      { id: 'p6-l1', slot: 'lunch', name: 'ご飯200g', kcal: 312, p: 5.0, f: 0.6, c: 73.0 },
      { id: 'p6-l2', slot: 'lunch', name: '豚ヒレ130gソテー（または鶏もも皮なし）', kcal: 191, p: 30.6, f: 5.1, c: 0.3 },
      { id: 'p6-l3', slot: 'lunch', name: '蒸しブロッコリー＆キャベツ', kcal: 25, p: 2.6, f: 0.3, c: 5.2 },
      // 間食 / 運動前 (140 kcal, P:20.0, F:0.0, C:15.4)
      { id: 'p6-s1', slot: 'snack', name: 'ザバス のむヨーグルト脂肪0（250g）', kcal: 140, p: 20.0, f: 0.0, c: 15.4 },
      // 夕 (519 kcal, P:38.9, F:12.6, C:64.2)
      { id: 'p6-d1', slot: 'dinner', name: 'ご飯140g', kcal: 218, p: 3.5, f: 0.4, c: 51.1 },
      { id: 'p6-d2', slot: 'dinner', name: 'ハーブ/タンドリーサラダチキン1.5P', kcal: 161, p: 32.5, f: 1.6, c: 1.2 },
      { id: 'p6-d3', slot: 'dinner', name: 'アボカド1/2個＆レタスサラダ', kcal: 118, p: 1.9, f: 10.4, c: 7.9 },
      { id: 'p6-d4', slot: 'dinner', name: '玉ねぎとわかめのコンソメスープ', kcal: 22, p: 1.0, f: 0.2, c: 4.0 }
    ]
  }
];
