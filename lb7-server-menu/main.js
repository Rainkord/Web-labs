const API_KEY = '$2a$10$BCux8FL9eREPKxBhbky5fOWoHJYsK2si595upZhTYRVDDTBEpFqTe';
const DISHES_URL = 'https://api.jsonbin.io/v3/b/6b0045e9ffd5d16053d11e88/latest';

let dishes = [];
let sortedDishes = [];

const categories = ['soup', 'main', 'salad', 'drink', 'dessert'];

const categoryTitles = {
  soup: 'Суп',
  main: 'Главное блюдо',
  salad: 'Салат/стартер',
  drink: 'Напиток',
  dessert: 'Десерт',
};

const emptyMessages = {
  soup: 'Блюдо не выбрано',
  main: 'Блюдо не выбрано',
  salad: 'Блюдо не выбрано',
  drink: 'Напиток не выбран',
  dessert: 'Десерт не выбран',
};

const categoryFilters = {
  soup: [
    { kind: 'fish', title: 'Рыбный' },
    { kind: 'meat', title: 'Мясной' },
    { kind: 'veg', title: 'Вегетарианский' },
  ],
  main: [
    { kind: 'fish', title: 'Рыбный' },
    { kind: 'meat', title: 'Мясной' },
    { kind: 'veg', title: 'Вегетарианский' },
  ],
  salad: [
    { kind: 'fish', title: 'Рыбный' },
    { kind: 'meat', title: 'Мясной' },
    { kind: 'veg', title: 'Вегетарианский' },
  ],
  drink: [
    { kind: 'cold', title: 'Холодный' },
    { kind: 'hot', title: 'Горячий' },
  ],
  dessert: [
    { kind: 'small', title: 'Маленькая порция' },
    { kind: 'medium', title: 'Средняя порция' },
    { kind: 'large', title: 'Большая порция' },
  ],
};

const selected = {
  soup: null,
  main: null,
  salad: null,
  drink: null,
  dessert: null,
};

const activeFilters = {
  soup: null,
  main: null,
  salad: null,
  drink: null,
  dessert: null,
};

async function loadDishes() {
  const response = await fetch(DISHES_URL, {
    headers: {
      'X-Master-Key': API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error('Не удалось загрузить меню');
  }

  const data = await response.json();
  return data.record;
}

async function init() {
  try {
    dishes = await loadDishes();
    sortedDishes = dishes.slice().sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    renderCombos();
    categories.forEach(renderFilters);
    categories.forEach(renderCategory);
    updateOrder();
  } catch (error) {
    showNotification('Не удалось загрузить меню. Обновите страницу.');
  }
}

const combos = [
  ['gazpacho', 'lasagna', 'caesar-chicken', 'orange-juice'],
  ['chicken-soup', 'chicken-cutlet', 'black-tea'],
  ['mushroom-soup', 'caprese', 'apple-juice'],
  ['fish-cutlet', 'tuna-salad', 'carrot-juice'],
  ['pizza-margherita', 'green-tea'],
];

function renderCombos() {
  const container = document.getElementById('combos');

  combos.forEach((keywords) => {
    const dishesHtml = keywords.map((keyword) => {
      const dish = dishes.find((item) => item.keyword === keyword);
      return `
        <div class="combo__dish">
          <img class="combo__img" src="${dish.image}" alt="${dish.name}">
          <p class="combo__caption">${dish.name}</p>
        </div>
      `;
    }).join('');

    container.insertAdjacentHTML('beforeend', `<div class="combo">${dishesHtml}</div>`);
  });

  const dessert = dishes.find((item) => item.keyword === 'cheesecake');

  container.insertAdjacentHTML('beforeend', `
    <div class="combo combo_dessert">
      <div class="combo__dish">
        <img class="combo__img" src="${dessert.image}" alt="${dessert.name}">
        <p class="combo__caption">Десерт</p>
        <p class="combo__note">Можно добавить к любому заказу</p>
      </div>
    </div>
  `);
}

function validateOrder() {
  const hasDishes = categories.some((category) => selected[category]);

  if (!hasDishes) {
    return 'Ничего не выбрано. Выберите блюда для заказа';
  }

  const hasSoup = Boolean(selected.soup);
  const hasMain = Boolean(selected.main);
  const hasSalad = Boolean(selected.salad);
  const hasDrink = Boolean(selected.drink);

  if (!hasMain && !hasSoup && !hasSalad) {
    return 'Выберите главное блюдо';
  }

  if (hasSoup && !hasMain && !hasSalad) {
    return 'Выберите главное блюдо/салат/стартер';
  }

  if (hasSalad && !hasSoup && !hasMain) {
    return 'Выберите суп или главное блюдо';
  }

  if (!hasDrink) {
    return 'Выберите напиток';
  }

  return null;
}

function showNotification(text) {
  const oldNotification = document.querySelector('.notification');

  if (oldNotification) {
    oldNotification.remove();
  }

  const notification = document.createElement('div');
  notification.className = 'notification';
  notification.innerHTML = `
    <div class="notification__box">
      <p class="notification__text"></p>
      <button class="notification__button" type="button">Окей 👌</button>
    </div>
  `;
  notification.querySelector('.notification__text').textContent = text;
  notification.querySelector('.notification__button').addEventListener('click', () => {
    notification.remove();
  });
  document.body.append(notification);
}

function renderFilters(category) {
  const container = document.querySelector(`.filters[data-category="${category}"]`);
  container.innerHTML = '';

  const allButton = document.createElement('button');
  allButton.className = 'filter';
  allButton.type = 'button';
  allButton.dataset.kind = 'all';
  allButton.textContent = 'Все';

  if (activeFilters[category] === null) {
    allButton.classList.add('filter_active');
  }

  container.append(allButton);

  categoryFilters[category].forEach((filter) => {
    const button = document.createElement('button');
    button.className = 'filter';
    button.type = 'button';
    button.dataset.kind = filter.kind;
    button.textContent = filter.title;

    if (activeFilters[category] === filter.kind) {
      button.classList.add('filter_active');
    }

    container.append(button);
  });
}

function renderCategory(category) {
  const container = document.querySelector(`.dishes[data-category="${category}"]`);
  container.innerHTML = '';

  const filtered = sortedDishes.filter((dish) => {
    return dish.category === category
      && (!activeFilters[category] || dish.kind === activeFilters[category]);
  });

  filtered.forEach((dish) => {
    container.insertAdjacentHTML('beforeend', `
      <div class="dish" data-dish="${dish.keyword}">
        <img src="${dish.image}" alt="${dish.name}">
        <p class="dish__price">${dish.price} ₽</p>
        <p class="dish__name">${dish.name}</p>
        <p class="dish__count">${dish.count}</p>
        <button class="dish__button" type="button">Добавить</button>
      </div>
    `);
  });
}

function updateOrder() {
  const order = document.getElementById('order');
  const totalBlock = document.getElementById('order-total');
  const total = document.getElementById('total');

  document.querySelectorAll('.dish').forEach((card) => {
    card.classList.remove('dish_selected');
  });

  categories.forEach((category) => {
    const dish = selected[category];
    const field = document.getElementById(`field-${category}`);

    if (dish) {
      field.value = dish.keyword;
      const card = document.querySelector(`.dish[data-dish="${dish.keyword}"]`);

      if (card) {
        card.classList.add('dish_selected');
      }
    } else {
      field.value = '';
    }
  });

  const hasDishes = categories.some((category) => selected[category]);

  if (!hasDishes) {
    order.innerHTML = '<p class="order__empty">Ничего не выбрано</p>';
    totalBlock.hidden = true;
    return;
  }

  let sum = 0;
  let html = '';

  categories.forEach((category) => {
    const dish = selected[category];
    html += `<p class="order__category">${categoryTitles[category]}</p>`;

    if (dish) {
      html += `<p class="order__dish">${dish.name} — ${dish.price} ₽</p>`;
      sum += dish.price;
    } else {
      html += `<p class="order__empty">${emptyMessages[category]}</p>`;
    }
  });

  order.innerHTML = html;
  total.textContent = sum;
  totalBlock.hidden = false;
}

document.addEventListener('click', (event) => {
  const filter = event.target.closest('.filter');

  if (filter) {
    const category = filter.parentElement.dataset.category;
    const isReset = filter.dataset.kind === 'all'
      || activeFilters[category] === filter.dataset.kind;
    activeFilters[category] = isReset ? null : filter.dataset.kind;
    renderFilters(category);
    renderCategory(category);
    updateOrder();
    return;
  }

  const button = event.target.closest('.dish__button');

  if (!button) {
    return;
  }

  const card = button.closest('.dish');
  const dish = dishes.find((item) => item.keyword === card.dataset.dish);

  selected[dish.category] = dish;
  updateOrder();
});

document.querySelector('.order__form').addEventListener('reset', () => {
  setTimeout(() => {
    categories.forEach((category) => {
      selected[category] = null;
    });
    updateOrder();
  }, 0);
});

document.querySelector('.order__form').addEventListener('submit', (event) => {
  const message = validateOrder();

  if (message) {
    event.preventDefault();
    showNotification(message);
  }
});

document.querySelector('.order__form button[type="submit"]').addEventListener('click', (event) => {
  const message = validateOrder();

  if (message) {
    event.preventDefault();
    showNotification(message);
  }
});

init();
