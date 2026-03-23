(function () {
  const categories = {
    lavash: { uz: 'Lavash', ru: 'Лаваш', en: 'Lavash', emoji: '🌯' },
    burger: { uz: 'Burger', ru: 'Бургер', en: 'Burger', emoji: '🍔' },
    drink: { uz: 'Ichimliklar', ru: 'Напитки', en: 'Drinks', emoji: '🥤' },
  };

  const adminConfig = {
    passwordHash: 'fbf4cad7e7cf4735618ff3bd214067c09c15c0f3414f71fd548ae29ffc2b4da2',
    passwordSalt: '346cf8fd9e09b9d082f2fb17f38f5dbc',
    passwordAlgo: 'PBKDF2-SHA256-150000',
  };

  const defaultCourierAccounts = [
    {
      id: 'courier-1',
      fullName: 'Ali Kuryer',
      username: 'kuryer1',
      phone: '+998901110001',
      passwordHash: '1b70f5083a7966a8cd7ddfb52f9191aa188961f46ab330a1fbf7385ee578f023',
      passwordSalt: '7757a8ed85bfd594807678fbef77d76b',
      passwordAlgo: 'PBKDF2-SHA256-150000',
      twoFactorEnabled: true,
      status: 'approved',
      createdAt: '2026-03-01T09:00:00.000Z',
      approvedAt: '2026-03-01T09:05:00.000Z',
      approvedBy: 'admin',
      source: 'seed',
    },
    {
      id: 'courier-2',
      fullName: 'Vali Kuryer',
      username: 'kuryer2',
      phone: '+998901110002',
      passwordHash: '63e5dcb98a710deae831df0c05d766dd259cccd4986a1893e1e2eaa8cb4ce659',
      passwordSalt: '7e9e0bd13fa86ea6690787c5f3533cf3',
      passwordAlgo: 'PBKDF2-SHA256-150000',
      twoFactorEnabled: false,
      status: 'approved',
      createdAt: '2026-03-01T09:00:00.000Z',
      approvedAt: '2026-03-01T09:05:00.000Z',
      approvedBy: 'admin',
      source: 'seed',
    },
    {
      id: 'courier-3',
      fullName: 'Sardor Kuryer',
      username: 'kuryer3',
      phone: '+998901110003',
      passwordHash: 'fa75f4e5df1277d9c798ee1cfab39f2f34d3d9a95058d6b1267e8109eb763744',
      passwordSalt: '03efacc364041f8dcf68d998220195dc',
      passwordAlgo: 'PBKDF2-SHA256-150000',
      twoFactorEnabled: false,
      status: 'approved',
      createdAt: '2026-03-01T09:00:00.000Z',
      approvedAt: '2026-03-01T09:05:00.000Z',
      approvedBy: 'admin',
      source: 'seed',
    },
    {
      id: 'courier-4',
      fullName: 'Jasur Kuryer',
      username: 'kuryer4',
      phone: '+998901110004',
      passwordHash: '5fc6fea486ceb4475b324e5330f9856fbe0d76de8518af93c8daaadf3895ba3e',
      passwordSalt: '55e5bad486c70dc5fa43d601ec8fb832',
      passwordAlgo: 'PBKDF2-SHA256-150000',
      twoFactorEnabled: true,
      status: 'approved',
      createdAt: '2026-03-01T09:00:00.000Z',
      approvedAt: '2026-03-01T09:05:00.000Z',
      approvedBy: 'admin',
      source: 'seed',
    },
  ];

  function buildMenu() {
    const menu = [];

    const lavashSizes = [
      ['Mini', 'Мини', 'Mini'],
      ['Standart', 'Стандарт', 'Standard'],
      ['Katta', 'Большой', 'Large'],
      ['Maxi', 'Макси', 'Maxi'],
      ['Combo', 'Комбо', 'Combo'],
      ['Chef', 'Шеф', 'Chef'],
    ];

    const lavashFillings = [
      ['Mol go‘shtli', 'С говядиной', 'Beef'],
      ['Tovuqli', 'С курицей', 'Chicken'],
      ['Pishloqli', 'С сыром', 'Cheese'],
      ['Achchiq', 'Острый', 'Spicy'],
      ['Qo‘zi go‘shtli', 'С бараниной', 'Lamb'],
      ['Mix', 'Микс', 'Mix'],
      ['Barbekyu', 'Барбекю', 'BBQ'],
      ['Sarimsoqli', 'С чесночным соусом', 'Garlic'],
      ['Double', 'Двойной', 'Double'],
      ['Fitnes', 'Фитнес', 'Fitness'],
      ['Supreme', 'Суприм', 'Supreme'],
    ];

    const burgerNames = [
      ['Classic', 'Классик', 'Classic'],
      ['Cheese', 'Чиз', 'Cheese'],
      ['Double', 'Дабл', 'Double'],
      ['Hot', 'Хот', 'Hot'],
      ['BBQ', 'Барбекю', 'BBQ'],
      ['Chicken', 'Чикен', 'Chicken'],
      ['Mexican', 'Мексиканский', 'Mexican'],
      ['Supreme', 'Суприм', 'Supreme'],
      ['Black', 'Блэк', 'Black'],
      ['Crunch', 'Кранч', 'Crunch'],
      ['Royal', 'Роял', 'Royal'],
    ];

    const burgerStyles = [
      ['Burger', 'бургер', 'burger'],
      ['Double Burger', 'дабл бургер', 'double burger'],
    ];

    const drinkNames = [
      ['Cola', 'Кола', 'Cola'],
      ['Fanta', 'Фанта', 'Fanta'],
      ['Sprite', 'Спрайт', 'Sprite'],
      ['Moxito', 'Мохито', 'Mojito'],
      ['Limonad', 'Лимонад', 'Lemonade'],
      ['Choy', 'Чай', 'Tea'],
      ['Qahva', 'Кофе', 'Coffee'],
      ['Americano', 'Американо', 'Americano'],
      ['Kapuchino', 'Капучино', 'Cappuccino'],
      ['Sharbat', 'Сок', 'Juice'],
      ['Ice Tea', 'Айс Ти', 'Ice Tea'],
    ];

    const drinkSizes = [
      ['0.3L', '0.3Л', '0.3L'],
      ['0.5L', '0.5Л', '0.5L'],
    ];

    let id = 1;

    lavashSizes.slice(0, 2).forEach((size, sizeIndex) => {
      lavashFillings.forEach((filling, index) => {
        menu.push({
          id: `meal-${id++}`,
          category: 'lavash',
          badge: index % 4 === 0 ? 'TOP' : index % 5 === 0 ? 'Aksiya' : 'Yangi',
          price: 26000 + index * 2500 + sizeIndex * 4000,
          emoji: categories.lavash.emoji,
          titles: {
            uz: `${size[0]} ${filling[0]} lavash`,
            ru: `${size[1]} лаваш ${filling[1].toLowerCase()}`,
            en: `${size[2]} ${filling[2]} lavash`,
          },
          descriptions: {
            uz: `${filling[0]} doner, yangi sabzavotlar, sous va yupqa lavash xamiridan tayyorlangan.`,
            ru: `${filling[1]} донер, свежие овощи, соус и тонкий лаваш.`,
            en: `Prepared with ${filling[2].toLowerCase()} doner, fresh vegetables, signature sauce and thin lavash bread.`,
          },
        });
      });
    });

    burgerStyles.forEach((style, styleIndex) => {
      burgerNames.forEach((burger, index) => {
        menu.push({
          id: `meal-${id++}`,
          category: 'burger',
          badge: index % 3 === 0 ? 'TOP' : index % 4 === 0 ? 'Combo' : 'Hot',
          price: 29000 + index * 3000 + styleIndex * 5000,
          emoji: categories.burger.emoji,
          titles: {
            uz: `${burger[0]} ${style[0]}`,
            ru: `${burger[1]} ${style[1]}`,
            en: `${burger[2]} ${style[2]}`,
          },
          descriptions: {
            uz: `Yumshoq bulochka, shirali kotlet, pishloq, sous va sabzavotlar bilan.`,
            ru: `Мягкая булочка, сочная котлета, сыр, соус и свежие овощи.`,
            en: `Soft bun, juicy patty, cheese, sauce and fresh vegetables.`,
          },
        });
      });
    });

    drinkSizes.forEach((size, sizeIndex) => {
      drinkNames.forEach((drink, index) => {
        menu.push({
          id: `meal-${id++}`,
          category: 'drink',
          badge: index % 3 === 0 ? 'Cold' : index % 4 === 0 ? 'Fresh' : 'Popular',
          price: 9000 + index * 1500 + sizeIndex * 2000,
          emoji: categories.drink.emoji,
          titles: {
            uz: `${drink[0]} ${size[0]}`,
            ru: `${drink[1]} ${size[1]}`,
            en: `${drink[2]} ${size[2]}`,
          },
          descriptions: {
            uz: `Sovutilgan va buyurtma uchun qulay qadoqdagi ichimlik.`,
            ru: `Охлажденный напиток в удобной упаковке для заказа.`,
            en: `Chilled drink in convenient takeaway packaging.`,
          },
        });
      });
    });

    return menu;
  }

  function buildPartners() {
    const sectors = ['Tech', 'Bank', 'Retail', 'Logistics', 'Medical', 'Edu', 'Travel', 'Media'];
    const cities = ['Tashkent', 'Samarkand', 'Bukhara', 'Andijan', 'Namangan', 'Fergana', 'Nukus', 'Khiva'];
    const brands = [
      'Nova', 'Alpha', 'Orbit', 'Vertex', 'Urban', 'Silk', 'Global', 'Prime', 'Humo', 'Asia',
      'Bright', 'Focus', 'Nexa', 'Grand', 'Smart', 'East', 'West', 'Delta', 'Optima', 'Mega'
    ];

    const partners = [];
    let id = 1;

    for (let cityIndex = 0; cityIndex < cities.length; cityIndex += 1) {
      for (let sectorIndex = 0; sectorIndex < sectors.length; sectorIndex += 1) {
        for (let brandIndex = 0; brandIndex < 2; brandIndex += 1) {
          const brand = brands[(cityIndex * 3 + sectorIndex + brandIndex) % brands.length];
          const city = cities[cityIndex];
          const sector = sectors[sectorIndex];
          const name = `${brand} ${sector} ${city}`;
          partners.push({
            id: `partner-${id++}`,
            name,
            initials: `${brand[0]}${sector[0]}`,
            sector,
            city,
          });
        }
      }
    }

    return partners.slice(0, 128);
  }

  window.AppData = {
    categories,
    adminConfig,
    defaultCourierAccounts,
    defaultMenu: buildMenu(),
    partners: buildPartners(),
  };
})();
