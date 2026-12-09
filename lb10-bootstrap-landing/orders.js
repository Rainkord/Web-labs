let orders = [];
let dishes = [];
let nextId = 1;

const categoryIds = {
  soup: 'soup_id',
  main: 'main_course_id',
  salad: 'salad_id',
  drink: 'drink_id',
  dessert: 'dessert_id',
};

const modal = document.getElementById('modal');
const modalContent = document.getElementById('modal-content');
const ordersBody = document.getElementById('orders-body');
const ordersWrap = document.getElementById('orders-wrap');
const ordersMessage = document.getElementById('orders-message');

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

async function fetchState() {
  const response = await fetch(`${ORDERS_URL}/latest`, {
    headers: {
      'X-Master-Key': API_KEY,
    },
  });

  if (!response.ok) {
    throw new Error('Не удалось загрузить заказы');
  }

  const data = await response.json();
  return {
    orders: Array.isArray(data.record.orders) ? data.record.orders : [],
    next_id: data.record.next_id ?? 1,
  };
}

async function putState(newOrders, newNextId) {
  const response = await fetch(ORDERS_URL, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'X-Master-Key': API_KEY,
    },
    body: JSON.stringify({
      orders: newOrders,
      next_id: newNextId,
    }),
  });

  if (!response.ok) {
    throw new Error('Не удалось сохранить заказы');
  }
}

function getSortedOrders() {
  return [...orders].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return date.toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).replace(',', '');
}

function getDish(category, id) {
  return dishes.find((dish) => dish.id === Number(id) && dish.category === category) || null;
}

function getOrderItems(order) {
  return categories.map((category) => ({
    category,
    dish: getDish(category, order[categoryIds[category]]),
  }));
}

function getOrderTotal(order) {
  return getOrderItems(order).reduce((sum, item) => sum + (item.dish ? item.dish.price : 0), 0);
}

function getDeliveryText(order) {
  if (order.delivery_type === 'by_time' && order.delivery_time) {
    return order.delivery_time;
  }

  return 'Как можно скорее (с 7:00 до 23:00)';
}

function getDeliveryTypeText(order) {
  return order.delivery_type === 'by_time' ? 'К указанному времени' : 'Как можно скорее';
}

function renderOrders() {
  const sortedOrders = getSortedOrders();

  if (sortedOrders.length === 0) {
    ordersMessage.textContent = 'Заказы не найдены.';
    ordersMessage.hidden = false;
    ordersWrap.hidden = true;
    ordersBody.innerHTML = '';
    return;
  }

  ordersMessage.hidden = true;
  ordersWrap.hidden = false;

  ordersBody.innerHTML = sortedOrders.map((order, index) => {
    const composition = getOrderItems(order)
      .filter((item) => item.dish)
      .map((item) => item.dish.name)
      .join(', ');
    const total = getOrderTotal(order);

    return `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHtml(formatDate(order.created_at))}</td>
        <td class="orders__composition">${escapeHtml(composition || 'Ничего не выбрано')}</td>
        <td>${total} ₽</td>
        <td>${escapeHtml(getDeliveryText(order))}</td>
        <td>
          <div class="orders__actions">
            <button class="order-action" type="button" data-action="view" data-id="${escapeHtml(order.id)}">Подробнее</button>
            <button class="order-action" type="button" data-action="edit" data-id="${escapeHtml(order.id)}">Редактирование</button>
            <button class="order-action" type="button" data-action="delete" data-id="${escapeHtml(order.id)}">Удаление</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function openModal(html) {
  modalContent.innerHTML = html;
  modal.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.hidden = true;
  modalContent.innerHTML = '';
  document.body.style.overflow = '';
}

function openView(order, number) {
  const items = getOrderItems(order);
  const total = getOrderTotal(order);

  openModal(`
    <h2 class="modal__title">Просмотр заказа</h2>
    <dl class="modal__info">
      <dt>Номер заказа</dt>
      <dd>${number}</dd>
      <dt>Дата оформления</dt>
      <dd>${escapeHtml(formatDate(order.created_at))}</dd>
      <dt>Доставка</dt>
      <dd>${escapeHtml(getDeliveryTypeText(order))}</dd>
      <dt>Имя получателя</dt>
      <dd>${escapeHtml(order.full_name)}</dd>
      <dt>Адрес доставки</dt>
      <dd>${escapeHtml(order.delivery_address)}</dd>
      <dt>Время доставки</dt>
      <dd>${escapeHtml(getDeliveryText(order))}</dd>
      <dt>Телефон</dt>
      <dd>${escapeHtml(order.phone)}</dd>
      <dt>Email</dt>
      <dd>${escapeHtml(order.email)}</dd>
      <dt>Комментарий</dt>
      <dd>${escapeHtml(order.comment || '—')}</dd>
    </dl>
    <h3 class="modal__section-title">Состав заказа</h3>
    ${items.map((item) => `
      <div class="modal__order-row">
        <span>${categoryTitles[item.category]}</span>
        <span>${item.dish ? `${escapeHtml(item.dish.name)} — ${item.dish.price} ₽` : emptyMessages[item.category]}</span>
      </div>
    `).join('')}
    <p class="modal__order-total">Стоимость: <strong>${total} ₽</strong></p>
    <div class="modal__actions">
      <button class="modal__button modal__button_primary" id="view-ok" type="button">Ок</button>
    </div>
  `);

  document.getElementById('view-ok').addEventListener('click', closeModal);
}

function openEdit(order) {
  const items = getOrderItems(order);
  const total = getOrderTotal(order);
  const isByTime = order.delivery_type === 'by_time';

  openModal(`
    <h2 class="modal__title">Редактирование заказа</h2>
    <form class="modal__form" id="edit-form">
      <div class="modal__field">
        <label for="edit-full-name">Имя</label>
        <input id="edit-full-name" name="full_name" type="text" value="${escapeHtml(order.full_name)}" required>
      </div>
      <div class="modal__field">
        <label for="edit-phone">Телефон</label>
        <input id="edit-phone" name="phone" type="tel" value="${escapeHtml(order.phone)}" required>
      </div>
      <div class="modal__field">
        <label for="edit-email">Email</label>
        <input id="edit-email" name="email" type="email" value="${escapeHtml(order.email)}" required>
      </div>
      <div class="modal__field">
        <label for="edit-address">Адрес доставки</label>
        <input id="edit-address" name="delivery_address" type="text" value="${escapeHtml(order.delivery_address)}" required>
      </div>
      <div class="modal__field modal__field_full">
        <label>Тип доставки</label>
        <div class="modal__radio">
          <label><input name="delivery_type" type="radio" value="now" ${!isByTime ? 'checked' : ''}> Как можно скорее</label>
          <label><input name="delivery_type" type="radio" value="by_time" ${isByTime ? 'checked' : ''}> К указанному времени</label>
        </div>
      </div>
      <div class="modal__field">
        <label for="edit-time">Время</label>
        <input id="edit-time" name="delivery_time" type="time" min="07:00" max="23:00" step="300" value="${escapeHtml(order.delivery_time)}" ${isByTime ? 'required' : ''}>
      </div>
      <div class="modal__field modal__field_full">
        <label for="edit-comment">Комментарий</label>
        <textarea id="edit-comment" name="comment" rows="3">${escapeHtml(order.comment)}</textarea>
      </div>
      <div class="modal__field modal__field_full">
        <h3 class="modal__section-title">Состав заказа</h3>
        ${items.map((item) => `
          <div class="modal__order-row">
            <span>${categoryTitles[item.category]}</span>
            <span>${item.dish ? `${escapeHtml(item.dish.name)} — ${item.dish.price} ₽` : emptyMessages[item.category]}</span>
          </div>
        `).join('')}
        <p class="modal__order-total">Стоимость: <strong>${total} ₽</strong></p>
      </div>
      <div class="modal__actions modal__field_full">
        <button class="modal__button" id="edit-cancel" type="button">Отмена</button>
        <button class="modal__button modal__button_primary" type="submit">Сохранить</button>
      </div>
    </form>
  `);

  const form = document.getElementById('edit-form');
  const timeInput = form.elements.delivery_time;

  form.querySelectorAll('input[name="delivery_type"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      timeInput.required = form.elements.delivery_type.value === 'by_time';
    });
  });

  document.getElementById('edit-cancel').addEventListener('click', closeModal);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const deliveryType = form.elements.delivery_type.value;
    const deliveryTime = deliveryType === 'by_time' ? form.elements.delivery_time.value : '';

    if (deliveryType === 'by_time' && !deliveryTime) {
      timeInput.reportValidity();
      return;
    }

    try {
      const state = await fetchState();
      const storedOrder = state.orders.find((item) => String(item.id) === String(order.id));

      if (!storedOrder) {
        throw new Error('Заказ не найден');
      }

      storedOrder.full_name = form.elements.full_name.value.trim();
      storedOrder.email = form.elements.email.value.trim();
      storedOrder.phone = form.elements.phone.value.trim();
      storedOrder.delivery_address = form.elements.delivery_address.value.trim();
      storedOrder.delivery_type = deliveryType;
      storedOrder.delivery_time = deliveryTime;
      storedOrder.comment = form.elements.comment.value.trim();
      storedOrder.updated_at = new Date().toISOString();

      await putState(state.orders, state.next_id);
      orders = state.orders;
      closeModal();
      renderOrders();
      showNotification('Заказ успешно изменён');
    } catch (error) {
      showNotification('Не удалось изменить заказ. Попробуйте ещё раз.');
    }
  });
}

function openDelete(order) {
  openModal(`
    <h2 class="modal__title">Удаление заказа</h2>
    <p>Вы уверены, что хотите удалить заказ?</p>
    <div class="modal__actions">
      <button class="modal__button" id="delete-cancel" type="button">Отмена</button>
      <button class="modal__button modal__button_primary" id="delete-confirm" type="button">Да</button>
    </div>
  `);

  document.getElementById('delete-cancel').addEventListener('click', closeModal);

  document.getElementById('delete-confirm').addEventListener('click', async () => {
    try {
      const state = await fetchState();
      const newOrders = state.orders.filter((item) => String(item.id) !== String(order.id));
      await putState(newOrders, state.next_id);
      orders = newOrders;
      closeModal();
      renderOrders();
      showNotification('Заказ успешно удалён');
    } catch (error) {
      showNotification('Не удалось удалить заказ. Попробуйте ещё раз.');
    }
  });
}

ordersBody.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');

  if (!button) {
    return;
  }

  const sortedOrders = getSortedOrders();
  const index = sortedOrders.findIndex((item) => String(item.id) === button.dataset.id);
  const order = sortedOrders[index];

  if (!order) {
    return;
  }

  if (button.dataset.action === 'view') {
    openView(order, index + 1);
  }

  if (button.dataset.action === 'edit') {
    openEdit(order);
  }

  if (button.dataset.action === 'delete') {
    openDelete(order);
  }
});

document.getElementById('modal-close').addEventListener('click', closeModal);

modal.addEventListener('click', (event) => {
  if (event.target === modal) {
    closeModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !modal.hidden) {
    closeModal();
  }
});

async function init() {
  try {
    const [loadedDishes, state] = await Promise.all([loadDishes(), fetchState()]);
    dishes = loadedDishes;
    orders = state.orders;
    nextId = state.next_id;
    renderOrders();
  } catch (error) {
    ordersMessage.textContent = 'Не удалось загрузить заказы. Обновите страницу.';
    ordersMessage.hidden = false;
    ordersWrap.hidden = true;
  }
}

init();
