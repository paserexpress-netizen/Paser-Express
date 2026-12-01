/* Logika website Paser Express. Data ada di js/data.js */

const rupiah = (n) => "Rp" + n.toLocaleString("id-ID");
const ribu = (n) => n / 1000 + "rb";
const waLink = (teks) =>
  "https://wa.me/" + KONTAK.whatsapp + (teks ? "?text=" + encodeURIComponent(teks) : "");
const labelJadwal = (j) => `${j.jam} · ${j.dari} → ${j.ke} (${j.via}) · ${ribu(j.harga)}`;

/* ---------- kontak ---------- */
const sapaan = "Halo Paser Express, saya mau tanya jadwal travel.";
document.querySelectorAll("[data-wa]").forEach((a) => {
  a.href = waLink(sapaan);
  a.target = "_blank";
  a.rel = "noopener";
});
document.querySelectorAll("[data-wa-num]").forEach((el) => (el.textContent = KONTAK.whatsappTampil));
document.getElementById("ig").href = "https://instagram.com/" + KONTAK.instagram;
document.getElementById("tahun").textContent = new Date().getFullYear();

/* ---------- tab + daftar jadwal ---------- */
const tabs = document.getElementById("tabs");
const daftar = document.getElementById("daftar-jadwal");
const pilihan = [["semua", "Semua"], ...Object.entries(GRUP).map(([k, g]) => [k, g.nama])];

pilihan.forEach(([key, nama], i) => {
  const b = document.createElement("button");
  b.className = "tab";
  b.type = "button";
  b.role = "tab";
  b.textContent = nama;
  b.setAttribute("aria-selected", i === 0);
  b.onclick = () => {
    tabs.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-selected", t === b));
    tampilkan(key);
  };
  tabs.appendChild(b);
});

function tampilkan(filter) {
  daftar.innerHTML = "";
  Object.entries(GRUP).forEach(([key, g]) => {
    if (filter !== "semua" && filter !== key) return;
    const judul = document.createElement("div");
    judul.className = "grp-title";
    judul.innerHTML = `${g.nama}<small>${g.ket}</small>`;
    daftar.appendChild(judul);

    JADWAL.forEach((j, idx) => {
      if (j.grup !== key) return;
      const r = document.createElement("div");
      r.className = "row";
      r.tabIndex = 0;
      r.setAttribute("role", "button");
      r.setAttribute("aria-label", "Pesan " + labelJadwal(j));
      r.innerHTML = `
        <div class="time">${j.jam}</div>
        <div class="route">${j.dari}<span class="arr">→</span>${j.ke}</div>
        <span class="via">${j.via}</span>
        <div class="price ${j.harga >= 400000 ? "hi" : ""}"><small>mulai</small>${ribu(j.harga)}</div>`;
      const pilih = () => {
        selectJadwal.value = idx;
        hitungTotal();
        document.getElementById("pesan").scrollIntoView();
        selectJadwal.focus({ preventScroll: true });
      };
      r.onclick = pilih;
      r.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), pilih());
      daftar.appendChild(r);
    });
  });
}

/* ---------- form pemesanan ---------- */
const form = document.getElementById("form-pesan");
const selectJadwal = document.getElementById("pilih-jadwal");
const inputTanggal = document.getElementById("tanggal");
const totalEl = document.getElementById("total");
const errEl = document.getElementById("err");

selectJadwal.innerHTML =
  `<option value="">Pilih jadwal</option>` +
  JADWAL.map((j, i) => `<option value="${i}">${labelJadwal(j)}</option>`).join("");

const hariIni = new Date();
hariIni.setMinutes(hariIni.getMinutes() - hariIni.getTimezoneOffset());
inputTanggal.min = inputTanggal.value = hariIni.toISOString().slice(0, 10);

function hitungTotal() {
  const j = JADWAL[selectJadwal.value];
  const seat = Math.max(1, parseInt(form.seat.value) || 1);
  totalEl.innerHTML = j ? `Perkiraan total: <b>${rupiah(j.harga * seat)}</b> (${seat} seat × mulai ${rupiah(j.harga)})` : "";
}
form.addEventListener("input", (e) => {
  e.target.classList.remove("invalid");
  hitungTotal();
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const wajib = [selectJadwal, inputTanggal, form.seat, form.nama, form.jemput];
  const kosong = wajib.filter((el) => !el.value.trim() || !el.checkValidity());
  wajib.forEach((el) => el.classList.toggle("invalid", kosong.includes(el)));
  if (kosong.length) {
    errEl.textContent = "Lengkapi dulu kolom yang ditandai merah.";
    kosong[0].focus();
    return;
  }
  errEl.textContent = "";

  const j = JADWAL[selectJadwal.value];
  const seat = parseInt(form.seat.value);
  const tgl = new Date(inputTanggal.value + "T00:00").toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  const pesan = [
    "Halo Paser Express, saya mau pesan travel:",
    "",
    `Rute    : ${j.dari} → ${j.ke}`,
    `Jam     : ${j.jam} (${j.via})`,
    `Tanggal : ${tgl}`,
    `Seat    : ${seat} orang`,
    `Nama    : ${form.nama.value.trim()}`,
    `Jemput  : ${form.jemput.value.trim()}`,
    form.catatan.value.trim() ? `Catatan : ${form.catatan.value.trim()}` : null,
    "",
    `Perkiraan total: ${rupiah(j.harga * seat)}`,
    "Mohon konfirmasi ketersediaan seat. Terima kasih.",
  ].filter((x) => x !== null).join("\n");

  window.open(waLink(pesan), "_blank", "noopener");
});

tampilkan("semua");

/* ---------- PWA: bisa di-install di HP ---------- */
if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
