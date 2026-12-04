const API_KEY = '$2a$10$BCux8FL9eREPKxBhbky5fOWoHJYsK2si595upZhTYRVDDTBEpFqTe';
const DISHES_URL = 'https://api.jsonbin.io/v3/b/6b0045e9ffd5d16053d11e88/latest';
const ORDERS_URL = 'https://api.jsonbin.io/v3/b/6b004682ac6210605a9769ce';
const STORAGE_KEY = 'lunchboxOrder';

const categories = ['soup', 'main', 'salad', 'drink', 'dessert'];

const categoryTitles = {
  soup: 'Суп',
  main: 'Главное блюдо',
  salad: 'Салат/стартер',
  drink: 'Напиток',
  dessert: 'Десерт',
};

const emptyMessages = {
  soup: 'Не выбран',
  main: 'Не выбрано',
  salad: 'Не выбран',
  drink: 'Не выбран',
  dessert: 'Не выбран',
};

const combos = [
  ['gazpacho', 'lasagna', 'caesar-chicken', 'orange-juice'],
  ['chicken-soup', 'chicken-cutlet', 'black-tea'],
  ['mushroom-soup', 'caprese', 'apple-juice'],
  ['fish-cutlet', 'tuna-salad', 'carrot-juice'],
  ['pizza-margherita', 'green-tea'],
];

function getOrderIds() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(stored) ? stored : [];
  } catch (error) {
    return [];
  }
}

function saveOrderIds(ids) {
  if (ids.length === 0) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

function clearOrderIds() {
  localStorage.removeItem(STORAGE_KEY);
}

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

function validateSelection(selected) {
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

function showNotification(text, onClose) {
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

    if (onClose) {
      onClose();
    }
  });
  document.body.append(notification);
}
