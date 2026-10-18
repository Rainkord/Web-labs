const categories = ['soup', 'main', 'drink'];

const categoryTitles = {
  soup: 'Суп',
  main: 'Главное блюдо',
  drink: 'Напиток',
};

const emptyMessages = {
  soup: 'Блюдо не выбрано',
  main: 'Блюдо не выбрано',
  drink: 'Напиток не выбран',
};

const selected = {
  soup: null,
  main: null,
  drink: null,
};

const sortedDishes = dishes.slice().sort((a, b) => a.name.localeCompare(b.name, 'ru'));

function renderDishes() {
  sortedDishes.forEach((dish) => {
    const container = document.querySelector(`.dishes[data-category="${dish.category}"]`);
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
      card.classList.add('dish_selected');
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
    selected.soup = null;
    selected.main = null;
    selected.drink = null;
    updateOrder();
  }, 0);
});

renderDishes();
updateOrder();
