let dishes = [];
let sortedDishes = [];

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

async function init() {
  try {
    dishes = await loadDishes();
    sortedDishes = dishes.slice().sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    restoreOrder();
    renderCombos();
    categories.forEach(renderFilters);
    categories.forEach(renderCategory);
    updateOrder();
  } catch (error) {
    showNotification('Не удалось загрузить меню. Обновите страницу.');
  }
}

function restoreOrder() {
  const ids = getOrderIds();

  ids.forEach((id) => {
    const dish = dishes.find((item) => item.id === id);

    if (dish) {
      selected[dish.category] = dish;
    }
  });
}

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
  const chosen = categories
    .map((category) => selected[category])
    .filter(Boolean);

  document.querySelectorAll('.dish').forEach((card) => {
    card.classList.remove('dish_selected');
  });

  chosen.forEach((dish) => {
    const card = document.querySelector(`.dish[data-dish="${dish.keyword}"]`);

    if (card) {
      card.classList.add('dish_selected');
    }
  });

  const panel = document.getElementById('cart-panel');

  if (chosen.length === 0) {
    panel.hidden = true;
    saveOrderIds([]);
    return;
  }

  const total = chosen.reduce((sum, dish) => sum + dish.price, 0);
  document.getElementById('cart-total').textContent = total;
  panel.hidden = false;

  const link = document.getElementById('checkout-link');
  const isValid = validateSelection(selected) === null;

  if (isValid) {
    link.href = 'checkout.html';
    link.classList.remove('cart-panel__link_disabled');
    link.removeAttribute('aria-disabled');
  } else {
    link.removeAttribute('href');
    link.classList.add('cart-panel__link_disabled');
    link.setAttribute('aria-disabled', 'true');
  }

  saveOrderIds(chosen.map((dish) => dish.id));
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

init();
