import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";

const envFile = fs.readFileSync(new URL("../.env.local", import.meta.url), "utf-8");
const env = Object.fromEntries(
  envFile
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const ADMIN_EMAIL = process.env.SEED_EMAIL;
const ADMIN_PASSWORD = process.env.SEED_PASSWORD;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("SEED_EMAIL ve SEED_PASSWORD ortam değişkenlerini ayarlamanız gerekiyor.");
  process.exit(1);
}

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`;

const categories = [
  { key: "starters", name_tr: "Başlangıçlar", name_en: "Starters", name_ru: "Закуски", name_de: "Vorspeisen" },
  { key: "soups", name_tr: "Çorbalar", name_en: "Soups", name_ru: "Супы", name_de: "Suppen" },
  { key: "salads", name_tr: "Salatalar", name_en: "Salads", name_ru: "Салаты", name_de: "Salate" },
  { key: "mains", name_tr: "Ana Yemekler", name_en: "Main Courses", name_ru: "Основные блюда", name_de: "Hauptgerichte" },
  { key: "seafood", name_tr: "Deniz Ürünleri", name_en: "Seafood", name_ru: "Морепродукты", name_de: "Meeresfrüchte" },
  { key: "pizza_pasta", name_tr: "Pizza & Makarna", name_en: "Pizza & Pasta", name_ru: "Пицца и паста", name_de: "Pizza & Pasta" },
  { key: "desserts", name_tr: "Tatlılar", name_en: "Desserts", name_ru: "Десерты", name_de: "Desserts" },
  { key: "drinks", name_tr: "İçecekler", name_en: "Drinks", name_ru: "Напитки", name_de: "Getränke" },
];

const allergens = [
  { key: "gluten", name_tr: "Gluten", name_en: "Gluten", name_ru: "Глютен", name_de: "Gluten", color: "#f59e0b" },
  { key: "sut", name_tr: "Süt", name_en: "Dairy", name_ru: "Молочные продукты", name_de: "Milch", color: "#3b82f6" },
  { key: "yumurta", name_tr: "Yumurta", name_en: "Egg", name_ru: "Яйцо", name_de: "Ei", color: "#eab308" },
  { key: "kabuklu_yemis", name_tr: "Kabuklu Yemiş", name_en: "Tree Nuts", name_ru: "Орехи", name_de: "Schalenfrüchte", color: "#92400e" },
  { key: "yer_fistigi", name_tr: "Yer Fıstığı", name_en: "Peanut", name_ru: "Арахис", name_de: "Erdnuss", color: "#ea580c" },
  { key: "soya", name_tr: "Soya", name_en: "Soy", name_ru: "Соя", name_de: "Soja", color: "#16a34a" },
  { key: "balik", name_tr: "Balık", name_en: "Fish", name_ru: "Рыба", name_de: "Fisch", color: "#06b6d4" },
  { key: "kabuklu_deniz", name_tr: "Kabuklu Deniz Ürünleri", name_en: "Shellfish", name_ru: "Моллюски", name_de: "Schalentiere", color: "#dc2626" },
  { key: "susam", name_tr: "Susam", name_en: "Sesame", name_ru: "Кунжут", name_de: "Sesam", color: "#65a30d" },
  { key: "hardal", name_tr: "Hardal", name_en: "Mustard", name_ru: "Горчица", name_de: "Senf", color: "#ca8a04" },
  { key: "kereviz", name_tr: "Kereviz", name_en: "Celery", name_ru: "Сельдерей", name_de: "Sellerie", color: "#0d9488" },
  { key: "sulfitler", name_tr: "Sülfitler", name_en: "Sulphites", name_ru: "Сульфиты", name_de: "Sulfite", color: "#9333ea" },
  { key: "lupin", name_tr: "Lupin", name_en: "Lupin", name_ru: "Люпин", name_de: "Lupine", color: "#7c3aed" },
  { key: "laktoz", name_tr: "Laktoz", name_en: "Lactose", name_ru: "Лактоза", name_de: "Laktose", color: "#2563eb" },
];

const products = [
  // Starters
  {
    cat: "starters",
    name_tr: "Mercimek Çorbası",
    name_en: "Lentil Soup",
    name_ru: "Чечевичный суп",
    name_de: "Linsensuppe",
    description_tr: "Ev yapımı, tereyağlı ve nane esintili geleneksel lezzet.",
    description_en: "Homemade, buttery, with a hint of mint.",
    description_ru: "Домашний суп со сливочным маслом и мятой.",
    description_de: "Hausgemacht, mit Butter und einem Hauch Minze.",
    ingredients_tr: "Kırmızı mercimek, soğan, havuç, tereyağı, nane, tuz",
    ingredients_en: "Red lentils, onion, carrot, butter, mint, salt",
    ingredients_ru: "Красная чечевица, лук, морковь, сливочное масло, мята, соль",
    ingredients_de: "Rote Linsen, Zwiebel, Karotte, Butter, Minze, Salz",
    price: 120,
    image: img("photo-1547592166-23ac45744acd"),
    tags: ["vejetaryen", "populer"],
    allergens: ["sut"],
  },
  {
    cat: "starters",
    name_tr: "Akdeniz Salatası",
    name_en: "Mediterranean Salad",
    name_ru: "Средиземноморский салат",
    name_de: "Mediterraner Salat",
    description_tr: "Taze marul, domates, salatalık, zeytin ve beyaz peynir.",
    description_en: "Fresh lettuce, tomato, cucumber, olives and feta.",
    description_ru: "Свежий салат, помидоры, огурцы, оливки и брынза.",
    description_de: "Frischer Salat, Tomaten, Gurken, Oliven und Feta.",
    ingredients_tr: "Marul, domates, salatalık, zeytin, beyaz peynir, zeytinyağı",
    ingredients_en: "Lettuce, tomato, cucumber, olives, feta cheese, olive oil",
    ingredients_ru: "Салат, помидоры, огурцы, оливки, брынза, оливковое масло",
    ingredients_de: "Salat, Tomaten, Gurken, Oliven, Feta-Käse, Olivenöl",
    price: 145,
    image: img("photo-1512621776951-a57141f2eefd"),
    tags: ["vegan", "glutensiz"],
    allergens: ["sut"],
  },
  {
    cat: "starters",
    name_tr: "Kızarmış Patates",
    name_en: "Crispy Fries",
    name_ru: "Хрустящий картофель фри",
    name_de: "Knusprige Pommes",
    description_tr: "Çıtır çıtır, özel baharatlarla harmanlanmış.",
    description_en: "Crispy golden fries with house seasoning.",
    description_ru: "Хрустящий золотистый картофель фри с фирменными специями.",
    description_de: "Knusprige goldene Pommes mit Hausgewürzen.",
    ingredients_tr: "Patates, ayçiçek yağı, tuz, baharat karışımı",
    ingredients_en: "Potatoes, sunflower oil, salt, spice blend",
    ingredients_ru: "Картофель, подсолнечное масло, соль, смесь специй",
    ingredients_de: "Kartoffeln, Sonnenblumenöl, Salz, Gewürzmischung",
    price: 90,
    image: img("photo-1573080496219-bb080dd4f877"),
    tags: ["vegan"],
    allergens: [],
  },
  {
    cat: "starters",
    name_tr: "Tavuk Kanat",
    name_en: "Chicken Wings",
    name_ru: "Куриные крылышки",
    name_de: "Hühnerflügel",
    description_tr: "Acı sos ile servis edilen, fırında kızarmış kanat.",
    description_en: "Oven-roasted wings served with spicy sauce.",
    description_ru: "Крылышки, запечённые в духовке, подаются с острым соусом.",
    description_de: "Im Ofen gebackene Flügel, serviert mit scharfer Soße.",
    ingredients_tr: "Tavuk kanat, un, baharatlar, acı sos, hardal",
    ingredients_en: "Chicken wings, flour, spices, hot sauce, mustard",
    ingredients_ru: "Куриные крылышки, мука, специи, острый соус, горчица",
    ingredients_de: "Hühnerflügel, Mehl, Gewürze, scharfe Soße, Senf",
    price: 175,
    image: img("photo-1567620905732-2d1ec7ab7445"),
    tags: ["acili", "populer"],
    allergens: ["gluten", "hardal"],
  },
  // Main courses
  {
    cat: "mains",
    name_tr: "Izgara Antrikot",
    name_en: "Grilled Ribeye Steak",
    name_ru: "Стейк рибай на гриле",
    name_de: "Gegrilltes Ribeye-Steak",
    description_tr: "Közlenmiş sebze ve patates püresi eşliğinde.",
    description_en: "Served with grilled vegetables and mashed potatoes.",
    description_ru: "Подаётся с овощами на гриле и картофельным пюре.",
    description_de: "Serviert mit gegrilltem Gemüse und Kartoffelpüree.",
    ingredients_tr: "Dana antrikot, közlenmiş sebze, patates püresi, tereyağı",
    ingredients_en: "Beef ribeye, grilled vegetables, mashed potatoes, butter",
    ingredients_ru: "Говяжий рибай, овощи на гриле, картофельное пюре, сливочное масло",
    ingredients_de: "Rinder-Ribeye, gegrilltes Gemüse, Kartoffelpüree, Butter",
    price: 420,
    image: img("photo-1546833999-b9f581a1996d"),
    tags: ["populer"],
    allergens: ["sut"],
  },
  {
    cat: "mains",
    name_tr: "Fırında Somon",
    name_en: "Baked Salmon",
    name_ru: "Запечённый лосось",
    name_de: "Gebackener Lachs",
    description_tr: "Limon ve otlarla marine edilmiş, taze sebzelerle.",
    description_en: "Lemon and herb marinated, with fresh vegetables.",
    description_ru: "Маринован в лимоне и травах, подаётся со свежими овощами.",
    description_de: "Mit Zitrone und Kräutern mariniert, mit frischem Gemüse.",
    ingredients_tr: "Somon fileto, limon, zeytinyağı, taze otlar, mevsim sebzeleri",
    ingredients_en: "Salmon fillet, lemon, olive oil, fresh herbs, seasonal vegetables",
    ingredients_ru: "Филе лосося, лимон, оливковое масло, свежие травы, сезонные овощи",
    ingredients_de: "Lachsfilet, Zitrone, Olivenöl, frische Kräuter, saisonales Gemüse",
    price: 380,
    image: img("photo-1519708227418-c8fd9a32b7a2"),
    tags: ["glutensiz", "yeni"],
    allergens: ["balik"],
  },
  {
    cat: "mains",
    name_tr: "Klasik Burger",
    name_en: "Classic Burger",
    name_ru: "Классический бургер",
    name_de: "Klassischer Burger",
    description_tr: "Dana köfte, cheddar peyniri, özel sos ve patates kızartması ile.",
    description_en: "Beef patty, cheddar, house sauce, served with fries.",
    description_ru: "Говяжья котлета, чеддер, фирменный соус, подаётся с картофелем фри.",
    description_de: "Rinderpatty, Cheddar, Hausoße, serviert mit Pommes.",
    ingredients_tr: "Dana köfte, burger ekmeği, cheddar peyniri, marul, domates, özel sos",
    ingredients_en: "Beef patty, burger bun, cheddar cheese, lettuce, tomato, house sauce",
    ingredients_ru: "Говяжья котлета, булочка, сыр чеддер, салат, помидор, фирменный соус",
    ingredients_de: "Rinderpatty, Burgerbrötchen, Cheddar-Käse, Salat, Tomate, Hausoße",
    price: 260,
    image: img("photo-1568901346375-23c9450c58cd"),
    tags: ["populer"],
    allergens: ["gluten", "sut", "hardal"],
  },
  {
    cat: "mains",
    name_tr: "Sebzeli Wok",
    name_en: "Vegetable Wok",
    name_ru: "Овощной вок",
    name_de: "Gemüse-Wok",
    description_tr: "Mevsim sebzeleri ile wok'ta hazırlanan hafif bir seçenek.",
    description_en: "Seasonal vegetables stir-fried, a lighter choice.",
    description_ru: "Сезонные овощи, обжаренные во воке — лёгкий вариант.",
    description_de: "Saisonales Gemüse im Wok gebraten — eine leichte Wahl.",
    ingredients_tr: "Brokoli, havuç, biber, soya sosu, susam yağı",
    ingredients_en: "Broccoli, carrot, bell pepper, soy sauce, sesame oil",
    ingredients_ru: "Брокколи, морковь, перец, соевый соус, кунжутное масло",
    ingredients_de: "Brokkoli, Karotte, Paprika, Sojasoße, Sesamöl",
    price: 220,
    image: img("photo-1512058564366-18510be2db19"),
    tags: ["vegan", "glutensiz"],
    allergens: ["soya", "susam"],
  },
  // Pizza & Pasta
  {
    cat: "pizza_pasta",
    name_tr: "Margherita Pizza",
    name_en: "Margherita Pizza",
    name_ru: "Пицца Маргарита",
    name_de: "Pizza Margherita",
    description_tr: "Taze mozzarella, fesleğen ve domates sos ile.",
    description_en: "Fresh mozzarella, basil and tomato sauce.",
    description_ru: "Свежая моцарелла, базилик и томатный соус.",
    description_de: "Frischer Mozzarella, Basilikum und Tomatensoße.",
    ingredients_tr: "Pizza hamuru, domates sosu, mozzarella, fesleğen",
    ingredients_en: "Pizza dough, tomato sauce, mozzarella, basil",
    ingredients_ru: "Тесто для пиццы, томатный соус, моцарелла, базилик",
    ingredients_de: "Pizzateig, Tomatensoße, Mozzarella, Basilikum",
    price: 240,
    image: img("photo-1548365328-9f547fb0953b"),
    tags: ["vejetaryen", "populer"],
    allergens: ["gluten", "sut"],
  },
  {
    cat: "pizza_pasta",
    name_tr: "Acılı Sucuklu Pizza",
    name_en: "Spicy Sausage Pizza",
    name_ru: "Острая пицца с колбасой",
    name_de: "Scharfe Wurstpizza",
    description_tr: "Sucuk, biber ve mozzarella ile bol malzemeli.",
    description_en: "Loaded with sausage, peppers and mozzarella.",
    description_ru: "Обильно с колбасой, перцем и моцареллой.",
    description_de: "Reichlich belegt mit Wurst, Paprika und Mozzarella.",
    ingredients_tr: "Pizza hamuru, sucuk, acı biber, mozzarella, domates sosu",
    ingredients_en: "Pizza dough, sausage, chili pepper, mozzarella, tomato sauce",
    ingredients_ru: "Тесто для пиццы, колбаса, острый перец, моцарелла, томатный соус",
    ingredients_de: "Pizzateig, Wurst, Chilischote, Mozzarella, Tomatensoße",
    price: 275,
    image: img("photo-1628840042765-356cda07504e"),
    tags: ["acili"],
    allergens: ["gluten", "sut"],
  },
  {
    cat: "pizza_pasta",
    name_tr: "Fettuccine Alfredo",
    name_en: "Fettuccine Alfredo",
    name_ru: "Феттучини Альфредо",
    name_de: "Fettuccine Alfredo",
    description_tr: "Kremalı beyaz sos, parmesan ve taze karabiber.",
    description_en: "Creamy white sauce, parmesan and cracked pepper.",
    description_ru: "Сливочный белый соус, пармезан и свежемолотый перец.",
    description_de: "Cremige weiße Soße, Parmesan und frisch gemahlener Pfeffer.",
    ingredients_tr: "Fettuccine makarna, krema, tereyağı, parmesan peyniri, karabiber",
    ingredients_en: "Fettuccine pasta, cream, butter, parmesan cheese, black pepper",
    ingredients_ru: "Паста феттучини, сливки, сливочное масло, пармезан, чёрный перец",
    ingredients_de: "Fettuccine-Nudeln, Sahne, Butter, Parmesan, schwarzer Pfeffer",
    price: 235,
    image: img("photo-1551183053-bf91a1d81141"),
    tags: ["vejetaryen"],
    allergens: ["gluten", "sut", "yumurta"],
  },
  // Desserts
  {
    cat: "desserts",
    name_tr: "Çikolatalı Sufle",
    name_en: "Chocolate Souffle",
    name_ru: "Шоколадное суфле",
    name_de: "Schokoladensoufflé",
    description_tr: "Sıcak servis edilen, akışkan çikolatalı iç harç.",
    description_en: "Served warm with a molten chocolate center.",
    description_ru: "Подаётся тёплым с жидкой шоколадной начинкой.",
    description_de: "Warm serviert mit flüssigem Schokoladenkern.",
    ingredients_tr: "Bitter çikolata, yumurta, tereyağı, un, şeker",
    ingredients_en: "Dark chocolate, eggs, butter, flour, sugar",
    ingredients_ru: "Тёмный шоколад, яйца, сливочное масло, мука, сахар",
    ingredients_de: "Zartbitterschokolade, Eier, Butter, Mehl, Zucker",
    price: 150,
    image: img("photo-1578985545062-69928b1d9587"),
    tags: ["populer", "yeni"],
    allergens: ["gluten", "sut", "yumurta"],
  },
  {
    cat: "desserts",
    name_tr: "Dondurma Topu",
    name_en: "Ice Cream Scoop",
    name_ru: "Шарик мороженого",
    name_de: "Eiskugel",
    description_tr: "Vanilya, çikolata ve çilek aromalı ev yapımı dondurma.",
    description_en: "Homemade vanilla, chocolate and strawberry ice cream.",
    description_ru: "Домашнее мороженое со вкусом ванили, шоколада и клубники.",
    description_de: "Hausgemachtes Eis mit Vanille, Schokolade und Erdbeere.",
    ingredients_tr: "Süt, krema, şeker, vanilya, kakao, çilek",
    ingredients_en: "Milk, cream, sugar, vanilla, cocoa, strawberry",
    ingredients_ru: "Молоко, сливки, сахар, ваниль, какао, клубника",
    ingredients_de: "Milch, Sahne, Zucker, Vanille, Kakao, Erdbeere",
    price: 110,
    image: img("photo-1497034825429-c343d7c6a68f"),
    tags: ["vejetaryen"],
    allergens: ["sut", "yumurta"],
  },
  {
    cat: "desserts",
    name_tr: "Cheesecake",
    name_en: "Cheesecake",
    name_ru: "Чизкейк",
    name_de: "Käsekuchen",
    description_tr: "Kırmızı meyve sosu ile klasik New York usulü.",
    description_en: "Classic New York style with berry compote.",
    description_ru: "Классический нью-йоркский чизкейк с ягодным соусом.",
    description_de: "Klassischer New-York-Style mit Beerensoße.",
    ingredients_tr: "Krem peynir, bisküvi, tereyağı, yumurta, kırmızı meyve sosu",
    ingredients_en: "Cream cheese, biscuit base, butter, eggs, berry compote",
    ingredients_ru: "Сливочный сыр, бисквитная основа, сливочное масло, яйца, ягодный соус",
    ingredients_de: "Frischkäse, Keksboden, Butter, Eier, Beerensoße",
    price: 165,
    image: img("photo-1533134242443-d4fd215305ad"),
    tags: [],
    allergens: ["gluten", "sut", "yumurta"],
  },
  // Drinks
  {
    cat: "drinks",
    name_tr: "Türk Kahvesi",
    name_en: "Turkish Coffee",
    name_ru: "Турецкий кофе",
    name_de: "Türkischer Kaffee",
    description_tr: "Geleneksel usulde, lokum eşliğinde.",
    description_en: "Traditionally brewed, served with Turkish delight.",
    description_ru: "Заварен по традиционному рецепту, подаётся с рахат-лукумом.",
    description_de: "Traditionell gebrüht, serviert mit türkischem Honig.",
    ingredients_tr: "Türk kahvesi çekirdeği, su, şeker (isteğe bağlı)",
    ingredients_en: "Turkish coffee grounds, water, sugar (optional)",
    ingredients_ru: "Молотый турецкий кофе, вода, сахар (по желанию)",
    ingredients_de: "Türkisches Kaffeepulver, Wasser, Zucker (optional)",
    price: 70,
    image: img("photo-1509042239860-f550ce710b93"),
    tags: ["populer"],
    allergens: [],
  },
  {
    cat: "drinks",
    name_tr: "Taze Sıkılmış Portakal Suyu",
    name_en: "Fresh Orange Juice",
    name_ru: "Свежевыжатый апельсиновый сок",
    name_de: "Frisch gepresster Orangensaft",
    description_tr: "Günlük taze sıkılan, katkısız portakal suyu.",
    description_en: "Freshly squeezed daily, no additives.",
    description_ru: "Отжимается ежедневно, без добавок.",
    description_de: "Täglich frisch gepresst, ohne Zusätze.",
    ingredients_tr: "%100 portakal",
    ingredients_en: "100% orange",
    ingredients_ru: "100% апельсин",
    ingredients_de: "100% Orange",
    price: 85,
    image: img("photo-1613478223719-2ab802602423"),
    tags: ["vegan", "glutensiz"],
    allergens: [],
  },
  {
    cat: "drinks",
    name_tr: "Ev Yapımı Limonata",
    name_en: "Homemade Lemonade",
    name_ru: "Домашний лимонад",
    name_de: "Hausgemachte Limonade",
    description_tr: "Nane yapraklarıyla serinletici bir seçenek.",
    description_en: "Refreshing, garnished with fresh mint leaves.",
    description_ru: "Освежающий напиток со свежими листьями мяты.",
    description_de: "Erfrischend, garniert mit frischen Minzblättern.",
    ingredients_tr: "Limon, su, şeker, taze nane",
    ingredients_en: "Lemon, water, sugar, fresh mint",
    ingredients_ru: "Лимон, вода, сахар, свежая мята",
    ingredients_de: "Zitrone, Wasser, Zucker, frische Minze",
    price: 80,
    image: img("photo-1523371054106-bbf80586c38c"),
    tags: ["vegan", "yeni"],
    allergens: [],
  },
  {
    cat: "drinks",
    name_tr: "Ayran",
    name_en: "Ayran (Yogurt Drink)",
    name_ru: "Айран",
    name_de: "Ayran (Joghurtgetränk)",
    description_tr: "Geleneksel, ferahlatıcı yoğurt içeceği.",
    description_en: "Traditional, refreshing yogurt drink.",
    description_ru: "Традиционный освежающий напиток из йогурта.",
    description_de: "Traditionelles, erfrischendes Joghurtgetränk.",
    ingredients_tr: "Yoğurt, su, tuz",
    ingredients_en: "Yogurt, water, salt",
    ingredients_ru: "Йогурт, вода, соль",
    ingredients_de: "Joghurt, Wasser, Salz",
    price: 60,
    image: img("photo-1571212515416-fef01fc43637"),
    tags: ["vejetaryen", "glutensiz"],
    allergens: ["sut", "laktoz"],
  },
  // Soups
  {
    cat: "soups",
    name_tr: "Ezogelin Çorbası",
    name_en: "Ezogelin Soup",
    name_ru: "Суп Эзогелин",
    name_de: "Ezogelin-Suppe",
    description_tr: "Kırmızı mercimek, bulgur ve nane ile hazırlanan baharatlı çorba.",
    description_en: "Spiced soup made with red lentils, bulgur and mint.",
    description_ru: "Острый суп из красной чечевицы, булгура и мяты.",
    description_de: "Würzige Suppe mit roten Linsen, Bulgur und Minze.",
    ingredients_tr: "Kırmızı mercimek, bulgur, pirinç, soğan, salça, nane",
    ingredients_en: "Red lentils, bulgur, rice, onion, tomato paste, mint",
    ingredients_ru: "Красная чечевица, булгур, рис, лук, томатная паста, мята",
    ingredients_de: "Rote Linsen, Bulgur, Reis, Zwiebel, Tomatenmark, Minze",
    price: 110,
    image: img("photo-1585032226651-759b368d7246"),
    tags: ["vejetaryen"],
    allergens: ["gluten"],
  },
  {
    cat: "soups",
    name_tr: "Domates Çorbası",
    name_en: "Tomato Soup",
    name_ru: "Томатный суп",
    name_de: "Tomatensuppe",
    description_tr: "Kremalı, taze fesleğenli klasik domates çorbası.",
    description_en: "Creamy classic tomato soup with fresh basil.",
    description_ru: "Сливочный классический томатный суп со свежим базиликом.",
    description_de: "Cremige klassische Tomatensuppe mit frischem Basilikum.",
    ingredients_tr: "Domates, krema, tereyağı, soğan, fesleğen",
    ingredients_en: "Tomato, cream, butter, onion, basil",
    ingredients_ru: "Помидоры, сливки, сливочное масло, лук, базилик",
    ingredients_de: "Tomaten, Sahne, Butter, Zwiebel, Basilikum",
    price: 105,
    image: img("photo-1592415486689-125cbbfcbee2"),
    tags: ["vejetaryen", "glutensiz"],
    allergens: ["sut", "laktoz"],
  },
  // Salads
  {
    cat: "salads",
    name_tr: "Sezar Salata",
    name_en: "Caesar Salad",
    name_ru: "Салат Цезарь",
    name_de: "Caesar-Salat",
    description_tr: "Izgara tavuk, kruton ve parmesan ile klasik sezar.",
    description_en: "Classic Caesar with grilled chicken, croutons and parmesan.",
    description_ru: "Классический Цезарь с курицей-гриль, крутонами и пармезаном.",
    description_de: "Klassischer Caesar mit gegrilltem Hähnchen, Croutons und Parmesan.",
    ingredients_tr: "Marul, ızgara tavuk, kruton, parmesan, sezar sos, yumurta",
    ingredients_en: "Lettuce, grilled chicken, croutons, parmesan, Caesar dressing, egg",
    ingredients_ru: "Салат, курица-гриль, крутоны, пармезан, соус Цезарь, яйцо",
    ingredients_de: "Salat, gegrilltes Hähnchen, Croutons, Parmesan, Caesar-Dressing, Ei",
    price: 175,
    image: img("photo-1550304943-4f24f54ddde9"),
    tags: ["populer"],
    allergens: ["gluten", "sut", "yumurta"],
  },
  {
    cat: "salads",
    name_tr: "Roka Salatası",
    name_en: "Arugula Salad",
    name_ru: "Салат с рукколой",
    name_de: "Rucola-Salat",
    description_tr: "Roka, ceviz ve parmesan ile hafif bir seçenek.",
    description_en: "A light choice with arugula, walnuts and parmesan.",
    description_ru: "Лёгкий вариант с рукколой, грецкими орехами и пармезаном.",
    description_de: "Eine leichte Wahl mit Rucola, Walnüssen und Parmesan.",
    ingredients_tr: "Roka, ceviz, parmesan, nar ekşisi, zeytinyağı",
    ingredients_en: "Arugula, walnuts, parmesan, pomegranate molasses, olive oil",
    ingredients_ru: "Руккола, грецкие орехи, пармезан, гранатовый соус, оливковое масло",
    ingredients_de: "Rucola, Walnüsse, Parmesan, Granatapfelsirup, Olivenöl",
    price: 150,
    image: img("photo-1512852939750-1305098529bf"),
    tags: ["vejetaryen", "glutensiz"],
    allergens: ["kabuklu_yemis", "sut", "laktoz"],
  },
  // Main courses (extra)
  {
    cat: "mains",
    name_tr: "Tavuk Şiş",
    name_en: "Chicken Skewers",
    name_ru: "Куриный шашлык",
    name_de: "Hähnchenspieße",
    description_tr: "Marine edilmiş, ızgarada pişirilmiş tavuk şiş.",
    description_en: "Marinated chicken skewers, grilled to perfection.",
    description_ru: "Маринованный куриный шашлык, приготовленный на гриле.",
    description_de: "Marinierte Hähnchenspieße, perfekt gegrillt.",
    ingredients_tr: "Tavuk göğsü, biber, soğan, baharatlar",
    ingredients_en: "Chicken breast, peppers, onion, spices",
    ingredients_ru: "Куриная грудка, перец, лук, специи",
    ingredients_de: "Hähnchenbrust, Paprika, Zwiebel, Gewürze",
    price: 245,
    image: img("photo-1600891964092-4316c288032e"),
    tags: ["glutensiz", "populer"],
    allergens: [],
  },
  // Seafood
  {
    cat: "seafood",
    name_tr: "Karides Güveç",
    name_en: "Shrimp Casserole",
    name_ru: "Креветки в горшочке",
    name_de: "Garnelen-Topf",
    description_tr: "Domates sos ve kaşar peyniri ile güveçte pişen karides.",
    description_en: "Shrimp baked in tomato sauce with melted cheese.",
    description_ru: "Креветки, запечённые в томатном соусе с расплавленным сыром.",
    description_de: "Garnelen, gebacken in Tomatensoße mit geschmolzenem Käse.",
    ingredients_tr: "Karides, domates sos, kaşar peyniri, sarımsak, tereyağı",
    ingredients_en: "Shrimp, tomato sauce, cheese, garlic, butter",
    ingredients_ru: "Креветки, томатный соус, сыр, чеснок, сливочное масло",
    ingredients_de: "Garnelen, Tomatensoße, Käse, Knoblauch, Butter",
    price: 340,
    image: img("photo-1565680018434-b513d5e5fd47"),
    tags: ["glutensiz", "yeni"],
    allergens: ["kabuklu_deniz", "sut", "laktoz"],
  },
  {
    cat: "seafood",
    name_tr: "Kalamar Tava",
    name_en: "Fried Calamari",
    name_ru: "Жареные кальмары",
    name_de: "Gebratener Tintenfisch",
    description_tr: "Çıtır kalamar halkaları, tartar sos ile.",
    description_en: "Crispy calamari rings served with tartar sauce.",
    description_ru: "Хрустящие кольца кальмара с соусом тартар.",
    description_de: "Knusprige Tintenfischringe mit Tatarsoße.",
    ingredients_tr: "Kalamar, un, yumurta, tartar sos",
    ingredients_en: "Calamari, flour, egg, tartar sauce",
    ingredients_ru: "Кальмары, мука, яйцо, соус тартар",
    ingredients_de: "Tintenfisch, Mehl, Ei, Tatarsoße",
    price: 285,
    image: img("photo-1599487488170-d11ec9c172f0"),
    tags: ["populer"],
    allergens: ["kabuklu_deniz", "gluten", "yumurta"],
  },
  // Pizza & Pasta (extra)
  {
    cat: "pizza_pasta",
    name_tr: "Quattro Formaggi Pizza",
    name_en: "Quattro Formaggi Pizza",
    name_ru: "Пицца Кватро Формаджи",
    name_de: "Pizza Quattro Formaggi",
    description_tr: "Dört çeşit peynirin buluştuğu zengin lezzet.",
    description_en: "A rich blend of four kinds of cheese.",
    description_ru: "Насыщенное сочетание четырёх видов сыра.",
    description_de: "Eine reichhaltige Mischung aus vier Käsesorten.",
    ingredients_tr: "Pizza hamuru, mozzarella, gorgonzola, parmesan, kaşar",
    ingredients_en: "Pizza dough, mozzarella, gorgonzola, parmesan, cheddar",
    ingredients_ru: "Тесто для пиццы, моцарелла, горгонзола, пармезан, чеддер",
    ingredients_de: "Pizzateig, Mozzarella, Gorgonzola, Parmesan, Cheddar",
    price: 260,
    image: img("photo-1571407970349-bc81e7e96d47"),
    tags: ["vejetaryen", "populer"],
    allergens: ["gluten", "sut", "laktoz"],
  },
  // Desserts (extra)
  {
    cat: "desserts",
    name_tr: "Baklava",
    name_en: "Baklava",
    name_ru: "Пахлава",
    name_de: "Baklava",
    description_tr: "Cevizli, şerbetli geleneksel Türk tatlısı.",
    description_en: "Traditional Turkish pastry with walnuts and syrup.",
    description_ru: "Традиционная турецкая выпечка с грецкими орехами и сиропом.",
    description_de: "Traditionelles türkisches Gebäck mit Walnüssen und Sirup.",
    ingredients_tr: "Yufka, ceviz, tereyağı, şeker şerbeti",
    ingredients_en: "Phyllo dough, walnuts, butter, sugar syrup",
    ingredients_ru: "Тесто фило, грецкие орехи, сливочное масло, сахарный сироп",
    ingredients_de: "Filoteig, Walnüsse, Butter, Zuckersirup",
    price: 140,
    image: img("photo-1519676867240-f03562e64548"),
    tags: ["populer"],
    allergens: ["gluten", "kabuklu_yemis", "sut", "laktoz"],
  },
];

async function main() {
  const destructive = process.env.ALLOW_DESTRUCTIVE_SEED === "true";
  if (!destructive) {
    console.error(
      "Bu script mevcut tüm ürünleri siler ve yeniden oluşturur. Yanlışlıkla production verisini " +
        "silmemek için ALLOW_DESTRUCTIVE_SEED=true ortam değişkeni olmadan çalışmaz.\n" +
        "Örnek: ALLOW_DESTRUCTIVE_SEED=true node scripts/seed.mjs",
    );
    process.exit(1);
  }

  console.log("Signing in as", ADMIN_EMAIL);
  const { error: authError } = await supabase.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });
  if (authError) {
    console.error("Auth failed:", authError.message);
    process.exit(1);
  }

  const { data: restaurant, error: restaurantError } = await supabase
    .from("restaurants")
    .select("id")
    .eq("slug", "lezzet-sofrasi")
    .maybeSingle();
  if (restaurantError || !restaurant) {
    console.error("Restaurant 'lezzet-sofrasi' not found. Run migration_multi_tenant.sql first.");
    process.exit(1);
  }
  const restaurantId = restaurant.id;

  console.log("Updating settings...");
  await supabase
    .from("settings")
    .update({
      name: "Lezzet Sofrası",
      cover_image_url: img("photo-1517248135467-4c7edcad34c4"),
      currency: "TRY",
      default_language: "tr",
    })
    .eq("restaurant_id", restaurantId);

  console.log("Seeding allergens (preserving existing)...");
  const { data: existingAllergens } = await supabase.from("allergens").select("*").eq("restaurant_id", restaurantId);
  const allergenIdByKey = {};
  for (const existing of existingAllergens ?? []) {
    const match = allergens.find((a) => a.name_tr === existing.name.tr);
    if (match) allergenIdByKey[match.key] = existing.id;
  }
  let allergenSort = existingAllergens?.length ?? 0;
  for (const a of allergens) {
    if (allergenIdByKey[a.key]) continue;
    const { data, error } = await supabase
      .from("allergens")
      .insert({
        name: { tr: a.name_tr, en: a.name_en, ru: a.name_ru, de: a.name_de },
        color: a.color,
        sort_order: allergenSort++,
        restaurant_id: restaurantId,
      })
      .select()
      .single();
    if (error) {
      console.error("Allergen insert failed:", a.name_tr, error.message);
      continue;
    }
    allergenIdByKey[a.key] = data.id;
    console.log("  +", a.name_tr);
  }

  console.log("Ensuring categories exist (not deleting existing ones)...");
  const { data: existingCategories } = await supabase.from("categories").select("*").eq("restaurant_id", restaurantId);
  const catIdByKey = {};
  for (const existing of existingCategories ?? []) {
    const match = categories.find((c) => c.name_tr === existing.name.tr);
    if (match) catIdByKey[match.key] = existing.id;
  }
  let catSort = existingCategories?.length ?? 0;
  for (const c of categories) {
    if (catIdByKey[c.key]) continue;
    const { data, error } = await supabase
      .from("categories")
      .insert({
        name: { tr: c.name_tr, en: c.name_en, ru: c.name_ru, de: c.name_de },
        sort_order: catSort++,
        restaurant_id: restaurantId,
      })
      .select()
      .single();
    if (error) {
      console.error("Category insert failed:", c.name_tr, error.message);
      continue;
    }
    catIdByKey[c.key] = data.id;
    console.log("  +", c.name_tr);
  }

  console.log("Replacing demo products with fully localized data...");
  await supabase.from("products").delete().eq("restaurant_id", restaurantId);

  let sort = {};
  for (const p of products) {
    const categoryId = catIdByKey[p.cat];
    const order = sort[p.cat] ?? 0;
    sort[p.cat] = order + 1;
    const allergenIds = p.allergens.map((key) => allergenIdByKey[key]).filter(Boolean);
    const { error } = await supabase.from("products").insert({
      category_id: categoryId,
      name: { tr: p.name_tr, en: p.name_en, ru: p.name_ru, de: p.name_de },
      description: { tr: p.description_tr, en: p.description_en, ru: p.description_ru, de: p.description_de },
      ingredients: { tr: p.ingredients_tr, en: p.ingredients_en, ru: p.ingredients_ru, de: p.ingredients_de },
      price: p.price,
      image_url: p.image,
      tags: p.tags,
      allergen_ids: allergenIds,
      sort_order: order,
      restaurant_id: restaurantId,
    });
    if (error) {
      console.error("Product insert failed:", p.name_tr, error.message);
    } else {
      console.log("  +", p.name_tr);
    }
  }

  console.log("Done.");
  process.exit(0);
}

main();
