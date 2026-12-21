import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

jest.setTimeout(60000);

jest.mock('@capacitor/share', () => ({ Share: { share: jest.fn() } }));
jest.mock('./context/AuthContext', () => ({ useAuth: () => ({ logout: jest.fn(), user: { id: 1 } }) }));

const mockApi = { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() };
jest.mock('./utils/api', () => ({ __esModule: true, default: mockApi }));

global.IS_REACT_ACT_ENVIRONMENT = true;
global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };

const branches = [{ id: 1, name: 'Main Branch', is_main: 1, is_active: 1, sales_count: 0, sales_total: 0, employee_count: 0 },
                  { id: 2, name: 'Thika', is_main: 0, is_active: 1, sales_count: 0, sales_total: 0, employee_count: 0 }];
const products = [
  { id: 10, name: 'Sugar 1kg', sku: 'S1', selling_price: 200, cost_price: 150, unit: 'kg', stock: 18, track_stock: 1, low_stock: false },
  { id: 11, name: 'Flour 2kg', sku: 'F2', selling_price: 160, cost_price: 120, unit: 'pcs', stock: 0, track_stock: 1, low_stock: true },
];
const report = {
  period: 'month', start_date: '2026-10-19', end_date: '2026-11-18',
  summary: { sales_count: 2, gross_sales: 1000, discounts: 0, tax: 0, revenue: 1000, average_sale: 500, cogs: 700, gross_profit: 300, gross_margin: 30, other_income: 0, expenses: 100, salaries: 50, net_profit: 150 },
  by_day: [{ date: '2026-11-18', count: 2, revenue: 1000 }], top_products: [{ name: 'Sugar 1kg', quantity: 5, revenue: 1000, profit: 300 }],
  by_branch: [], by_employee: [], by_method: [{ method: 'cash', money_in: 1000, money_out: 0 }],
  inventory: { product_count: 2, cost_value: 100, retail_value: 150, low_stock: [{ id: 11, name: 'Flour 2kg', stock: 0, reorder_level: 5 }] },
  receivables: 0, payables: 0,
};
const animals = [
  { id: 1, tag_id: 'C1', name: 'Daisy', breed: 'Friesian', species: 'cattle', purpose: 'dairy', quantity: 1, is_flock: 0, status: 'active', stats: { avg_daily_yield: 14, total_milk_30d: 400, eggs_30d: 0, avg_daily_eggs: 0 } },
  { id: 2, tag_id: 'G1', name: 'Nanny', breed: 'Saanen', species: 'goat', purpose: 'dairy', quantity: 1, is_flock: 0, status: 'active', stats: { avg_daily_yield: 3, total_milk_30d: 90, eggs_30d: 0, avg_daily_eggs: 0 } },
  { id: 3, tag_id: 'F1', name: 'Layers A', breed: 'Kenbro', species: 'poultry', purpose: 'eggs', quantity: 200, is_flock: 1, status: 'active', stats: { avg_daily_yield: 0, total_milk_30d: 0, eggs_30d: 4500, avg_daily_eggs: 150 } },
];

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.get.mockImplementation(async (url) => {
    const d = (data) => ({ data });
    if (url === '/business') return d({ businesses: [{ id: 1, name: 'Duka Test', type: 'Retail' }] });
    if (url.endsWith('/branches')) return d({ branches });
    if (url.endsWith('/products')) return d({ products });
    if (url.endsWith('/customers')) return d({ customers: [] });
    if (url.endsWith('/employees')) return d({ employees: [] });
    if (url.endsWith('/sales')) return d({ sales: [] });
    if (url.endsWith('/reports')) return d(report);
    if (url.endsWith('/payments')) return d({ payments: [], totals: [] });
    if (url.endsWith('/suppliers') || url.endsWith('/purchases')) return d({ suppliers: [], purchases: [] });
    if (url === '/dairy/animals') return d({ animals });
    if (url === '/dairy/overview') return d({ by_species: [{ species: 'cattle', head: 1 }, { species: 'goat', head: 1 }, { species: 'poultry', head: 200 }], milk_30d: 490, eggs_30d: 4500, mortality_30d: 3 });
    return d({});
  });
});

const mount = async (ui) => {
  const el = document.createElement('div');
  document.body.appendChild(el);
  const root = createRoot(el);
  await act(async () => {
    root.render(ui);
    await Promise.resolve();
  });
  return { el, unmount: async () => {
    await act(async () => { root.unmount(); });
  } };
};
const click = async (node) => {
  await act(async () => {
    node.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await Promise.resolve();
  });
};
const byText = (el, selector, text) => [...el.querySelectorAll(selector)].find((n) => n.textContent.includes(text));

test('workspace opens, shows all tabs, and checkout posts a sale', async () => {
  const BusinessWorkspace = require('./components/business/pos/BusinessWorkspace').default;
  const { el, unmount } = await mount(
    <MemoryRouter initialEntries={['/business/1']}><Routes><Route path="/business/:id" element={<BusinessWorkspace />} /></Routes></MemoryRouter>
  );
  for (const t of ['Sell', 'Inventory', 'Customers', 'Suppliers', 'Employees', 'Payments', 'Reports', 'Branches', 'Expenses', 'Staff']) {
    expect(byText(el, '.pos-tab', t)).toBeTruthy();
  }
  expect(el.textContent).toContain('Duka Test');
  const sugar = byText(el, '.product-tile', 'Sugar 1kg');
  expect(sugar).toBeTruthy();
  expect(byText(el, '.product-tile', 'Flour 2kg').disabled).toBe(true); // out of stock

  mockApi.post.mockResolvedValue({ data: { success: true, sale: {
    id: 5, receipt_no: 'R00005', status: 'completed', branch_name: 'Main Branch', created_at: '2026-11-18 10:00:00', total: 400, amount_paid: 400, balance: 0, change: 0, discount: 0, tax: 0, payment_method: 'cash',
    items: [{ id: 1, name: 'Sugar 1kg', quantity: 2, unit_price: 200, line_total: 400 }] } } });
  await click(sugar); await click(sugar);
  expect(el.textContent).toContain('Charge');
  await click(byText(el, 'button', 'Charge'));
  expect(mockApi.post).toHaveBeenCalledWith('/business/1/sales', expect.objectContaining({
    branch_id: 1, payment_method: 'cash', items: [{ product_id: 10, quantity: 2, unit_price: 200 }] }));
  expect(document.body.textContent).toContain('R00005');

  // switch to other tabs without crashing
  for (const t of ['Inventory', 'Customers', 'Suppliers', 'Employees', 'Payments', 'Reports', 'Branches']) {
    await click(byText(el, '.pos-tab', t));
  }
  expect(el.textContent).toContain('Add branch');
  await click(byText(el, '.pos-tab', 'Reports'));
  expect(el.textContent).toContain('Best sellers');
  expect(el.textContent).toContain('Needs restocking');
  await unmount();
});

test('livestock list shows all species with the right actions', async () => {
  const AnimalList = require('./components/dairy/AnimalList').default;
  const { el, unmount } = await mount(<MemoryRouter><AnimalList /></MemoryRouter>);
  expect(el.textContent).toContain('My Livestock');
  expect(el.textContent).toContain('Daisy');
  expect(el.textContent).toContain('Nanny');
  expect(el.textContent).toContain('Layers A');
  expect(el.textContent).toContain('200 birds');
  expect(el.textContent).toContain('Lay rate: 75%');
  const cards = [...el.querySelectorAll('.card')].filter((c) => c.querySelector('h3'));
  const cardFor = (name) => cards.find((c) => c.textContent.includes(name));
  expect(byText(cardFor('Daisy'), 'button', 'Milk')).toBeTruthy();
  expect(byText(cardFor('Daisy'), 'button', 'Eggs')).toBeFalsy();
  expect(byText(cardFor('Nanny'), 'button', 'Milk')).toBeTruthy();
  expect(byText(cardFor('Layers A'), 'button', 'Eggs')).toBeTruthy();
  expect(byText(cardFor('Layers A'), 'button', 'Milk')).toBeFalsy();
  expect(byText(cardFor('Layers A'), 'button', 'Mortality')).toBeTruthy();
  // species filter
  await click(byText(el, '.chip', 'Poultry'));
  expect(el.textContent).not.toContain('Nanny');
  expect(el.textContent).toContain('Layers A');
  await unmount();
});
