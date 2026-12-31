import type { Overview, ScenarioBaseline } from "@workspace/contracts";
import { tl } from "@workspace/ui/lib/language";

/** A made-up shop that does well, only for the home page. The one a visitor opens in the app is another. */
export const overview: Overview = {
  lastDay: "2026-12-30",
  current: { revenue: 993775, profit: 429099, units: 11603, fullPrice: 1079263, returned: 237 },
  previous: { revenue: 869440, profit: 342760, units: 10450, fullPrice: 979100, returned: 303 },
  overTime: [
    {
      from: "2025-12-31",
      previousFrom: "2024-12-31",
      current: { revenue: 73556, profit: 31605, units: 889, fullPrice: 80554, returned: 20 },
      previous: { revenue: 67627, profit: 27412, units: 832, fullPrice: 75849, returned: 26 },
    },
    {
      from: "2026-01-31",
      previousFrom: "2025-01-31",
      current: { revenue: 73678, profit: 31629, units: 863, fullPrice: 80342, returned: 18 },
      previous: { revenue: 66691, profit: 26729, units: 798, fullPrice: 74771, returned: 23 },
    },
    {
      from: "2026-03-02",
      previousFrom: "2025-03-02",
      current: { revenue: 71537, profit: 30563, units: 828, fullPrice: 77927, returned: 23 },
      previous: { revenue: 66119, profit: 26743, units: 778, fullPrice: 73667, returned: 29 },
    },
    {
      from: "2026-04-02",
      previousFrom: "2025-04-02",
      current: { revenue: 68437, profit: 29459, units: 805, fullPrice: 74851, returned: 24 },
      previous: { revenue: 61321, profit: 24477, units: 739, fullPrice: 69131, returned: 31 },
    },
    {
      from: "2026-05-02",
      previousFrom: "2025-05-02",
      current: { revenue: 82426, profit: 35668, units: 960, fullPrice: 89145, returned: 14 },
      previous: { revenue: 72054, profit: 28441, units: 864, fullPrice: 80822, returned: 18 },
    },
    {
      from: "2026-06-02",
      previousFrom: "2025-06-02",
      current: { revenue: 72649, profit: 30957, units: 861, fullPrice: 79459, returned: 18 },
      previous: { revenue: 64447, profit: 25297, units: 784, fullPrice: 72839, returned: 23 },
    },
    {
      from: "2026-07-02",
      previousFrom: "2025-07-02",
      current: { revenue: 76172, profit: 32886, units: 897, fullPrice: 83229, returned: 16 },
      previous: { revenue: 65950, profit: 25806, units: 801, fullPrice: 74917, returned: 20 },
    },
    {
      from: "2026-08-01",
      previousFrom: "2025-08-01",
      current: { revenue: 73439, profit: 32128, units: 866, fullPrice: 79424, returned: 18 },
      previous: { revenue: 64510, profit: 25827, units: 782, fullPrice: 72271, returned: 23 },
    },
    {
      from: "2026-09-01",
      previousFrom: "2025-09-01",
      current: { revenue: 75583, profit: 32947, units: 897, fullPrice: 81566, returned: 23 },
      previous: { revenue: 64523, profit: 25253, units: 792, fullPrice: 72647, returned: 29 },
    },
    {
      from: "2026-10-01",
      previousFrom: "2025-10-01",
      current: { revenue: 74771, profit: 32725, units: 867, fullPrice: 80423, returned: 19 },
      previous: { revenue: 64431, profit: 25478, units: 771, fullPrice: 72134, returned: 24 },
    },
    {
      from: "2026-11-01",
      previousFrom: "2025-11-01",
      current: { revenue: 123247, profit: 53866, units: 1438, fullPrice: 132996, returned: 21 },
      previous: { revenue: 104246, profit: 40657, units: 1261, fullPrice: 117636, returned: 27 },
    },
    {
      from: "2026-12-01",
      previousFrom: "2025-12-01",
      current: { revenue: 128281, profit: 54668, units: 1432, fullPrice: 139347, returned: 23 },
      previous: { revenue: 107521, profit: 40640, units: 1248, fullPrice: 122416, returned: 30 },
    },
  ],
  products: [
    { sku: "P017", name: "Steel watch", category: "Accessories", revenue: 110561, profit: 41083 },
    { sku: "P009", name: "Leather boots", category: "Shoes", revenue: 94816, profit: 35396 },
    { sku: "P002", name: "Down jacket", category: "Clothing", revenue: 86188, profit: 38131 },
    { sku: "P018", name: "Sports watch", category: "Accessories", revenue: 78122, profit: 23504 },
    { sku: "P010", name: "Hiking boots", category: "Shoes", revenue: 75870, profit: 30927 },
    { sku: "P015", name: "Leather bag", category: "Accessories", revenue: 74733, profit: 35662 },
    { sku: "P008", name: "Running shoes", category: "Shoes", revenue: 63063, profit: 26721 },
    { sku: "P013", name: "Wool blanket", category: "Home", revenue: 55528, profit: 25798 },
    { sku: "P001", name: "Rain jacket", category: "Clothing", revenue: 53512, profit: 23389 },
    { sku: "P012", name: "Coffee maker", category: "Home", revenue: 48105, profit: 15244 },
    { sku: "P016", name: "Backpack", category: "Accessories", revenue: 42595, profit: 20671 },
    { sku: "P006", name: "Denim jeans", category: "Clothing", revenue: 38349, profit: 19566 },
    { sku: "P007", name: "Canvas sneakers", category: "Shoes", revenue: 36174, profit: 18487 },
    { sku: "P005", name: "Chino trousers", category: "Clothing", revenue: 34878, profit: 18719 },
    { sku: "P004", name: "Oxford shirt", category: "Clothing", revenue: 28001, profit: 15501 },
    { sku: "P003", name: "Linen shirt", category: "Clothing", revenue: 27392, profit: 15511 },
    { sku: "P011", name: "Ceramic teapot", category: "Home", revenue: 26862, profit: 13817 },
    { sku: "P014", name: "Cotton towels", category: "Home", revenue: 19028, profit: 10971 },
  ],
  movers: [
    { sku: "P017", name: "Steel watch", current: 41083, previous: 29883 },
    { sku: "P002", name: "Down jacket", current: 38131, previous: 28331 },
    { sku: "P015", name: "Leather bag", current: 35662, previous: 26562 },
    { sku: "P009", name: "Leather boots", current: 35396, previous: 27096 },
    { sku: "P010", name: "Hiking boots", current: 30927, previous: 23527 },
    { sku: "P008", name: "Running shoes", current: 26721, previous: 20221 },
    { sku: "P013", name: "Wool blanket", current: 25798, previous: 19898 },
    { sku: "P001", name: "Rain jacket", current: 23389, previous: 18289 },
    { sku: "P018", name: "Sports watch", current: 23504, previous: 18904 },
    { sku: "P016", name: "Backpack", current: 20671, previous: 16571 },
  ],
  countries: [
    { name: "Germany", current: 129024, previous: 114200 },
    { name: "Online", current: 122363, previous: 88000 },
    { name: "France", current: 80506, previous: 61060 },
    { name: "Spain", current: 64763, previous: 50000 },
    { name: "Portugal", current: 32444, previous: 29500 },
  ],
};

export const change: ScenarioBaseline = {
  from: "2025-12-31",
  previousFrom: "2024-12-31",
  to: "2026-12-30",
  previous: { revenue: 869440, profit: 342760, units: 10450 },
  current: { revenue: 993775, profit: 429099, units: 11603 },
  discount: 0.07920949759233864,
  parts: { price: 25406, cost: 17115, volume: 37818, mix: 6000, new: 0, dropped: 0 },
};

/** The example speaks the language of the visitor. Names in a real company stay as its files have them. */
export const inWords = <T extends { name: string; category?: string | null }>(items: T[]) =>
  items.map((item) => ({
    ...item,
    name: tl(item.name),
    ...(item.category && { category: tl(item.category) }),
  }));
