import type { SalesRow } from "@workspace/contracts";

/** Category, subcategory, product, price and cost. */
const products = [
  ["Clothing", "Jackets", "Rain jacket", 89, 41],
  ["Clothing", "Jackets", "Down jacket", 149, 68],
  ["Clothing", "Shirts", "Linen shirt", 45, 16],
  ["Clothing", "Shirts", "Oxford shirt", 49, 18],
  ["Clothing", "Trousers", "Chino trousers", 55, 21],
  ["Clothing", "Trousers", "Denim jeans", 65, 26],
  ["Shoes", "Sneakers", "Canvas sneakers", 59, 24],
  ["Shoes", "Sneakers", "Running shoes", 110, 52],
  ["Shoes", "Boots", "Leather boots", 160, 82],
  ["Shoes", "Boots", "Hiking boots", 135, 66],
  ["Home", "Kitchen", "Ceramic teapot", 48, 19],
  ["Home", "Kitchen", "Coffee maker", 79, 45],
  ["Home", "Textiles", "Wool blanket", 95, 42],
  ["Home", "Textiles", "Cotton towels", 32, 11],
  ["Accessories", "Bags", "Leather bag", 125, 54],
  ["Accessories", "Bags", "Backpack", 69, 29],
  ["Accessories", "Watches", "Steel watch", 189, 98],
  ["Accessories", "Watches", "Sports watch", 129, 74],
] as const;

/** Code, name, country and how busy the store is. */
const stores = [
  ["BER", "Berlin", "Germany", 5],
  ["MUC", "Munich", "Germany", 3],
  ["PAR", "Paris", "France", 6],
  ["LYO", "Lyon", "France", 2],
  ["MAD", "Madrid", "Spain", 4],
  ["LIS", "Lisbon", "Portugal", 2],
  ["WEB", "Online", "Online", 7],
] as const;

const days = 730;
const day = 24 * 60 * 60 * 1000;

/** The same numbers on every run, so that a demo can be explained and tested. */
function randomNumbers(seed: number) {
  let state = seed;
  return () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
}

/**
 * Two years of sales ending on `lastDay`, with a story to find: in the second year more is sold,
 * costs fell, and France stopped its large discounts, so profit grew.
 */
export function demoSales(lastDay: Date): SalesRow[] {
  const random = randomNumbers(20_26);
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)] as T;
  const busyStores = stores.flatMap((store) => Array<typeof store>(store[3]).fill(store));
  const sales: SalesRow[] = [];

  for (let index = 0; index < days; index++) {
    const date = new Date(lastDay.getTime() - (days - 1 - index) * day);
    const secondYear = index >= days - 365;
    const holidays = date.getUTCMonth() >= 10 ? 1.6 : 1;
    const weekend = [0, 6].includes(date.getUTCDay()) ? 1.4 : 1;
    const orders = Math.round((6 + random() * 5) * holidays * weekend * (secondYear ? 1.12 : 1));

    for (let number = 1; number <= orders; number++) {
      const [code, storeName, country] = pick(busyStores);
      const lines = 1 + Math.floor(random() * 3);
      for (let line = 1; line <= lines; line++) {
        const item = pick(products);
        const [category, subcategory, product, listPrice, cost] = item;
        const discount = random() < 0.3 ? 0.1 : 0;
        const frenchDiscount = !secondYear && country === "France" ? 0.12 : 0;
        const returned = random() < (secondYear ? 0.02 : 0.03);
        const isoDate = date.toISOString().slice(0, 10);
        sales.push({
          order: `D${isoDate.replaceAll("-", "")}-${number}`,
          line: String(line),
          date: isoDate,
          sku: `P${String(products.indexOf(item) + 1).padStart(3, "0")}`,
          product,
          category,
          subcategory,
          store: code,
          storeName,
          country,
          quantity: String((1 + Math.floor(random() * 2)) * (returned ? -1 : 1)),
          listPrice: listPrice.toFixed(2),
          price: (listPrice * (1 - discount - frenchDiscount)).toFixed(2),
          cost: (cost * (secondYear ? 1.06 : 1.12)).toFixed(2),
        });
      }
    }
  }
  return sales;
}
