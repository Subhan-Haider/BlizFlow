// Carts are temporary and scoped to the active window and workspace.
const openCarts = new Map();

function cashier(card, bar) {
  const workspace = sessionInfo.id;
  const cart = openCarts.get(workspace) || new Map();
  const products = records('Inventory');
  const inventory = new Map(products.map(p => [p.sku, p]));
  action(bar, '+ product', () => editRecord('Inventory'));
  card.classList.add('cashier-layout')
  const counter=add(card,'div','')
  add(counter,'h2','Product catalog')
  add(counter, 'p', 'Record cash already received. No card is charged. Carts last until this window closes.');
  const scan = add(counter, 'input', '');
  scan.placeholder = 'Scan SKU or find product';
  scan.setAttribute('aria-label', 'Scan SKU or find product');
  const message = add(counter, 'p', '');
  message.setAttribute('role', 'status');
  const basket = add(card, 'section', '');
  const catalog = add(counter, 'section', '');
  basket.className='sale-basket';

  function summary(items) {
    if (inventory.size !== products.length) throw Error('Resolve duplicate SKUs before selling.');
    const first = items.values().next().value;
    if (!first || items.size > 20) throw Error('Choose between 1 and 20 products.');
    const lines = [], stockMoves = [];
    for (const [sku, { product, quantity }] of items) {
      const p = inventory.get(sku);
      if (!p || p.id !== product.id || p.amount !== product.amount || p.currency !== product.currency || p.title !== product.title)
        throw Error('Product changed. Remove it and add it again.');
      if (p.currency !== first.product.currency) throw Error('Use a separate cart for each currency.');
      if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > p.stock)
        throw Error(p.title + ' has ' + p.stock + ' units available.');
      lines.push({ description: p.title, price: p.amount, quantity });
      stockMoves.push({ sku, quantity });
    }
    const totals = calculateInvoice(lines, 0, 0);
    if (!totals) throw Error('Check prices and quantities.');
    return { ...totals, lines, stockMoves, currency: first.product.currency };
  }

  function checkout(product) {
    if (!db.business) return $('#business').click();
    const saleId = crypto.randomUUID();
    const fields = [['client', 'Customer', [...new Set(['Walk-in', ...db.clients])]]];
    if (product) fields.unshift(['quantity', 'Quantity available: ' + product.stock, 'number', 1]);
    const title = product ? product.title + ' · ' + money(product) : money(summary(cart));
    edit('Cash received · ' + title, fields, ({ client, quantity }) => {
      if (sessionInfo.id !== workspace || products !== records('Inventory') || db.invoices.some(i => i.saleId === saleId))
        return alert('Sale changed or already recorded. Check Invoices before continuing.');
      const items = product ? new Map([[product.sku, { product, quantity: Number(quantity) }]]) : cart;
      let sale;
      try { sale = summary(items); } catch (error) { return alert(error.message); }
      const bill = invoice({ ...sale, saleId, client, paid: true, due: today(),
        description: sale.lines.map(l => l.description).join(', ') });
      const Inventory = products.map(p => items.has(p.sku) ? { ...p, stock: p.stock - items.get(p.sku).quantity } : p);
      openCarts.delete(workspace);
      if (!save({ ...db, Inventory, invoices: [bill, ...db.invoices] })) {
        if (cart.size) openCarts.set(workspace, cart);
        return false;
      }
      return true;
    });
  }

  function change(product, step) {
    const quantity = (cart.get(product.sku)?.quantity || 0) + step;
    if (step > 0) {
      try { summary(new Map(cart).set(product.sku, { product, quantity })); }
      catch (error) { message.textContent = error.message; scan.select(); return; }
    }
    if (quantity > 0) cart.set(product.sku, { product, quantity });
    else cart.delete(product.sku);
    refreshCart();
  }

  function refreshCart() {
    if (cart.size) openCarts.set(workspace, cart);
    else openCarts.delete(workspace);
    scan.value = '';
    message.textContent = '';
    drawCart();
    drawProducts();
    scan.focus();
  }

  function drawCart() {
    basket.replaceChildren();
    if (!cart.size){
      add(basket,'h2','Cart')
      emptyModule(basket,'shopping-cart','Cart is empty','Scan a SKU or select Add to start a sale.')
      return
    }
    const row = add(basket, 'div', '');
    row.className = 'bar';
    add(row, 'h2', 'Cart');
    try {
      const sale = summary(cart);
      action(row, 'Record cash · ' + money(sale), () => checkout(), true);
    } catch (error) { message.textContent = error.message; }
    action(row, 'Clear cart', () => { cart.clear(); refreshCart(); });
    list(basket, ['Item', 'Qty', 'Unit price'], [...cart.values()].map(item =>
      [item, [item.product.title, item.quantity, money(item.product)]]), (cell, { product, quantity }) => {
      action(cell, '−', () => change(product, -1)).title = 'Decrease quantity';
      action(cell, '+', () => change(product, 1)).title = 'Increase quantity';
      action(cell, 'Remove', () => change(product, -quantity));
    });
  }

  function drawProducts() {
    catalog.replaceChildren();
    if (inventory.size !== products.length) {
      message.textContent = 'Resolve duplicate SKUs in Inventory before selling.';
      return;
    }
    const term = scan.value.trim().toLowerCase();
    const matches = products.filter(p => (p.sku + ' ' + p.title).toLowerCase().includes(term));
    if (matches.length > 50) add(catalog, 'p', 'Showing the first 50 matches. Refine your search for more.');
    list(catalog, ['Product', 'SKU', 'Stock', 'Price'], matches.slice(0, 50).map(p =>
      [p, [p.title, p.sku, p.stock, money(p)]]), (cell, product) => {
      action(cell, 'Add', () => change(product, 1)).disabled = product.stock < 1;
      if (!cart.size && product.stock > 0) action(cell, 'Sell', () => checkout(product), true);
    });
  }
  scan.oninput = drawProducts;
  scan.onkeydown = event => {
    if (event.key !== 'Enter' || event.repeat || inventory.size !== products.length) return;
    event.preventDefault();
    const p = inventory.get(scan.value.trim());
    if (p) change(p, 1);
    else { message.textContent = 'No exact SKU match.'; scan.select(); }
  };
  drawCart();
  drawProducts();
  scan.focus();
}
