let dishes = [];
let selected = {
  soup: null,
  main: null,
  salad: null,
  drink: null,
  dessert: null,
};

function restoreSelected() {
  categories.forEach((category) => {
    selected[category] = null;
  });

  getOrderIds().forEach((id) => {
    const dish = dishes.find((item) => item.id === id);

    if (dish) {
      selected[dish.category] = dish;
    }
  });
}

function getChosenDishes() {
  return categories
    .map((category) => selected[category])
    .filter(Boolean);
}

function renderItems() {
  const container = document.getElementById('checkout-items');
  const empty = document.getElementById('checkout-empty');
  const chosen = getChosenDishes();

  container.innerHTML = '';
  container.hidden = chosen.length === 0;
  empty.hidden = chosen.length > 0;

  chosen.forEach((dish) => {
    container.insertAdjacentHTML('beforeend', `
      <div class="dish">
        <img src="${dish.image}" alt="${dish.name}">
        <p class="dish__price">${dish.price} ₽</p>
        <p class="dish__name">${dish.name}</p>
        <p class="dish__count">${dish.count}</p>
        <button class="dish__button" type="button" data-remove="${dish.id}">Удалить</button>
      </div>
    `);
  });
}

function renderSummary() {
  const summary = document.getElementById('order-summary');
  const chosen = getChosenDishes();

  summary.innerHTML = categories.map((category) => {
    const dish = selected[category];
    const text = dish
      ? `${dish.name} — ${dish.price} ₽`
      : emptyMessages[category];

    return `
      <p class="order__category">${categoryTitles[category]}</p>
      <p class="order__dish">${text}</p>
    `;
  }).join('');

  const totalBlock = document.getElementById('checkout-total');

  if (chosen.length === 0) {
    totalBlock.hidden = true;
    return;
  }

  const total = chosen.reduce((sum, dish) => sum + dish.price, 0);
  document.getElementById('total').textContent = total;
  totalBlock.hidden = false;
}

function updateOrder() {
  saveOrderIds(getChosenDishes().map((dish) => dish.id));
  renderItems();
  renderSummary();
}

function updateTimeRequirement() {
  const form = document.getElementById('checkout-form');
  const isByTime = form.elements.delivery_type.value === 'by_time';
  form.elements.delivery_time.required = isByTime;
}

function validateDeliveryTime() {
  const form = document.getElementById('checkout-form');

  if (form.elements.delivery_type.value !== 'by_time') {
    return null;
  }

  const value = form.elements.delivery_time.value;

  if (!value) {
    return 'Укажите время доставки';
  }

  const [hours, minutes] = value.split(':').map(Number);
  const now = new Date();
  const deliveryMinutes = hours * 60 + minutes;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  if (deliveryMinutes < currentMinutes) {
    return 'Время доставки не может быть раньше текущего';
  }

  return null;
}

async function fetchOrdersState() {
  const response = await fetch(`${ORDERS_URL}/latest`, {
    headers: {
      'X-Master-Key': API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error('Не удалось получить заказы');
  }

  const data = await response.json();
  const record = data.record || {};

  return {
    orders: Array.isArray(record.orders) ? record.orders : [],
    next_id: record.next_id || 1,
  };
}

async function saveOrdersState(state) {
  const response = await fetch(ORDERS_URL, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Master-Key': API_KEY,
    },
    body: JSON.stringify(state),
  });

  if (!response.ok) {
    throw new Error('Не удалось сохранить заказ');
  }
}

async function sendOrder() {
  const form = document.getElementById('checkout-form');
  const state = await fetchOrdersState();

  if (state.orders.length >= 10) {
    throw new Error('Нельзя оформить больше 10 заказов');
  }

  const deliveryType = form.elements.delivery_type.value;
  const now = new Date().toISOString();
  const order = {
    id: state.next_id,
    full_name: form.elements.full_name.value.trim(),
    email: form.elements.email.value.trim(),
    subscribe: form.elements.subscribe.checked ? 1 : 0,
    phone: form.elements.phone.value.trim(),
    delivery_address: form.elements.delivery_address.value.trim(),
    delivery_type: deliveryType,
    delivery_time: deliveryType === 'by_time' ? form.elements.delivery_time.value : '',
    comment: form.elements.comment.value.trim(),
    soup_id: selected.soup ? selected.soup.id : null,
    main_course_id: selected.main ? selected.main.id : null,
    salad_id: selected.salad ? selected.salad.id : null,
    drink_id: selected.drink.id,
    dessert_id: selected.dessert ? selected.dessert.id : null,
    created_at: now,
    updated_at: now,
  };

  state.orders.push(order);
  state.next_id += 1;
  await saveOrdersState(state);
}

async function init() {
  try {
    dishes = await loadDishes();
    restoreSelected();
    updateOrder();
  } catch (error) {
    showNotification('Не удалось загрузить меню. Обновите страницу.');
  }
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove]');

  if (!button) {
    return;
  }

  const id = Number(button.dataset.remove);
  const dish = dishes.find((item) => item.id === id);

  if (dish) {
    selected[dish.category] = null;
    updateOrder();
  }
});

const checkoutForm = document.getElementById('checkout-form');

checkoutForm.addEventListener('change', (event) => {
  if (event.target.name === 'delivery_type') {
    updateTimeRequirement();
  }
});

checkoutForm.addEventListener('reset', () => {
  setTimeout(updateTimeRequirement);
});

checkoutForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const selectionError = validateSelection(selected);

  if (selectionError) {
    showNotification(selectionError);
    return;
  }

  const timeError = validateDeliveryTime();

  if (timeError) {
    showNotification(timeError);
    return;
  }

  const button = checkoutForm.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Отправка...';

  try {
    await sendOrder();
    clearOrderIds();
    selected = {
      soup: null,
      main: null,
      salad: null,
      drink: null,
      dessert: null,
    };
    renderItems();
    renderSummary();
    checkoutForm.reset();
    updateTimeRequirement();
    showNotification('Заказ успешно оформлен');
  } catch (error) {
    showNotification('Не удалось оформить заказ. Попробуйте ещё раз.');
  } finally {
    button.disabled = false;
    button.textContent = 'Отправить';
  }
});

init();
