/* ==========================================================================
   VOX Clothing: site logic
   Read top to bottom. Each numbered section does one job:

    1. Helpers            small tools used everywhere
    2. Springs            the smooth "physics" behind the animations
    3. Shared state       what the shop remembers (sizes, saved items, bag)
    4. Toast messages     the little pop-up notes
    5. Shop grid          cards, filters, search, sorting
    6. Saved items        the heart button
    7. Bag                add, remove, total, bundle discount
    8. Size pickers       S / M / L buttons everywhere
    9. Bag drawer         the sliding bag panel
   10. Checkout           order form, Messenger, demo payments
   11. Carousel           the 3D "lineup" at the top
   12. Product popup      big photo, colours, custom print, size chart
   13. Page extras        newsletter and page interactions

   Products and their prices live in products.js. Optional store settings use window.STORE.
   ========================================================================== */

document.documentElement.classList.add("js");

/* ==========================================================================
   1. HELPERS
   ========================================================================== */

const store = window.STORE || {};
const CUSTOM_FEE = store.customFee || 0;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const reducedMotion = matchMedia("(prefers-reduced-motion:reduce)").matches;
const isMobile = () => matchMedia("(max-width:700px)").matches;

const pesoFormat = new Intl.NumberFormat("en-PH");
const peso = (amount) => "₱" + pesoFormat.format(amount);

const findProduct = (id) => PRODUCTS.find((product) => product.id == id);

/* Christmas sale: price with the old price crossed out, and the "-20%" badge. */
const saleOn = typeof CHRISTMAS_SALE !== "undefined" && CHRISTMAS_SALE.active;
const priceHTML = (product, extra = 0) =>
  product.onSale ?
    `<s class="was">${peso(product.regularPrice + extra)}</s> ${peso(product.price + extra)}`
  : peso(product.price + extra);
const saleBadgeHTML = (product) =>
  product.onSale ?
    `<span class="sale-badge">−${CHRISTMAS_SALE.percent}%</span>`
  : "";

/* A tiny buzz on phones that support it. */
function vibrate(ms = 8) {
  try {
    navigator.vibrate && navigator.vibrate(ms);
  } catch (e) {}
}

/* Read and write the browser's saved data without crashing if it is blocked. */
function loadSaved(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem(name) || fallback);
  } catch (e) {
    return JSON.parse(fallback);
  }
}
function writeSaved(name, value) {
  try {
    localStorage.setItem(name, JSON.stringify(value));
  } catch (e) {}
}

/* How many of this size are in stock? null means "no limit set". */
function stockOf(id, size) {
  const row = store.stock && store.stock[id];
  return row && size in row ? +row[size] : null;
}

/* Where a fast flick would end up, and how a drag feels at the edge. (Apple-style feel.) */
const project = (velocity, decay = 0.998) =>
  ((velocity / 1000) * decay) / (1 - decay);
/* ==========================================================================
   2. SPRINGS
   A Spring glides a number toward a goal, like a real object on a spring.
   Set `spring.target = 5` and `spring.value` eases there; `onUpdate` runs each frame.
   ========================================================================== */

const activeSprings = new Set();
let lastFrameTime = 0;
let loopRunning = false;

class Spring {
  constructor(value = 0, { stiffness = 170, damping = 1 } = {}) {
    this.value = value;
    this.velocity = 0;
    this.goal = value;
    this.damping = damping;
    this.awake = false;
    this.onUpdate = () => {};
    this.setStiffness(stiffness);
  }

  setStiffness(stiffness) {
    this.stiffness = stiffness;
    this.friction = 2 * this.damping * Math.sqrt(stiffness);
  }

  /* While a finger drags, the spring stops pulling so the finger is in charge. */
  freeze() {
    this.stiffness = 0;
    this.friction = 0;
    this.velocity = 0;
  }

  get target() {
    return this.goal;
  }
  set target(goal) {
    this.goal = goal;
    this.wake();
  }

  wake() {
    if (this.awake) return;
    this.awake = true;
    activeSprings.add(this);
    if (!loopRunning) {
      loopRunning = true;
      lastFrameTime = performance.now();
      requestAnimationFrame(animationLoop);
    }
  }

  step(seconds) {
    const pull =
      -this.stiffness * (this.value - this.goal) -
      this.friction * this.velocity;
    this.velocity += pull * seconds;
    this.value += this.velocity * seconds;

    const arrived =
      Math.abs(this.value - this.goal) < 0.0005 &&
      Math.abs(this.velocity) < 0.005;
    if (arrived) {
      this.value = this.goal;
      this.velocity = 0;
      this.awake = false;
      activeSprings.delete(this);
    }
    this.onUpdate(this.value);
  }
}

function animationLoop(now) {
  const seconds = Math.min((now - lastFrameTime) / 1000 || 0, 0.032);
  lastFrameTime = now;
  activeSprings.forEach((spring) => spring.step(seconds));
  if (activeSprings.size) requestAnimationFrame(animationLoop);
  else loopRunning = false;
}

/* Christmas sale banner at the top of the page. */
if (saleOn) {
  const [ey, em, ed] = CHRISTMAS_SALE.end.split("-").map(Number);
  const endDate = new Date(ey, em - 1, ed);
  const daysLeft = Math.max(
    0,
    Math.ceil((new Date(ey, em - 1, ed + 1) - new Date()) / 86400000),
  );
  const endText = endDate.toLocaleDateString("en-PH", {
    month: "long",
    day: "numeric",
  });
  $("#xmasText").innerHTML =
    `<b>${CHRISTMAS_SALE.title}: ${CHRISTMAS_SALE.percent}% off everything.</b> ` +
    (daysLeft <= 1 ? "Last day!" : `Ends ${endText} · ${daysLeft} days left.`);
  $("#xmasBar").hidden = false;
}

/* Nav bar gets a background once you scroll. */
addEventListener(
  "scroll",
  () => $("#nav").classList.toggle("s", scrollY > 20),
  { passive: true },
);

/* Hero: the photos drift slightly as the pointer moves. */
const heroStage = $("#stage");
const heroLayers = [];

if (!reducedMotion) {
  $$("#stage [data-d]").forEach((element) => {
    const strength = +element.dataset.d;
    const x = new Spring(0, { stiffness: 90 });
    const y = new Spring(0, { stiffness: 90 });
    const move = () =>
      (element.style.transform = `translate3d(${x.value}px,${y.value}px,0)`);
    x.onUpdate = move;
    y.onUpdate = move;
    heroLayers.push({ x, y, strength });
  });
}

heroStage.addEventListener("pointermove", (event) => {
  const box = heroStage.getBoundingClientRect();
  const fromCenterX = (event.clientX - box.left) / box.width - 0.5;
  const fromCenterY = (event.clientY - box.top) / box.height - 0.5;
  heroLayers.forEach((layer) => {
    layer.x.target = fromCenterX * layer.strength;
    layer.y.target = fromCenterY * layer.strength;
  });
});
heroStage.addEventListener("pointerleave", () => {
  heroLayers.forEach((layer) => {
    layer.x.target = 0;
    layer.y.target = 0;
  });
});

/* Sections fade in as you scroll to them. */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 },
);
$$(".rv").forEach((element) => revealObserver.observe(element));

/* "Build a fit" steps: click one to open it. */
$$(".step").forEach((step) => {
  step.onclick = () =>
    $$(".step").forEach((other) =>
      other.classList.toggle("on", other === step),
    );
});

/* ==========================================================================
   3. SHARED STATE
   ========================================================================== */

const pickedSize = {}; // product id -> size the shopper chose
let wishlist = loadSaved("vox-wish", "[]"); // saved product ids
let cart = loadSaved("vox-cart", "{}"); // "id|size" or "id|size|print" -> quantity

/* Old carts saved without a size get size M. */
{
  const upgraded = {};
  for (const [key, quantity] of Object.entries(cart)) {
    const fixedKey = key.includes("|") ? key : key + "|M";
    upgraded[fixedKey] = (upgraded[fixedKey] || 0) + quantity;
  }
  cart = upgraded;
}

/* The product popup's current choices. */
const popup = $("#pd");
const popupState = { id: 0, printOn: false, placement: "Chest", inkIndex: 0 };

/* Print colours for custom prints: [name, colour]. */
const PRINT_INKS = [
  ["White", "#ffffff"],
  ["Steel", "#8e949c"],
  ["Black", "#0a0a0a"],
];

/* A bag entry's print is stored as "Chest~White~NAME". This turns it into words. */
function describePrint(printCode) {
  const [placement, ink, text] = printCode.split("~");
  return `${placement} print “${text}” · ${ink}`;
}

/* ==========================================================================
   4. TOAST MESSAGES
   ========================================================================== */

const toast = $("#toast");
let toastTimer;

function hideToast() {
  toast.classList.remove("on");
}

/* say("Saved")  or  say("Removed", { label: "Undo", fn: () => ... }) */
function say(message, action) {
  toast.textContent = message;
  if (action) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = action.label;
    button.onclick = () => {
      action.fn();
      hideToast();
    };
    toast.append(button);
  }
  toast.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, action ? 5000 : 1800);
}

/* ==========================================================================
   5. SHOP GRID
   ========================================================================== */

const HEART_ICON =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.2C1 8.4 3 5 6.4 5c2 0 3.5 1.1 4.3 2.4h2.6C14.1 6.1 15.6 5 17.6 5 21 5 23 8.4 21.5 11.8 19.5 16.4 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
const SAVED_FILTER = "__saved";

/* The S / M / L buttons for one product. Sold-out sizes are disabled. */
function sizeButtonsHTML(product) {
  return product.sizes
    .map((size) => {
      const selected = pickedSize[product.id] === size;
      const soldOut = stockOf(product.id, size) === 0;
      return `<button type="button" role="radio" aria-checked="${selected}" class="${selected ? "on" : ""}${soldOut ? " out" : ""}" data-s="${size}"${soldOut ? ` disabled aria-label="${size}, sold out"` : ""}>${size}</button>`;
    })
    .join("");
}

function cardHTML(product, index) {
  return `<article class="card" data-id="${product.id}" data-cat="${product.category}" style="--c:#181818;--i:${index}" tabindex="0">
    <div class="ph">
      <img${product.rim ? ' class="rim"' : ""} src="${product.image}" alt="${product.name}" loading="lazy" decoding="async" width="560" height="560">
      <span class="pill">${product.category}</span>
      ${saleBadgeHTML(product)}
      <div class="product-note"><b>${product.brand}</b><span>${product.category}</span></div>
      <button type="button" class="wish" data-id="${product.id}" aria-pressed="false" aria-label="Save ${product.name}">${HEART_ICON}</button>
    </div>
    <div class="in">
      <div>
        <h3>${product.name}</h3>
        <small>${product.description}</small>
        <div class="sizes" role="radiogroup" aria-label="Size for ${product.name}" data-id="${product.id}">${sizeButtonsHTML(product)}</div>
        <div class="price">${priceHTML(product)}</div>
      </div>
      <button class="add" data-id="${product.id}" aria-label="Add ${product.name} to bag">+</button>
    </div>
  </article>`;
}

const grid = $("#grid");
grid.innerHTML = PRODUCTS.map(cardHTML).join("");
const cards = $$("#grid .card");

/* Filter chips: All, each category, Saved. */
const categories = [
  "All",
  ...new Set(PRODUCTS.map((product) => product.category)),
];
let activeCategory = "All";
let searchText = "";
let sortOrder = "";

$("#chips").innerHTML =
  categories
    .map(
      (name) =>
        `<button class="chip${name === "All" ? " on" : ""}" data-c="${name}">${name}</button>`,
    )
    .join("") +
  `<button class="chip" data-c="${SAVED_FILTER}" id="savedChip">Saved</button>`;

/* Show the cards that match the chip + search, in the chosen order. */
function showProducts() {
  const query = searchText.trim().toLowerCase();

  const visible = cards.filter((card) => {
    const product = findProduct(card.dataset.id);
    const inCategory =
      activeCategory === "All" ||
      (activeCategory === SAVED_FILTER ?
        wishlist.includes(product.id)
      : product.category === activeCategory);
    const matchesSearch =
      !query ||
      (product.name + " " + product.description + " " + product.category)
        .toLowerCase()
        .includes(query);
    return inCategory && matchesSearch;
  });

  const priceOf = (card) => findProduct(card.dataset.id).price;
  const positionOf = (card) =>
    PRODUCTS.findIndex((product) => product.id == card.dataset.id);
  visible.sort((a, b) => {
    if (sortOrder === "lo")
      return priceOf(a) - priceOf(b) || positionOf(a) - positionOf(b);
    if (sortOrder === "hi")
      return priceOf(b) - priceOf(a) || positionOf(a) - positionOf(b);
    return positionOf(a) - positionOf(b);
  });

  cards.forEach((card) => {
    card.hidden = !visible.includes(card);
    card.classList.remove("pop");
  });
  visible.forEach((card, index) => {
    grid.append(card); // moves the card into the new order
    card.style.setProperty("--i", index);
    void card.offsetWidth; // lets the "pop" animation replay
    card.classList.add("pop");
  });

  const message = $("#none");
  message.hidden = visible.length > 0;
  message.textContent =
    activeCategory === SAVED_FILTER && !wishlist.length ?
      "Nothing saved yet. Tap Save on anything you like and it will show up here."
    : "No pieces match that. Try another word, or clear the search.";
}

$("#chips").onclick = (event) => {
  const chip = event.target.closest(".chip");
  if (!chip) return;
  $$("#chips .chip").forEach((other) =>
    other.classList.toggle("on", other === chip),
  );
  activeCategory = chip.dataset.c;
  showProducts();
};
$("#q").addEventListener("input", (event) => {
  searchText = event.target.value;
  showProducts();
});
$("#sort").addEventListener("change", (event) => {
  sortOrder = event.target.value;
  showProducts();
});

/* Clicks inside the grid: heart, "+", or the card itself (opens the popup). */
grid.addEventListener("click", (event) => {
  const card = event.target.closest(".card");
  if (!card) return;
  const id = +card.dataset.id;

  if (event.target.closest(".wish")) return toggleWish(id);
  if (event.target.closest(".add")) return addToBag(id, pickedSize[id]);
  if (event.target.closest(".sizes")) return; // size buttons are handled in section 8
  openProduct(id);
});
grid.addEventListener("keydown", (event) => {
  if (
    (event.key === "Enter" || event.key === " ") &&
    event.target.classList.contains("card")
  ) {
    event.preventDefault();
    openProduct(+event.target.dataset.id);
  }
});

/* On desktop, cards tilt toward the mouse. */
function addTilt(card) {
  const tiltX = new Spring(0, { stiffness: 140 });
  const tiltY = new Spring(0, { stiffness: 140 });
  const apply = () =>
    (card.style.transform = `perspective(900px) rotateX(${tiltX.value}deg) rotateY(${tiltY.value}deg)`);
  tiltX.onUpdate = apply;
  tiltY.onUpdate = apply;

  card.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const box = card.getBoundingClientRect();
    tiltY.target = ((event.clientX - box.left) / box.width - 0.5) * 10;
    tiltX.target = -((event.clientY - box.top) / box.height - 0.5) * 10;
  });
  card.addEventListener("pointerleave", () => {
    tiltX.target = 0;
    tiltY.target = 0;
  });
}
if (!reducedMotion && matchMedia("(hover:hover) and (pointer:fine)").matches)
  cards.forEach(addTilt);

/* ==========================================================================
   6. SAVED ITEMS (the heart button)
   ========================================================================== */

function updateSavedUI() {
  $$(".wish").forEach((button) => {
    const saved = wishlist.includes(+button.dataset.id);
    button.setAttribute("aria-pressed", saved);
    button.classList.toggle("on", saved);
  });
  $("#savedChip").textContent =
    wishlist.length ? `Saved (${wishlist.length})` : "Saved";

  if (popupState.id) {
    const saved = wishlist.includes(popupState.id);
    const button = $("#pdWish");
    button.setAttribute("aria-pressed", saved);
    button.textContent = saved ? "Saved" : "Save";
    button.classList.toggle("on", saved);
  }
}

function toggleWish(id) {
  const position = wishlist.indexOf(id);
  const justSaved = position < 0;
  if (justSaved) wishlist.push(id);
  else wishlist.splice(position, 1);
  writeSaved("vox-wish", wishlist);

  const name = findProduct(id).name;
  say(justSaved ? name + " saved" : name + " removed from saved");
  updateSavedUI();
  if (activeCategory === SAVED_FILTER) showProducts();
}

/* ==========================================================================
   7. BAG
   A bag entry key looks like "3|M" (product 3, size M) or "3|M|Chest~White~SAM"
   (with a custom print). The value is how many.
   ========================================================================== */

const cartButton = $("#cartBtn");
let currentBundleDiscount = 0;
let currentSaleSaving = 0;

/* Bag entries that still match a real product. */
const cartKeys = () =>
  Object.keys(cart).filter((key) => findProduct(key.split("|")[0]));

/* How many of a product+size are already in the bag (with or without a print). */
function quantityInBag(id, size) {
  return Object.keys(cart)
    .filter(
      (key) => key === id + "|" + size || key.startsWith(id + "|" + size + "|"),
    )
    .reduce((sum, key) => sum + cart[key], 0);
}

/* Bundle offer: each tee + bottom pair gets bundlePercent off (set in store-config.js). */
function bundleDiscount(keys) {
  const percent = +store.bundlePercent || 0;
  if (!percent) return 0;

  const tees = [];
  const bottoms = [];
  keys.forEach((key) => {
    const [id, , print] = key.split("|");
    const product = findProduct(id);
    const unitPrice = product.price + (print ? CUSTOM_FEE : 0);
    for (let i = 0; i < cart[key]; i++) {
      (product.category === "Bottoms" ? bottoms : tees).push(unitPrice);
    }
  });

  const pairs = Math.min(tees.length, bottoms.length);
  if (!pairs) return 0;

  tees.sort((a, b) => a - b);
  bottoms.sort((a, b) => a - b);
  const pairedTotal = [
    ...tees.slice(0, pairs),
    ...bottoms.slice(0, pairs),
  ].reduce((sum, price) => sum + price, 0);
  return Math.round((pairedTotal * percent) / 100);
}

function bagLineHTML(key) {
  const [id, size, print] = key.split("|");
  const product = findProduct(id);
  const unitPrice = product.price + (print ? CUSTOM_FEE : 0);
  return `<div class="li">
    <img src="${product.image}" alt="">
    <div>
      <b>${product.name}</b><br><small>Size ${size}</small> · <span style="color:var(--acc)">${priceHTML(product, print ? CUSTOM_FEE : 0)}</span>
      ${print ? `<small class="cu">${describePrint(print)}</small>` : ""}
    </div>
    <div class="qty"><button aria-label="Fewer" data-m="${key}">−</button>${cart[key]}<button aria-label="More" data-a="${key}">+</button></div>
  </div>`;
}

function drawCart() {
  const keys = cartKeys();
  let itemCount = 0;
  let total = 0;
  let saleSaving = 0;

  keys.forEach((key) => {
    const [id, , print] = key.split("|");
    const product = findProduct(id);
    itemCount += cart[key];
    total += cart[key] * (product.price + (print ? CUSTOM_FEE : 0));
    if (product.onSale)
      saleSaving += cart[key] * (product.regularPrice - product.price);
  });
  currentSaleSaving = saleSaving;

  $("#list").innerHTML =
    keys.length ?
      keys.map(bagLineHTML).join("")
    : `<div class="empty">Your bag is empty.<br>Go build a fit.</div>`;

  currentBundleDiscount = bundleDiscount(keys);
  total -= currentBundleDiscount;

  $("#saleRow").hidden = !saleSaving;
  $("#saleAmt").textContent = "−" + peso(saleSaving);
  $("#bundleRow").hidden = !currentBundleDiscount;
  $("#bundleAmt").textContent = "−" + peso(currentBundleDiscount);
  $("#count").textContent = itemCount;
  $("#total").textContent = peso(total);
  writeSaved("vox-cart", cart);
}

/* The bag button gives a little bounce when something is added. */
const bagBounce = new Spring(1, { stiffness: 400, damping: 0.7 });
bagBounce.onUpdate = (scale) =>
  (cartButton.style.transform = "scale(" + scale + ")");

/* Returns true if it was added. */
function addToBag(id, size, printCode) {
  const product = findProduct(id);

  if (!size) {
    $$(`.sizes[data-id="${id}"]`).forEach((row) => {
      row.classList.remove("need");
      void row.offsetWidth;
      row.classList.add("need"); // shakes the size row
    });
    say("Pick a size for " + product.name);
    vibrate(14);
    return false;
  }

  const stock = stockOf(id, size);
  if (stock !== null && quantityInBag(id, size) >= stock) {
    say(
      stock === 0 ?
        `${product.name} in ${size} is sold out`
      : `Only ${stock} of ${product.name} in ${size} available`,
    );
    vibrate(14);
    return false;
  }

  const key = id + "|" + size + (printCode ? "|" + printCode : "");
  cart[key] = (cart[key] || 0) + 1;
  drawCart();
  bagBounce.value = 1.18;
  bagBounce.target = 1;
  vibrate();
  say(
    `${product.name} (${size})${printCode ? " with your print" : ""} added to bag`,
  );
  return true;
}

/* + and − buttons inside the bag. */
$("#list").onclick = (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.a) {
    // "+"
    const key = button.dataset.a;
    const [id, size] = key.split("|");
    const stock = stockOf(+id, size);
    if (stock !== null && quantityInBag(id, size) >= stock) {
      say("Only " + stock + " available in " + size);
      return;
    }
    cart[key]++;
  }

  if (button.dataset.m) {
    // "−"
    const key = button.dataset.m;
    cart[key]--;
    if (cart[key] <= 0) {
      delete cart[key];
      drawCart();
      const [id, size] = key.split("|");
      say(`${findProduct(id).name} (${size}) removed`, {
        label: "Undo",
        fn: () => {
          cart[key] = 1;
          drawCart();
        },
      });
      return;
    }
  }
  drawCart();
};

/* ==========================================================================
   8. SIZE PICKERS
   One click handler covers every size row: cards, carousel and popup.
   ========================================================================== */

document.addEventListener("click", (event) => {
  const button = event.target.closest(".sizes button");
  if (!button) return;

  const id = +button.parentElement.dataset.id;
  pickedSize[id] = button.dataset.s;

  $$(`.sizes[data-id="${id}"]`).forEach((row) => {
    row.classList.remove("need");
    [...row.children].forEach((sizeButton) => {
      const selected = sizeButton.dataset.s === pickedSize[id];
      sizeButton.classList.toggle("on", selected);
      sizeButton.setAttribute("aria-checked", selected);
    });
  });

  if (button.closest("#pdSizes")) {
    updatePopupStock();
    highlightChartRow();
  }
});


/* ==========================================================================
   9. BAG DRAWER
   Slides in from the right (bottom on phones). You can drag it closed.
   ========================================================================== */

const drawer = $("#drawer");
const scrim = $("#scrim");
const drawerSpring = new Spring(1, { stiffness: 200 }); // 0 = open, 1 = closed
let drawerDrag = null;

/* Every frame: slide the drawer and fade/blur it to match its position. */
drawerSpring.onUpdate = (position) => {
  const amount = Math.min(Math.max(position, 0), 1);
  drawer.style.visibility = position > 1.03 ? "hidden" : "visible";
  drawer.style.opacity = String(1 - amount * 0.5);
  drawer.style.backdropFilter =
    drawer.style.webkitBackdropFilter = `blur(${Math.round((1 - amount * 0.6) * 24)}px) saturate(170%)`;
  scrim.style.opacity = String(1 - amount);
  drawer.style.transform =
    isMobile() ?
      `translateY(${position * (drawer.offsetHeight + 20)}px)`
    : `translateX(${position * (drawer.offsetWidth + 20)}px)`;
};

function setDrawerOpen(open) {
  scrim.classList.toggle("on", open);
  drawerSpring.target = open ? 0 : 1.1;
  if (reducedMotion) {
    drawerSpring.value = drawerSpring.target;
    drawerSpring.onUpdate(drawerSpring.value);
  }
}

cartButton.onclick = () => setDrawerOpen(true);
$("#close").onclick = scrim.onclick = () => setDrawerOpen(false);
addEventListener("keydown", (event) => {
  if (event.key === "Escape") setDrawerOpen(false);
});

/* Dragging the drawer. */
drawer.addEventListener("pointerdown", (event) => {
  if (event.target.closest("button,.li,input")) return;
  const vertical = isMobile();
  const start = vertical ? event.clientY : event.clientX;
  drawerDrag = {
    vertical,
    start,
    lastPoint: start,
    lastTime: performance.now(),
    size: vertical ? drawer.offsetHeight : drawer.offsetWidth,
    startPosition: drawerSpring.value,
    velocity: 0,
    dragging: false,
    pointerId: event.pointerId,
  };
});

drawer.addEventListener("pointermove", (event) => {
  const drag = drawerDrag;
  if (!drag) return;
  const point = drag.vertical ? event.clientY : event.clientX;
  const now = performance.now();

  if (!drag.dragging) {
    if (Math.abs(point - drag.start) < 10) return; // ignore tiny wiggles
    drag.dragging = true;
    drag.start = point;
    drag.lastPoint = point;
    drag.lastTime = now;
    drawer.setPointerCapture(drag.pointerId);
    drawerSpring.freeze();
    drag.startPosition = drawerSpring.value;
  }

  drag.velocity =
    (((point - drag.lastPoint) / Math.max(now - drag.lastTime, 1)) * 1000) /
    drag.size;
  drag.lastPoint = point;
  drag.lastTime = now;

  const raw = drag.startPosition + (point - drag.start) / drag.size;
  drawerSpring.value =
    raw < 0 ? -rubberBand(-raw * drag.size, drag.size) / drag.size : raw;
  drawerSpring.target = drawerSpring.value;
  drawerSpring.onUpdate(drawerSpring.value);
});

function endDrawerDrag() {
  const drag = drawerDrag;
  drawerDrag = null;
  if (!drag || !drag.dragging) return;

  const landing =
    drawerSpring.value + project(drag.velocity * drag.size, 0.995) / drag.size;
  drawerSpring.setStiffness(200);
  drawerSpring.velocity = drag.velocity;
  setDrawerOpen(landing < 0.4);
}
drawer.addEventListener("pointerup", endDrawerDrag);
drawer.addEventListener("pointercancel", endDrawerDrag);

drawerSpring.value = 1.1;
drawerSpring.target = 1.1;
drawerSpring.onUpdate(1.1);

drawCart();

/* ==========================================================================
   10. CHECKOUT
   ========================================================================== */

const checkoutModal = $("#checkoutModal");
const paymentRadios = $$('input[name="payment"]');
const checkoutMessage = (text) => ($("#checkoutMessage").textContent = text);

function closeCheckout() {
  checkoutModal.classList.remove("open");
  checkoutModal.setAttribute("aria-hidden", "true");
}

$("#checkout").onclick = () => {
  if (!Object.keys(cart).length) {
    $("#checkout").textContent = "Add something first";
    setTimeout(() => ($("#checkout").textContent = "Checkout"), 1500);
    return;
  }
  $("#checkoutTotal").textContent = $("#total").textContent;
  checkoutModal.classList.add("open");
  checkoutModal.setAttribute("aria-hidden", "false");
};
$("#checkoutClose").onclick = closeCheckout;
checkoutModal.addEventListener("click", (event) => {
  if (event.target === checkoutModal) closeCheckout();
});

/* Show the card or GCash fields only for the chosen payment method. */
function updatePaymentFields() {
  const method = paymentRadios.find((radio) => radio.checked)?.value;
  $("#cardFields").hidden = method !== "card";
  $("#gcashFields").hidden = method !== "gcash";
  ["cardName", "cardNumber", "cardExpiry", "cardCvv"].forEach(
    (id) => ($("#" + id).required = method === "card"),
  );
  $("#gcashNumber").required = method === "gcash";
}
paymentRadios.forEach((radio) =>
  radio.addEventListener("change", updatePaymentFields),
);
updatePaymentFields();

/* Tidy typing in the (demo) card fields. */
$("#cardNumber").addEventListener("input", (event) => {
  event.target.value = event.target.value
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(.{4})/g, "$1 ")
    .trim();
});
$("#cardExpiry").addEventListener("input", (event) => {
  let digits = event.target.value.replace(/\D/g, "").slice(0, 4);
  if (digits.length > 2) digits = digits.slice(0, 2) + "/" + digits.slice(2);
  event.target.value = digits;
});
$("#cardCvv").addEventListener("input", (event) => {
  event.target.value = event.target.value.replace(/\D/g, "").slice(0, 4);
});

/* Gather everything the shopper ordered into one object. */
function buildOrder() {
  const items = cartKeys().map((key) => {
    const [id, size, print] = key.split("|");
    const product = findProduct(id);
    return {
      id: product.id,
      name: product.name,
      size,
      qty: cart[key],
      unitPrice: product.price + (print ? CUSTOM_FEE : 0),
      print: print ? describePrint(print) : null,
    };
  });
  const method = paymentRadios.find((radio) => radio.checked)?.value;
  const subtotal = items.reduce(
    (sum, item) => sum + item.qty * item.unitPrice,
    0,
  );

  return {
    customer: $("#customerName").value.trim(),
    address: $("#customerAddress").value.trim(),
    payment: {
      cod: "Cash on delivery",
      card: "Card (demo)",
      gcash: "GCash (demo)",
    }[method],
    items,
    saleSaving: currentSaleSaving,
    saleName: currentSaleSaving ? CHRISTMAS_SALE.title : null,
    bundleSaving: currentBundleDiscount,
    total: subtotal - currentBundleDiscount,
    placedAt: new Date().toISOString(),
  };
}

/* The order as plain text, for pasting into Messenger. */
function orderAsText(order) {
  return [
    "VOX Clothing order",
    ...order.items.map(
      (item) =>
        `${item.qty} x ${item.name} (${item.size})${item.print ? ", " + item.print : ""}: ${peso(item.unitPrice * item.qty)}`,
    ),
    order.saleSaving ?
      `${order.saleName} (${CHRISTMAS_SALE.percent}% off) already applied: you save ${peso(order.saleSaving)}`
    : "",
    order.bundleSaving ? "Bundle saving: -" + peso(order.bundleSaving) : "",
    "Total: " + peso(order.total),
    "Name: " + order.customer,
    "Address: " + order.address,
    "Payment: " + order.payment,
  ]
    .filter(Boolean)
    .join("\n");
}

function finishOrder(message) {
  checkoutMessage(message);
  cart = {};
  drawCart();
  setTimeout(() => {
    closeCheckout();
    checkoutMessage("");
  }, 2800);
}

/* If an order endpoint is set, only cash on delivery is offered (no fake payments). */
if (store.orderEndpoint) {
  $$(".demo-pay,.demo-note").forEach((element) => (element.hidden = true));
  paymentRadios.find((radio) => radio.value === "cod").checked = true;
  updatePaymentFields();
  $("#placeOrder").textContent = "Place order";
  $("#checkoutModal .tag").textContent = "Checkout";
}

$("#checkoutForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const order = buildOrder();

  if (store.orderEndpoint) {
    const button = $("#placeOrder");
    button.disabled = true;
    checkoutMessage("Sending your order…");
    try {
      const response = await fetch(store.orderEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(order),
      });
      if (!response.ok) throw new Error(response.status);
      finishOrder("Order sent. We’ll message you to confirm.");
    } catch (error) {
      checkoutMessage(
        "We couldn’t send your order. Try again, or use Send order via Messenger.",
      );
    } finally {
      button.disabled = false;
    }
    return;
  }

  /* No endpoint: this is a demo, nothing is sent. */
  finishOrder(
    order.payment === "Cash on delivery" ?
      "Demo only: nothing was sent. Use Send order via Messenger to really place it."
    : "Demo order placed with " +
        order.payment.replace(" (demo)", "") +
        " selected. No payment was processed and nothing was sent.",
  );
});

/* Copy the order text to the clipboard (with a fallback), then open Messenger. */
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    const box = document.createElement("textarea");
    box.value = text;
    box.style.position = "fixed";
    box.style.opacity = "0";
    document.body.append(box);
    box.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (e) {}
    box.remove();
    return copied;
  }
}

$("#msgOrder").addEventListener("click", async () => {
  const nameField = $("#customerName");
  const addressField = $("#customerAddress");
  if (!nameField.value.trim() || !addressField.value.trim()) {
    checkoutMessage("Add your name and delivery address first.");
    (!nameField.value.trim() ? nameField : addressField).focus();
    return;
  }

  const text = orderAsText(buildOrder());
  const copied = await copyText(text);
  checkoutMessage(
    copied ?
      "Order copied. Paste it into our Messenger chat to place it."
    : "Couldn’t copy automatically. Your order text is below, copy it into Messenger:\n" +
        text,
  );
  window.open(
    store.messengerUrl || "https://www.facebook.com",
    "_blank",
    "noopener",
  );
});

/* ==========================================================================
   11. CAROUSEL (the 3D lineup)
   `carousel.value` is the position along the row of products (0, 1, 2 ...).
   Dragging moves it freely; letting go snaps to the nearest product.
   ========================================================================== */

const carousel = $("#cf");
const COUNT = PRODUCTS.length;
const CAROUSEL_STIFFNESS = 110;

carousel.innerHTML = PRODUCTS.map(
  (product) => `
  <div class="fc" style="--c:${product.glow}">
    <img${product.rim ? ' class="rim"' : ""} src="${product.image}" alt="${product.name}" draggable="false">
    <div class="lab"><small>${product.brand}</small><b>${product.name}</b></div>
  </div>`,
).join("");
$("#cfd").innerHTML = PRODUCTS.map(() => "<i></i>").join("");

const slides = $$(".fc");
const dots = [...$("#cfd").children];
const carouselSpring = new Spring(0, { stiffness: CAROUSEL_STIFFNESS });
const slideWidth = () => slides[0].offsetWidth;

/* Shortest signed distance from slide i to position x, wrapping around the row. */
const wrappedDistance = (i, x) =>
  ((((i - x + COUNT / 2) % COUNT) + COUNT) % COUNT) - COUNT / 2;

let currentSlide = -1;
let carouselDrag = null;
let dragDistance = 0;
let lastActivity = 0;
let glowIndex = 0;

/* Update the text under the carousel when a new product is in front. */
function showSlideInfo(index) {
  currentSlide = index;
  const product = PRODUCTS[index];
  const infoBox = $("#fin");
  infoBox.classList.add("o"); // fades the old text out

  const glows = $$(".gl"); // two glow layers crossfade
  glowIndex ^= 1;
  glows[glowIndex].style.setProperty("--gc", product.glow);
  glows[glowIndex].classList.add("on");
  glows[1 - glowIndex].classList.remove("on");

  dots.forEach((dot, i) => dot.classList.toggle("on", i === index));
  $("#cfc").textContent =
    String(index + 1).padStart(2, "0") + " / " + String(COUNT).padStart(2, "0");

  setTimeout(
    () => {
      $("#fcat").textContent = product.category + " · " + product.brand;
      $("#fname").textContent = product.name;
      $("#fdesc").textContent = product.description;
      const sizeRow = $("#fsizes");
      sizeRow.dataset.id = product.id;
      sizeRow.setAttribute("aria-label", "Size for " + product.name);
      sizeRow.classList.remove("need");
      sizeRow.innerHTML = sizeButtonsHTML(product);
      $("#fprice").innerHTML = priceHTML(product);
      infoBox.classList.remove("o");
    },
    reducedMotion ? 0 : 220,
  );
}

/* Every frame: place each slide in 3D based on how far it is from the front. */
carouselSpring.onUpdate = (x) => {
  const width = slideWidth();
  slides.forEach((slide, i) => {
    const distance = wrappedDistance(i, x);
    const away = Math.abs(distance);
    const side = Math.sign(distance);
    const near = Math.min(away, 1);
    const shiftX =
      side * (near * width * 0.86 + Math.max(away - 1, 0) * width * 0.34);

    slide.style.transform = `translate(-50%,-50%) translateX(${shiftX}px) translateZ(${-away * 120}px) rotateY(${side * near * 50}deg) scale(${1 - Math.min(away, 3) * 0.035})`;
    slide.style.opacity = Math.max(0, 1 - Math.max(away - 0.2, 0) * 0.27);
    slide.style.zIndex = 100 - Math.round(away * 10);
    slide.style.setProperty("--o", Math.min(away, 1) * 0.3);
    slide.style.visibility = away > 3.4 ? "hidden" : "visible";
    slide.style.pointerEvents = away > 3.2 ? "none" : "auto";
  });

  const frontIndex = ((Math.round(x) % COUNT) + COUNT) % COUNT;
  if (frontIndex !== currentSlide) showSlideInfo(frontIndex);
};

/* Move forward (+1) or back (-1) by one product. */
function goBy(step) {
  lastActivity = Date.now();
  carouselSpring.setStiffness(CAROUSEL_STIFFNESS);
  carouselSpring.target = Math.round(carouselSpring.target) + step;
  if (reducedMotion) {
    carouselSpring.value = carouselSpring.target;
    carouselSpring.onUpdate(carouselSpring.value);
  }
}

carousel.addEventListener("pointerdown", (event) => {
  carousel.setPointerCapture(event.pointerId);
  carouselDrag = {
    startX: event.clientX,
    lastX: event.clientX,
    startValue: carouselSpring.value,
    lastTime: performance.now(),
    velocity: 0,
    dragging: false,
    slide: event.target.closest(".fc"),
  };
  dragDistance = 0;
  carouselSpring.freeze();
  carouselSpring.target = carouselSpring.value;
});

carousel.addEventListener("pointermove", (event) => {
  const drag = carouselDrag;
  if (!drag) return;
  const now = performance.now();
  dragDistance = Math.max(dragDistance, Math.abs(event.clientX - drag.startX));

  if (!drag.dragging) {
    if (dragDistance < 10) return; // still just a click
    drag.dragging = true;
    drag.startX = event.clientX;
    drag.lastX = event.clientX;
    drag.lastTime = now;
    drag.startValue = carouselSpring.value;
  }

  const pixelsPerSlide = slideWidth() * 0.62;
  const instantVelocity =
    (-(event.clientX - drag.lastX) /
      pixelsPerSlide /
      Math.max(now - drag.lastTime, 1)) *
    1000;
  drag.velocity = drag.velocity * 0.6 + instantVelocity * 0.4; // smooth out jitter
  drag.lastX = event.clientX;
  drag.lastTime = now;

  carouselSpring.value =
    drag.startValue - (event.clientX - drag.startX) / pixelsPerSlide;
  carouselSpring.target = carouselSpring.value;
  carouselSpring.onUpdate(carouselSpring.value);
});

function endCarouselDrag() {
  const drag = carouselDrag;
  if (!drag) return;
  lastActivity = Date.now();
  const clickedIndex = drag.slide ? slides.indexOf(drag.slide) : -1;
  const wasClick = dragDistance < 10;

  /* Clicking the front product opens its popup. */
  if (wasClick && clickedIndex > -1 && clickedIndex === currentSlide) {
    carouselDrag = null;
    openProduct(PRODUCTS[clickedIndex].id);
    return;
  }

  let landingSpot;
  if (wasClick) {
    /* Clicking a side product brings it to the front. */
    landingSpot = Math.round(
      clickedIndex < 0 ?
        carouselSpring.value
      : carouselSpring.value +
          wrappedDistance(clickedIndex, carouselSpring.value),
    );
  } else {
    /* A flick coasts a little further before settling. */
    const flick = Math.max(-4, Math.min(4, drag.velocity));
    landingSpot = Math.round(carouselSpring.value + project(flick, 0.995));
  }

  carouselSpring.setStiffness(CAROUSEL_STIFFNESS);
  carouselSpring.velocity = wasClick ? 0 : drag.velocity;
  carouselSpring.target = landingSpot;
  carouselDrag = null;
  if (reducedMotion) {
    carouselSpring.value = landingSpot;
    carouselSpring.onUpdate(landingSpot);
  }
}
carousel.addEventListener("pointerup", endCarouselDrag);
carousel.addEventListener("pointercancel", endCarouselDrag);

/* Arrow keys, sideways trackpad scroll, arrow buttons, dots. */
carousel.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") goBy(1);
  if (event.key === "ArrowLeft") goBy(-1);
});

let lastWheelTime = 0;
carousel.addEventListener(
  "wheel",
  (event) => {
    const sideways =
      Math.abs(event.deltaX) > Math.abs(event.deltaY) &&
      Math.abs(event.deltaX) > 25;
    if (!sideways) return;
    event.preventDefault();
    if (Date.now() - lastWheelTime > 320) {
      lastWheelTime = Date.now();
      goBy(Math.sign(event.deltaX));
    }
  },
  { passive: false },
);

$("#cfp").onclick = () => goBy(-1);
$("#cfx").onclick = () => goBy(1);
dots.forEach(
  (dot, i) =>
    (dot.onclick = () => {
      lastActivity = Date.now();
      carouselSpring.setStiffness(CAROUSEL_STIFFNESS);
      carouselSpring.target =
        Math.round(carouselSpring.target) +
        wrappedDistance(i, carouselSpring.target);
    }),
);

$("#fadd").onclick = () =>
  addToBag(PRODUCTS[currentSlide].id, pickedSize[PRODUCTS[currentSlide].id]);
$("#fview").onclick = () => openProduct(PRODUCTS[currentSlide].id);

/* Auto-advance every 2 seconds, but only while it is on screen and nobody is using it. */
let carouselVisible = true;
new IntersectionObserver(
  (entries) => (carouselVisible = entries[0].isIntersecting),
).observe(carousel);
setInterval(() => {
  const idle = Date.now() - lastActivity > 1500;
  const busy =
    carouselDrag || popup.open || carousel.matches(":hover,:focus-within");
  if (!reducedMotion && carouselVisible && !document.hidden && !busy && idle)
    goBy(1);
}, 2000);

carouselSpring.onUpdate(0);

/* ==========================================================================
   12. PRODUCT POPUP
   ========================================================================== */

/* ---- price (changes if a custom print is switched on) ---- */
function updatePopupPrice() {
  const product = findProduct(popupState.id);
  const fee = popupState.printOn && CUSTOM_FEE ? CUSTOM_FEE : 0;
  $("#pdPrice").innerHTML =
    priceHTML(product, fee) +
    (fee ? " with print" : "") +
    (product.onSale ?
      ` <span class="sale-badge inline">−${CHRISTMAS_SALE.percent}% ${CHRISTMAS_SALE.title}</span>`
    : "");
}

/* ---- photos: cut-out first, original photo second; click to zoom ---- */
let popupImages = [];

function showPopupImage(index) {
  const image = popupImages[index];
  const element = $("#pdImg");
  element.src = image.src;
  element.alt = image.alt;
  element.style.transformOrigin = "";
  element.classList.toggle("rim", !!image.rim);
  $("#pdFrame").classList.toggle("photo", image.photo);
  $("#pdFrame").classList.remove("zoom");
  $$("#pdThumbs button").forEach((button, i) => {
    button.classList.toggle("on", i === index);
    button.setAttribute("aria-pressed", i === index);
  });
}

function setPopupGallery(product) {
  popupImages = [
    { src: product.image, alt: product.name, photo: false, rim: !!product.rim },
  ];
  if (product.photo)
    popupImages.push({
      src: product.photo,
      alt: product.name + ", original photo",
      photo: true,
    });

  const thumbs = $("#pdThumbs");
  thumbs.hidden = popupImages.length < 2;
  thumbs.innerHTML =
    popupImages.length > 1 ?
      popupImages
        .map(
          (image, i) =>
            `<button type="button" data-i="${i}" aria-label="Photo ${i + 1} of ${popupImages.length}"><img src="${image.src}" alt="" loading="lazy"></button>`,
        )
        .join("")
    : "";
  showPopupImage(0);
}

$("#pdThumbs").onclick = (event) => {
  const button = event.target.closest("button");
  if (button) showPopupImage(+button.dataset.i);
};

{
  const image = $("#pdImg");
  const frame = $("#pdFrame");
  const toggleZoom = () => frame.classList.toggle("zoom");

  image.tabIndex = 0;
  image.setAttribute("role", "button");
  image.addEventListener("click", toggleZoom);
  image.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      toggleZoom();
    }
  });
  image.addEventListener("pointermove", (event) => {
    // zoom follows the pointer
    if (!frame.classList.contains("zoom")) return;
    const box = image.getBoundingClientRect();
    image.style.transformOrigin =
      ((event.clientX - box.left) / box.width) * 100 +
      "% " +
      ((event.clientY - box.top) / box.height) * 100 +
      "%";
  });
}

/* ---- colour dots (for products that come in several colours) ---- */
function showPopupColors(product) {
  const group = COLOR_GROUPS.find((g) => g.ids.includes(product.id));
  $("#pdColorSec").hidden = !group;
  if (!group) return;

  $("#pdColorName").textContent = group.names[product.id];
  $("#pdColors").innerHTML = group.ids
    .map(
      (id) =>
        `<button type="button" role="radio" data-id="${id}" aria-label="${group.names[id]}" aria-checked="${id === product.id}" class="${id === product.id ? "on" : ""}" style="background:${group.swatches[id]}"></button>`,
    )
    .join("");
}

$("#pdColors").onclick = (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const newId = +button.dataset.id;
  if (newId === popupState.id) return;
  if (pickedSize[popupState.id]) pickedSize[newId] = pickedSize[popupState.id]; // keep the size
  openProduct(newId);
};

/* ---- "Sold out" / "Only 2 left" line ---- */
function updatePopupStock() {
  const product = findProduct(popupState.id);
  const size = pickedSize[product.id];
  const stock = size ? stockOf(product.id, size) : null;
  const allSoldOut = product.sizes.every((s) => stockOf(product.id, s) === 0);
  const lowAt = store.lowStockAt || 3;

  let text = "";
  if (allSoldOut) text = "Sold out";
  else if (size && stock === 0) text = "Sold out in size " + size;
  else if (size && stock !== null && stock <= lowAt)
    text = `Hurry! Only ${stock} left in size ${size}`;

  const line = $("#pdStock");
  line.textContent = text;
  line.hidden = !text;
  line.classList.toggle("warn", !!text);
  $("#pdAdd").disabled = allSoldOut;
}

/* ---- "Pair it with ..." suggestions ---- */
function showPopupPairs(product) {
  const isBottom = product.category === "Bottoms";
  const suggestions = PRODUCTS.filter(
    (other) => (other.category === "Bottoms") !== isBottom,
  ).slice(0, 3);

  $("#pdPairT").textContent =
    isBottom ? "Pair it with a tee" : "Complete the fit";
  $("#pdBundle").textContent =
    store.bundlePercent ?
      `Save ${store.bundlePercent}% when your bag has a tee and bottoms`
    : "";
  $("#pdPairs").innerHTML = suggestions
    .map(
      (other) =>
        `<button type="button" class="pair" data-id="${other.id}"><img src="${other.image}" alt="" loading="lazy"><span>${other.name}</span><small>${peso(other.price)}</small></button>`,
    )
    .join("");
}
$("#pdPairs").onclick = (event) => {
  const button = event.target.closest(".pair");
  if (button) openProduct(+button.dataset.id);
};

/* ---- size chart + product details ---- */
function highlightChartRow() {
  const size = pickedSize[popupState.id];
  $$("#pdChart tbody tr").forEach((row) =>
    row.classList.toggle("sel", row.firstElementChild.textContent === size),
  );
}

function showPopupChartAndDetails(product) {
  const chart =
    (store.sizeCharts && store.sizeCharts[product.id]) ||
    SIZE_CHARTS[product.chartType];
  const chartBox = $("#pdChartWrap");
  chartBox.hidden = false;
  chartBox.open = false;

  if (chart) {
    const head =
      "<thead><tr>" +
      chart.cols.map((col) => `<th>${col}</th>`).join("") +
      "</tr></thead>";
    const body =
      "<tbody>" +
      chart.rows
        .map(
          (row) =>
            `<tr class="${product.sizes.includes(row[0]) ? "mine" : ""}">` +
            row.map((cell) => `<td>${cell}</td>`).join("") +
            "</tr>",
        )
        .join("") +
      "</tbody>";
    $("#pdChart").innerHTML = head + body;
    $("#pdChartNote").textContent =
      typeof chart.note === "function" ? chart.note(product) : chart.note || "";
  } else {
    $("#pdChart").innerHTML = "";
    $("#pdChartNote").textContent =
      "We don’t have measurements for this piece yet. Message us and we’ll send them before you order.";
  }
  highlightChartRow();

  const detailsBox = $("#pdInfoWrap");
  detailsBox.hidden = !product.details;
  if (product.details) {
    $("#pdInfo").innerHTML = product.details
      .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
      .join("");
  }
}

/* ---- custom print (tees only) ---- */
$("#cuInks").innerHTML = PRINT_INKS.map(
  ([name, colour], i) =>
    `<button type="button" role="radio" data-i="${i}" aria-label="${name}" aria-checked="${i === 0}" class="${i === 0 ? "on" : ""}" style="background:${colour}"></button>`,
).join("");

/* Keep the text safe: no characters that could break the order text, upper case. */
const cleanPrintText = (value) =>
  value
    .replace(/[|~<>&"'`\\]/g, "")
    .replace(/\s+/g, " ")
    .trimStart()
    .toUpperCase();

function updatePrintPreview() {
  const text = cleanPrintText($("#cuText").value);
  const [inkName, inkColour] = PRINT_INKS[popupState.inkIndex];
  $("#cuPrevT").textContent = text || "YOUR TEXT";
  $("#cuPrevT").style.color = inkColour;
  $("#cuPrev").style.background =
    popupState.inkIndex === 2 ? "var(--lift)" : ""; // black ink needs a light backdrop
  $("#cuCount").textContent = text.length + " / 12";
  $("#cuInkName").textContent = inkName;
}

$("#cuOn").onchange = (event) => {
  popupState.printOn = event.target.checked;
  $("#cuBody").hidden = !popupState.printOn;
  updatePopupPrice();
  if (popupState.printOn) $("#cuText").focus();
};
$("#cuText").oninput = (event) => {
  event.target.value = cleanPrintText(event.target.value);
  updatePrintPreview();
};
$("#cuPlace").onclick = (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  popupState.placement = button.dataset.v;
  $$("#cuPlace button").forEach((other) => {
    other.classList.toggle("on", other === button);
    other.setAttribute("aria-checked", other === button);
  });
};
$("#cuInks").onclick = (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  popupState.inkIndex = +button.dataset.i;
  $$("#cuInks button").forEach((other) => {
    other.classList.toggle("on", other === button);
    other.setAttribute("aria-checked", other === button);
  });
  updatePrintPreview();
};

/* ---- open the popup for a product ---- */
function openProduct(id) {
  const product = findProduct(id);
  Object.assign(popupState, {
    id,
    printOn: false,
    placement: "Chest",
    inkIndex: 0,
  });

  setPopupGallery(product);
  $("#pdCat").textContent = product.category + " · " + product.brand;
  $("#pdName").textContent = product.name;
  $("#pdDesc").textContent = product.description;

  const sizeRow = $("#pdSizes");
  sizeRow.dataset.id = id;
  sizeRow.innerHTML = sizeButtonsHTML(product);
  sizeRow.classList.remove("need");

  /* Reset the custom-print form (tees only). */
  $("#pdCustom").hidden = product.category === "Bottoms";
  $("#cuOn").checked = false;
  $("#cuBody").hidden = true;
  $("#cuText").value = "";
  $$("#cuPlace button").forEach((button) => {
    const selected = button.dataset.v === "Chest";
    button.classList.toggle("on", selected);
    button.setAttribute("aria-checked", selected);
  });
  $$("#cuInks button").forEach((button, i) => {
    button.classList.toggle("on", i === 0);
    button.setAttribute("aria-checked", i === 0);
  });

  updatePopupPrice();
  updatePrintPreview();
  showPopupChartAndDetails(product);
  showPopupColors(product);
  updatePopupStock();
  showPopupPairs(product);
  updateSavedUI();

  if (!popup.open) popup.showModal();
  popup.scrollTop = 0;
}

$("#pdAdd").onclick = () => {
  const product = findProduct(popupState.id);
  let printCode = "";

  if (popupState.printOn) {
    const text = cleanPrintText($("#cuText").value).trim();
    if (!text) {
      say("Type the text for your print");
      $("#cuText").focus();
      vibrate(14);
      return;
    }
    printCode =
      popupState.placement +
      "~" +
      PRINT_INKS[popupState.inkIndex][0] +
      "~" +
      text;
  }

  if (addToBag(product.id, pickedSize[product.id], printCode)) popup.close();
};

$("#pdWish").onclick = () => toggleWish(popupState.id);
$("#pdX").onclick = () => popup.close();
popup.addEventListener("click", (event) => {
  if (event.target === popup) popup.close();
});
$("#pdSg").onclick = () => sizeGuide.showModal();

/* ==========================================================================
   13. PAGE EXTRAS
   ========================================================================== */

/* Newsletter: really sends, or opens an email. Never fakes a thank-you. */
$("#nl").onsubmit = async (event) => {
  event.preventDefault();
  const form = event.target;
  const email = form.querySelector("input").value.trim();
  const message = $("#nlmsg");

  if (store.newsletterEndpoint) {
    try {
      const response = await fetch(store.newsletterEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          email,
          source: "vox-site",
          at: new Date().toISOString(),
        }),
      });
      if (!response.ok) throw new Error(response.status);
      message.textContent = "Thanks, you’re on the list.";
      form.reset();
    } catch (error) {
      message.textContent =
        "That didn’t go through. Please try again in a moment.";
    }
    return;
  }

  location.href =
    "mailto:" +
    (store.contactEmail || "") +
    "?subject=" +
    encodeURIComponent("Add me to the VOX drop list") +
    "&body=" +
    encodeURIComponent("Please add " + email + " to the VOX Clothing list.");
  message.textContent =
    "Your email app should open. Send the message and we’ll add you.";
}