/* ==========================================================================
   VOX Clothing: products
   To add a product, copy one block below, give it a new unique `id`, and save.
   The shop cards, the carousel and the product popup all build themselves
   from this list. Nothing else needs editing.

   Fields
     id           unique number (also used in store-config.js for stock)
     name         product name
     brand        shown on the card
     category     T-Shirts, Graphic Tees, Bottoms or Basics (a new name adds a new filter chip)
     price        in pesos
     image        the cut-out photo used on cards and in the carousel
     photo        (optional) the original photo, shown as a second picture
     description  one or two sentences
     glow         colour of the glow behind the carousel
     sizes        (optional) defaults to S-XL for tops and 30-36 for bottoms
     chartType    (optional) which size chart to show: "tee", "shorts", "on-bottoms"
     details      (optional) extra [label, value] rows for "Product details"
     rim          (optional) true = add a light edge so a black item shows on a dark background
   ========================================================================== */

const PRODUCTS = [
  {
    id: 1,
    name: "VOX Classic Tee",
    brand: "VOX Clothing",
    category: "T-Shirts",
    price: 499,
    image: "images/cut/white-vox.webp",
    photo: "images/white-vox.jpg",
    glow: "#222",
    description:
      "Oversized fit. Small logo on the chest, big VOX print on the back.",
  },
  {
    id: 2,
    name: "VOX Red Logo Tee",
    brand: "VOX Clothing",
    category: "T-Shirts",
    price: 499,
    image: "images/cut/red-vox.webp",
    photo: "images/red-vox.jpg",
    glow: "#241414",
    description:
      "Oversized fit. Deep red, small logo on the front and a big print on the back.",
  },
  {
    id: 3,
    name: "VOX Purple Tee",
    brand: "VOX Clothing",
    category: "T-Shirts",
    price: 499,
    image: "images/cut/purple-vox.webp",
    photo: "images/purple-vox.jpg",
    glow: "#201728",
    description:
      "Oversized fit. Dark purple with the chrome VOX logo on the front and back.",
  },
  {
    id: 12,
    name: "VOX Black Tee",
    brand: "VOX Clothing",
    category: "T-Shirts",
    price: 499,
    image: "images/cut/black-vox.webp",
    photo: "images/black-vox.jpg",
    glow: "#222",
    rim: true,
    description:
      "Oversized fit. Black with the chrome VOX logo on the front and back.",
  },
  {
    id: 4,
    name: "Brooklyn 1994 Tee",
    brand: "Old Navy",
    category: "Graphic Tees",
    price: 549,
    image: "images/cut/brooklyn-tee.webp",
    photo: "images/orig-brooklyn-tee.webp",
    glow: "#222",
    description:
      "Cream tee with a small “Class of Brooklyn, New York 1994” print on the chest.",
  },
  {
    id: 5,
    name: "Oversized Blue Tee",
    brand: "VOX Clothing",
    category: "Graphic Tees",
    price: 599,
    image: "images/cut/oversized-blue.webp",
    photo: "images/oversized-blue.jpg",
    glow: "#1f1f1f",
    description: "Oversized fit. Pale blue with a big graphic on the back.",
  },
  {
    id: 6,
    name: "Nike Pixel Graphic Tee",
    brand: "Nike",
    category: "Graphic Tees",
    price: 599,
    image: "images/cut/nike-tee.webp",
    photo: "images/orig-nike-tee.webp",
    glow: "#1f1f1f",
    description:
      "Off-white tee with a large pixelated NIKE graphic across the front.",
  },
  {
    id: 7,
    name: "Black Straight Pants",
    brand: "Old Navy",
    category: "Bottoms",
    price: 899,
    image: "images/cut/black-pants.webp",
    photo: "images/orig-black-pants.webp",
    glow: "#1f1f1f",
    rim: true,
    description:
      "Black straight-leg pants with a button waist, belt loops and front pockets.",
    sizes: ["S", "M", "L", "XL", "XXL"],
    chartType: "on-bottoms",
  },
  {
    id: 10,
    name: "Grey Track Pants",
    brand: "Old Navy",
    category: "Bottoms",
    price: 899,
    image: "images/cut/grey-track-pants.webp",
    photo: "images/orig-grey-track-pants.webp",
    glow: "#1f1f1f",
    description:
      "Light grey nylon track pants with an elastic waist, side pockets and elastic cuffs. Relaxed fit.",
    sizes: ["S", "M", "L", "XL", "XXL"],
    chartType: "on-bottoms",
    details: [
      ["Material", "100% nylon"],
      ["Colour", "Grey"],
      ["Pattern", "Solid"],
      ["Details", "Pocket"],
      ["Waist", "Elastic"],
      ["Fit", "Relaxed"],
      ["Style", "Sporty"],
    ],
  },
  {
    id: 11,
    name: "Beige Sweatpants",
    brand: "Twenty Eight Shoes",
    category: "Bottoms",
    price: 899,
    image: "images/cut/beige-sweatpants.webp",
    photo: "images/orig-beige-sweatpants.webp",
    glow: "#1f1f1f",
    description:
      "Beige sweatpants with an elastic drawstring waist and a straight, wide leg.",
    sizes: ["S", "M", "L", "XL"],
  },
  {
    id: 8,
    name: "Denim Shorts",
    brand: "VOX Clothing",
    category: "Bottoms",
    price: 699,
    image: "images/cut/denim-shorts.webp",
    photo: "images/denim-shorts.webp",
    glow: "#1f1f1f",
    description: "Knee-length shorts in a light wash.",
    chartType: "shorts",
  },
  {
    id: 9,
    name: "Minimal White Tee",
    brand: "VOX Clothing",
    category: "Basics",
    price: 399,
    image: "images/cut/white-basic.webp",
    glow: "#222",
    description: "Regular fit. Plain white tee with taped sleeves.",
  },
];

/* Products that are the same item in different colours. They get colour dots
   in the product popup. `names` and `swatches` are keyed by product id. */
const COLOR_GROUPS = [
  {
    ids: [1, 2, 3, 12],
    names: { 1: "White", 2: "Red", 3: "Purple", 12: "Black" },
    swatches: { 1: "#f5f3ef", 2: "#b0202a", 3: "#3b1670", 12: "#151515" },
  },
];

/* Size charts shown in the product popup. Rows are [size, ...measurements].
   You can also override a single product in store-config.js (sizeCharts). */
const SIZE_CHARTS = {
  tee: {
    note: (product) =>
      product.brand === "VOX Clothing" ?
        "Body chest measurements. VOX tees are cut oversized. Take your usual size for a loose fit, or go one size down for a closer fit."
      : "Body chest measurements from our size guide. Other brands cut differently, so message us if you’re between sizes.",
    cols: ["Size", "Chest (cm)"],
    rows: [
      ["S", "86–91"],
      ["M", "92–97"],
      ["L", "98–104"],
      ["XL", "105–111"],
    ],
  },
  shorts: {
    note: "Sold by waist size in inches. Centimetres are rounded conversions.",
    cols: ["Size", "Waist (in)", "Waist (cm)"],
    rows: [
      ["30", "30", "76"],
      ["32", "32", "81"],
      ["34", "34", "86"],
      ["36", "36", "91"],
    ],
  },
  "on-bottoms": {
    note: "Old Navy men’s bottoms size chart. Measurements are body measurements.",
    cols: ["Size", "Waist (in)", "Waist (cm)", "Hips (in)", "Hips (cm)"],
    rows: [
      ["XXS", "26–27", "67–69", "33–34", "84–86"],
      ["XS", "28–29", "72–74", "35–36", "89–91"],
      ["S", "30–31", "77–79", "37–38", "94–97"],
      ["M", "32–34", "82–87", "39–40½", "99–103"],
      ["L", "36–38", "92–97", "42–44", "107–112"],
      ["XL", "40–42", "102–107", "45½–47½", "116–121"],
      ["XXL", "44–46", "112–117", "49–51", "124–130"],
      ["XXXL", "48–50", "122–127", "52½–54", "133–137"],
      ["XXXXL", "52–54", "133–138", "55½–57", "141–145"],
    ],
  },
};

/* ==========================================================================
   Christmas sale
   Turn it on or off with `enabled`, change the discount with `percent`.
   The sale runs from `start` until the end of the `end` day (shop's local time).
   While it runs, every product price in the shop, the bag and the order
   message is the discounted price. Custom print fees are not discounted.
   ========================================================================== */
const CHRISTMAS_SALE = {
  enabled: true,
  percent: 20,
  start: "2026-12-01",
  end: "2026-12-25",
  title: "Christmas Sale",
};

CHRISTMAS_SALE.active = (() => {
  if (!CHRISTMAS_SALE.enabled) return false;
  const now = new Date();
  const [sy, sm, sd] = CHRISTMAS_SALE.start.split("-").map(Number);
  const [ey, em, ed] = CHRISTMAS_SALE.end.split("-").map(Number);
  return now >= new Date(sy, sm - 1, sd) && now < new Date(ey, em - 1, ed + 1);
})();

if (CHRISTMAS_SALE.active) {
  PRODUCTS.forEach((product) => {
    product.regularPrice = product.price;
    product.price = Math.round(product.price * (1 - CHRISTMAS_SALE.percent / 100));
    product.onSale = true;
  });
}

/* Fill in anything a product left out. */
const TEE_SIZES = ["S", "M", "L", "XL"];
const BOTTOM_SIZES = ["30", "32", "34", "36"];

PRODUCTS.forEach((product) => {
  const isBottom = product.category === "Bottoms";
  product.sizes = product.sizes || (isBottom ? BOTTOM_SIZES : TEE_SIZES);
  product.chartType = product.chartType || (isBottom ? "none" : "tee");
});
