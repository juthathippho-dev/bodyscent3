/* ==========================================================
   Body Scent — script.js (shared by all pages)
   Each section runs only if its elements exist on the page.
   ========================================================== */

const ORDER_ENDPOINT =
  "https://script.google.com/macros/s/AKfycbyZ6I-T_Ujk5ZSXB-wNc6sPkddeql45TyCE_khsvYPCTUH_vlJr1bPG1tGIkFeQ5MDIlA/exec";

const ORDERS_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vQaPgqYLHtVzS5ozbLRpaojI_fm9j64j_Ns28wzEykfn1GyKfYKlPCnmw3SL5RJGOiyzd9JvDN2C8xd/pub?gid=0&single=true&output=csv";

const MOODS = [
  { key: "all", label: "ทั้งหมด" },
  { key: "fresh", label: "Fresh" },
  { key: "sweet", label: "Sweet" },
  { key: "confident", label: "Confident" },
  { key: "romance", label: "Romance" },
];

document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("product-list")) initProductPage();
  if (document.getElementById("orderForm")) initOrderPage();
  if (document.getElementById("ordersTable")) initAdminPage();
});

/* ----------------------------------------------------------
   1) product.html — cards + mood filter
   ---------------------------------------------------------- */
function initProductPage() {
  const filterBar = document.getElementById("filter-bar");
  const list = document.getElementById("product-list");
  let products = [];

  const params = new URLSearchParams(window.location.search);
  let activeMood = (params.get("mood") || "all").toLowerCase();
  if (!MOODS.some((m) => m.key === activeMood)) activeMood = "all";

  buildFilterButtons();

  fetch("products.json")
    .then((res) => {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then((data) => {
      products = data;
      renderProducts();
    })
    .catch((error) => {
      console.error(error);
      list.innerHTML = "";
      list.appendChild(makeEmptyState("โหลดข้อมูลสินค้าไม่สำเร็จ กรุณารีเฟรชหน้านี้"));
    });

  function buildFilterButtons() {
    if (!filterBar) return;
    filterBar.innerHTML = "";
    MOODS.forEach((m) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-btn";
      btn.textContent = m.label;
      btn.dataset.mood = m.key;
      btn.addEventListener("click", () => {
        activeMood = m.key;
        syncUrl();
        updateActiveButton();
        renderProducts();
      });
      filterBar.appendChild(btn);
    });
    updateActiveButton();
  }

  function updateActiveButton() {
    if (!filterBar) return;
    filterBar.querySelectorAll("button").forEach((btn) => {
      const on = btn.dataset.mood === activeMood;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function syncUrl() {
    const url = new URL(window.location.href);
    if (activeMood === "all") url.searchParams.delete("mood");
    else url.searchParams.set("mood", activeMood);
    window.history.replaceState(null, "", url);
  }

  function renderProducts() {
    list.innerHTML = "";
    const shown =
      activeMood === "all"
        ? products
        : products.filter((p) => p.mood === activeMood);

    if (shown.length === 0) {
      list.appendChild(makeEmptyState("ยังไม่มีสินค้าในหมวดนี้"));
      return;
    }
    shown.forEach((p) => list.appendChild(makeCard(p)));
  }

  function makeEmptyState(text) {
    const div = document.createElement("p");
    div.className = "empty-state";
    div.textContent = text;
    return div;
  }

  function makeCard(p) {
    const moodLabel = (MOODS.find((m) => m.key === p.mood) || {}).label || p.mood;
    const sizeText = p.size || (p.type === "rollon" ? "โรลออน" : "");

    const card = document.createElement("article");
    card.className = "product-card mood-" + p.mood;
    card.dataset.mood = p.mood;

    const imgWrap = document.createElement("div");
    imgWrap.className = "product-card__image";
    const img = document.createElement("img");
    img.src = p.image;
    img.alt = p.name;
    img.loading = "lazy";
    imgWrap.appendChild(img);

    const mood = document.createElement("span");
    mood.className = "mood-dot product-card__mood";
    mood.textContent = moodLabel;

    const title = document.createElement("h3");
    title.textContent = p.name;

    const desc = document.createElement("p");
    desc.className = "product-card__desc";
    desc.textContent = sizeText;

    const footer = document.createElement("div");
    footer.className = "product-card__footer";

    const price = document.createElement("span");
    price.className = "price";
    price.textContent = Number(p.price).toLocaleString("th-TH") + " ";
    const unit = document.createElement("small");
    unit.textContent = "บาท";
    price.appendChild(unit);

    const buy = document.createElement("a");
    buy.className = "btn btn--small";
    buy.textContent = "สั่งซื้อ";
    buy.href =
      "order.html?item=" +
      encodeURIComponent(p.name) +
      "&price=" +
      encodeURIComponent(p.price);

    footer.append(price, buy);
    card.append(imgWrap, mood, title, desc, footer);
    return card;
  }
}

/* ----------------------------------------------------------
   2) order.html — prefill #items and #total, then submit
   ---------------------------------------------------------- */
function initOrderPage() {
  const form = document.getElementById("orderForm");
  const itemsInput = document.getElementById("items");
  const totalInput = document.getElementById("total");

  // Read item + price from the URL and fill BOTH fields immediately
  const params = new URLSearchParams(window.location.search);
  const item = params.get("item");
  const price = params.get("price");
  if (item !== null && itemsInput) itemsInput.value = item;
  if (price !== null && totalInput) totalInput.value = price;

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const payload = {
      customerName: document.getElementById("customerName").value.trim(),
      contact: document.getElementById("contact").value.trim(),
      items: document.getElementById("items").value.trim(),
      total: document.getElementById("total").value.trim(),
      note: document.getElementById("note").value.trim(),
    };

    fetch(ORDER_ENDPOINT, {
      method: "POST",
      body: JSON.stringify(payload),
    })
      .then(() => {
        window.location.href = "thankyou.html";
      })
      .catch((error) => {
        console.error(error);
        alert("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
      });
  });
}

/* ----------------------------------------------------------
   3) admin.html — load CSV, parse by hand, newest first
   ---------------------------------------------------------- */
function initAdminPage() {
  const tbody = document.querySelector("#ordersTable tbody");
  if (!tbody) return;

  setMessageRow("กำลังโหลดข้อมูล...");

  fetch(ORDERS_CSV_URL)
    .then((res) => {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.text();
    })
    .then((text) => {
      const rows = parseCSV(text).filter((r) => r.some((c) => c.trim() !== ""));
      const dataRows = rows.slice(1); // first row is the header
      dataRows.reverse(); // sheet appends new orders at the bottom → newest first

      if (dataRows.length === 0) {
        setMessageRow("ยังไม่มีรายการสั่งซื้อ");
        return;
      }

      tbody.innerHTML = "";
      dataRows.forEach((row) => {
        const tr = document.createElement("tr");
        for (let i = 0; i < 6; i++) {
          const td = document.createElement("td");
          let value = (row[i] || "").trim();
          if (i === 4 && value !== "" && !isNaN(Number(value))) {
            value = Number(value).toLocaleString("th-TH") + " บาท";
          }
          td.textContent = value;
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      });
    })
    .catch((error) => {
      console.error(error);
      setMessageRow("โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้านี้");
    });

  function setMessageRow(text) {
    tbody.innerHTML = "";
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.textContent = text;
    tr.appendChild(td);
    tbody.appendChild(tr);
  }
}

/* Minimal CSV parser: handles quoted fields, escaped quotes ("")
   and line breaks inside quotes. Returns an array of row arrays. */
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1); // strip BOM

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }

  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}
