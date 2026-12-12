// data awal (object & array)
const AKUN_ADMIN = { username: "ikmaliya", password: "241091700581", nama: "IkmaliyaSport", role: "admin" };
const REKENING = { bank: "SEABANK", nomor: "901720903386", nama: "Neng Ikmaliyatussa'adiah" }; 
const NAMA_BAYAR = { tunai: "💵 Tunai", qris: "📱 QRIS", transfer: "🏦 Transfer Bank" };
const KONTAK = { wa: "6281386088210", ig: "https://www.instagram.com/_ikmaliyaa/" };

// halaman yg boleh dibuka tiap role
const HALAMAN = {
  "index.html": ["admin"], "produk.html": ["admin"], "laporan.html": ["admin"],
  "transaksi.html": ["admin", "customer"], "pesanan.html": ["admin", "customer"]
};

const PRODUK_AWAL = [
  { id: 1, kode: "BL-001", nama: "Bola Futsal", kategori: "Bola", harga: 185000, stok: 20, stokMin: 5 },
  { id: 2, kode: "BL-002", nama: "Bola Basket", kategori: "Bola", harga: 250000, stok: 12, stokMin: 5 },
  { id: 3, kode: "RK-001", nama: "Raket Badminton", kategori: "Raket", harga: 320000, stok: 4, stokMin: 5 },
  { id: 4, kode: "SP-001", nama: "Sepatu Lari", kategori: "Sepatu", harga: 475000, stok: 8, stokMin: 3 },
  { id: 5, kode: "PK-001", nama: "Jersey Olahraga", kategori: "Pakaian", harga: 120000, stok: 30, stokMin: 10 },
  { id: 6, kode: "FT-001", nama: "Dumbbell 5 Kg", kategori: "Fitness", harga: 150000, stok: 0, stokMin: 4 },
  { id: 7, kode: "AK-001", nama: "Botol Minum", kategori: "Aksesoris", harga: 45000, stok: 25, stokMin: 8 }
];

// fungsi-fungsi bantu
function ambil(kunci, awal) { return JSON.parse(localStorage.getItem(kunci)) || awal; }
function simpan(kunci, data) { localStorage.setItem(kunci, JSON.stringify(data)); }

const ambilProduk = () => ambil("sz_produk", PRODUK_AWAL);
const ambilTransaksi = () => ambil("sz_transaksi", []);
const ambilAkun = () => [AKUN_ADMIN].concat(ambil("sz_akun", [])); // admin dari kode, customer dari localstorage
const transaksiSah = () => ambilTransaksi().filter(t => t.status === "Selesai"); // cuma yg selesai yg dihitung
const rupiah = n => "Rp" + Number(n).toLocaleString("id-ID");
const formatTgl = d => d.toLocaleDateString("sv-SE"); // hasilnya yyyy-mm-dd
const aman = teks => $("<div>").text(teks).html().replace(/"/g, "&quot;"); // biar input ga kebaca sbg html

function notifikasi(pesan, gagal) { // pesan kecil di pojok (jquery)
  $(".toast").remove();
  $("<div>", { class: "toast" + (gagal ? " gagal" : ""), text: pesan }).appendTo("body").fadeIn(200).delay(1800).fadeOut(400);
}

// link whatsapp, pesannya keisi otomatis
const linkWa = pesan => "https://wa.me/" + KONTAK.wa + "?text=" + encodeURIComponent(pesan);

// tampilan bayar: qris / transfer / tunai
function panelBayar(cara, total, customer) {
  if (cara === "qris") {
    return `<div class="qris">
      <img src="img/qris.jpeg" alt="QRIS" onerror="this.outerHTML='<p class=info-bayar>Foto QRIS belum ada di folder img</p>'">
      <p>Scan QR lalu bayar <strong>${rupiah(total)}</strong></p></div>`;
  }
  if (cara === "transfer") {
    return `<div class="rekening"><p>Transfer tepat <strong>${rupiah(total)}</strong> ke:</p>
      <p class="no-rek"><b>${REKENING.bank}</b> ${REKENING.nomor}<br>a.n. ${REKENING.nama}</p></div>`;
  }
  return `<p class="info-bayar">${customer ? "Bayar tunai saat mengambil pesanan di toko." : "Terima uang tunai dari pelanggan."}</p>`;
}

// cek login & hak akses
const file = location.pathname.split("/").pop() || "index.html";
const sesi = JSON.parse(sessionStorage.getItem("sz_sesi")); // disimpan per tab, jadi admin & customer bisa login bareng di tab beda
const beranda = role => (role === "admin" ? "index.html" : "transaksi.html");
let akses = true;
let halamanRefresh = null; // diisi tiap halaman biar bisa refresh sendiri

// selection: boleh buka halaman ini ga?
if (file === "login.html") {
  if (sesi) { location.replace(beranda(sesi.role)); akses = false; }
} else if (!sesi) {
  location.replace("login.html"); akses = false;
} else if (HALAMAN[file] && !HALAMAN[file].includes(sesi.role)) {
  location.replace(beranda(sesi.role)); akses = false;
}

// itung pesanan masuk yg belum dikonfirmasi (buat notif admin)
function jumlahBaru() {
  if (sesi.role !== "admin") return 0;
  return ambilTransaksi().filter(t => t.jenis === "online" && t.status === "Menunggu").length;
}
let terakhir = 0;
function segarkanLencana() {
  terakhir = jumlahBaru();
  $("#lencana").text(terakhir).toggleClass("ada", terakhir > 0);
}

// bikin menu sesuai role
if (akses && file !== "login.html") {
  const menu = sesi.role === "admin"
    ? [["index.html", "Dashboard"], ["produk.html", "Produk & Stok"], ["transaksi.html", "Kasir"], ["pesanan.html", "Pesanan"], ["laporan.html", "Laporan"]]
    : [["transaksi.html", "Belanja"], ["pesanan.html", "Pesanan Saya"]];
  const akun = ambilAkun().find(a => a.username === sesi.username) || sesi;

  $("#navigasi").html(
    menu.map(m => `<a href="${m[0]}" class="${m[0] === file ? "aktif" : ""}">${m[1]}${m[0] === "pesanan.html" ? ' <span class="lencana" id="lencana"></span>' : ""}</a>`).join("") +
    `<span class="user-info">${aman(akun.nama)} <small class="peran">${sesi.role}</small></span>
     <button type="button" class="btn btn-kecil btn-garis" id="keluar">Keluar</button>`
  );
  segarkanLencana();

  $("#keluar").on("click", function () {
    sessionStorage.removeItem("sz_sesi");
    location.href = "login.html";
  });

  // kalau customer pesan di tab lain, admin langsung dapet notif
  $(window).on("storage", function (e) {
    if (e.originalEvent.key !== "sz_transaksi" && e.originalEvent.key !== "sz_produk") return;
    const sebelum = terakhir;
    segarkanLencana();
    if (terakhir > sebelum) notifikasi("🔔 Pesanan baru masuk dari customer");
    if (halamanRefresh) halamanRefresh();
  });
}

// dom + eventlistener: tombol menu di hp
const tombolMenu = document.getElementById("tombolMenu");
if (tombolMenu) {
  tombolMenu.addEventListener("click", () => document.getElementById("navigasi").classList.toggle("buka"));
}

// kontak wa & ig di footer, tampilannya ikon aja
const linkIg = KONTAK.ig.trim().startsWith("http") ? KONTAK.ig.trim() : "https://instagram.com/" + KONTAK.ig.trim(); // bisa diisi username atau link
const ikonWa = '<svg viewBox="0 0 24 24"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/><path transform="translate(6.6 6.6) scale(.45)" d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>';
const ikonIg = '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>';
$(".footer").prepend(`<div class="kontak">
  <a href="${linkWa("Halo IkmaliyaSport, saya mau tanya.")}" target="_blank" rel="noopener" title="WhatsApp" aria-label="WhatsApp">${ikonWa}</a>
  <a href="${linkIg}" target="_blank" rel="noopener" title="Instagram" aria-label="Instagram">${ikonIg}</a></div>`);

// halaman login & daftar
if (akses && document.getElementById("formLogin")) {

  $("#tabLogin, #tabDaftar").on("click", function () {
    const daftar = this.id === "tabDaftar";
    $("#formLogin").toggle(!daftar);
    $("#formDaftar").toggle(daftar);
    $("#tabLogin").toggleClass("aktif", !daftar);
    $("#tabDaftar").toggleClass("aktif", daftar);
  });

  // validasi form login
  $("#formLogin").on("submit", function (e) {
    e.preventDefault();
    const user = $("#loginUser").val().trim().toLowerCase();
    const pass = $("#loginPass").val();
    $("#errorLoginUser").text(user ? "" : "Username wajib diisi.");
    $("#errorLoginPass").text(pass ? "" : "Password wajib diisi.");
    if (!user || !pass) return;

    const akun = ambilAkun().find(a => a.username === user && a.password === pass);
    $("#errorLogin").text(akun ? "" : "Username atau password salah.");
    if (!akun) return;

    sessionStorage.setItem("sz_sesi", JSON.stringify({ username: akun.username, nama: akun.nama, role: akun.role }));
    location.href = beranda(akun.role);
  });

  // validasi form daftar (khusus customer)
  $("#formDaftar").on("submit", function (e) {
    e.preventDefault();
    const nama = $("#daftarNama").val().trim();
    const user = $("#daftarUser").val().trim().toLowerCase();
    const pass = $("#daftarPass").val();
    const error = {
      Nama: nama.length < 3 ? "Nama minimal 3 huruf." : "",
      User: !/^[a-z0-9_]{4,}$/.test(user) ? "Username minimal 4 karakter (huruf kecil, angka, _)."
          : ambilAkun().some(a => a.username === user) ? "Username sudah dipakai." : "",
      Pass: pass.length < 6 ? "Password minimal 6 karakter." : "",
      Ulang: $("#daftarUlang").val() !== pass ? "Konfirmasi password tidak sama." : ""
    };
    for (const k in error) $("#errorDaftar" + k).text(error[k]);
    if (Object.values(error).some(pesan => pesan)) return;

    const customer = ambil("sz_akun", []);
    customer.push({ username: user, password: pass, nama: nama, role: "customer" });
    simpan("sz_akun", customer);
    this.reset();
    $("#tabLogin").click();
    $("#loginUser").val(user);
    $("#loginPass").val("").focus();
    notifikasi("Akun berhasil dibuat. Silakan masuk.");
  });
}

// halaman dashboard
if (akses && document.getElementById("grafik")) {
  function tampilDashboard() {
    const produk = ambilProduk();
    const sah = transaksiSah();
    const hariIni = sah.filter(t => t.tanggal === formatTgl(new Date()));

    $("#totalProduk").text(produk.length);
    $("#totalStok").text(produk.reduce((jumlah, p) => jumlah + p.stok, 0));
    $("#transaksiHariIni").text(hariIni.length);
    $("#omzetHariIni").text(rupiah(hariIni.reduce((jumlah, t) => jumlah + t.total, 0)));

    // grafik 7 hari terakhir, pake looping
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const total = sah.filter(t => t.tanggal === formatTgl(d)).reduce((jumlah, t) => jumlah + t.total, 0);
      data.push({ label: d.getDate() + "/" + (d.getMonth() + 1), total: total });
    }
    const tertinggi = Math.max(...data.map(d => d.total), 1);
    $("#grafik").html(data.map(d => `
      <div class="batang" title="${rupiah(d.total)}">
        <span>${d.total ? Math.round(d.total / 1000) + "rb" : "0"}</span>
        <div style="height:${(d.total / tertinggi) * 80}%"></div>
        <span>${d.label}</span>
      </div>`).join(""));

    // stok yg mau habis
    const menipis = produk.filter(p => p.stok <= p.stokMin);
    $("#stokMenipis").html(menipis.length
      ? menipis.map(p => `<li><span>${aman(p.nama)}</span>
          <span class="badge ${p.stok === 0 ? "habis" : "menipis"}">${p.stok === 0 ? "Habis" : "Sisa " + p.stok}</span></li>`).join("")
      : '<li class="kosong">Semua stok aman 👍</li>');

    // banner kalau ada pesanan baru
    $("#bannerPesanan").remove();
    if (jumlahBaru() > 0) {
      $("main.container").prepend(`<a href="pesanan.html" id="bannerPesanan" class="banner-pesanan"><p>🔔 Ada <b>${jumlahBaru()}</b> pesanan baru menunggu konfirmasi</p><span>Lihat pesanan →</span></a>`);
    }
  }
  tampilDashboard();
  halamanRefresh = tampilDashboard;
}

// halaman produk & stok
if (akses && document.getElementById("formProduk")) {
  let daftar = ambilProduk();
  const kolom = ["kode", "nama", "kategori", "harga", "stok", "stokMin"];
  const angka = id => ($(id).val() === "" ? NaN : Number($(id).val()));

  function tampilProduk() {
    const kata = $("#cari").val().toLowerCase();
    const kategori = $("#filterKategori").val();
    const hasil = daftar.filter(p => (p.nama + p.kode).toLowerCase().includes(kata) && (!kategori || p.kategori === kategori));

    let baris = "";
    for (const p of hasil) { // looping
      const status = p.stok === 0 ? "habis" : p.stok <= p.stokMin ? "menipis" : "";
      baris += `<tr>
        <td>${aman(p.kode)}</td><td>${aman(p.nama)}</td><td>${aman(p.kategori)}</td>
        <td>${rupiah(p.harga)}</td><td><span class="badge ${status}">${p.stok}</span></td>
        <td>
          <button class="btn btn-kecil btn-aksen" data-aksi="restok" data-id="${p.id}">+Stok</button>
          <button class="btn btn-kecil" data-aksi="ubah" data-id="${p.id}">Ubah</button>
          <button class="btn btn-kecil btn-hapus" data-aksi="hapus" data-id="${p.id}">Hapus</button>
        </td></tr>`;
    }
    $("#tabelProduk").html(baris || '<tr><td colspan="6" class="kosong">Produk tidak ditemukan.</td></tr>');
  }

  function resetForm() {
    $("#formProduk")[0].reset();
    $("#idProduk").val("");
    $("#judulForm").text("Tambah Produk");
    $("#formProduk .error").text("");
  }

  // validasi form produk
  $("#formProduk").on("submit", function (e) {
    e.preventDefault();
    const idLama = Number($("#idProduk").val());
    const p = {
      id: idLama || Date.now(), kode: $("#kode").val().trim().toUpperCase(), nama: $("#nama").val().trim(),
      kategori: $("#kategori").val(), harga: angka("#harga"), stok: angka("#stok"), stokMin: angka("#stokMin")
    };
    const error = {
      Kode: !p.kode ? "Kode wajib diisi." : daftar.some(x => x.kode === p.kode && x.id !== p.id) ? "Kode sudah dipakai." : "",
      Nama: p.nama.length < 3 ? "Nama minimal 3 huruf." : "",
      Kategori: p.kategori ? "" : "Pilih kategori.",
      Harga: !(p.harga > 0) ? "Harga harus lebih dari 0." : "",
      Stok: !Number.isInteger(p.stok) || p.stok < 0 ? "Stok harus angka 0 atau lebih." : "",
      StokMin: !Number.isInteger(p.stokMin) || p.stokMin < 0 ? "Isi angka 0 atau lebih." : ""
    };
    for (const k in error) $("#error" + k).text(error[k]);
    if (Object.values(error).some(pesan => pesan)) return;

    daftar = idLama ? daftar.map(x => (x.id === idLama ? p : x)) : daftar.concat(p);
    simpan("sz_produk", daftar);
    resetForm();
    tampilProduk();
    notifikasi(idLama ? "Produk diperbarui." : "Produk ditambahkan.");
  });

  // satu event buat semua tombol di tabel
  $("#tabelProduk").on("click", "button", function () {
    const p = daftar.find(x => x.id === Number($(this).data("id")));
    const aksi = $(this).data("aksi");

    if (aksi === "ubah") {
      $("#idProduk").val(p.id);
      kolom.forEach(k => $("#" + k).val(p[k]));
      $("#judulForm").text("Ubah Produk");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (aksi === "restok") {
      const jumlah = Number(prompt("Jumlah stok masuk untuk " + p.nama + ":"));
      if (!Number.isInteger(jumlah) || jumlah <= 0) return notifikasi("Jumlah harus angka bulat lebih dari 0.", true);
      p.stok += jumlah;
      simpan("sz_produk", daftar);
      tampilProduk();
      notifikasi("Stok ditambahkan.");
    } else if (confirm("Hapus " + p.nama + "?")) {
      daftar = daftar.filter(x => x.id !== p.id);
      simpan("sz_produk", daftar);
      resetForm();
      tampilProduk();
      notifikasi("Produk dihapus.");
    }
  });

  $("#tombolBatal").on("click", resetForm);
  $("#cari").on("input", tampilProduk);
  $("#filterKategori").on("change", tampilProduk);
  tampilProduk();
}

// halaman transaksi (admin = kasir, customer = belanja)
if (akses && document.getElementById("katalog")) {
  let produk = ambilProduk();
  let keranjang = []; // isinya { id, nama, harga, jumlah }
  const customer = sesi.role === "customer";
  const total = () => keranjang.reduce((jumlah, i) => jumlah + i.harga * i.jumlah, 0);
  const cara = () => $("input[name=carabayar]:checked").val();

  // atur tampilan form sesuai role & metode bayar
  function aturForm() {
    if (customer) {
      $(".judul-halaman").text("Belanja");
      $("#pelanggan").val(sesi.nama).prop("readonly", true);
      $("#tombolBayar").text("Kirim Pesanan");
    } else {
      $("#tombolBayar").text(cara() === "tunai" ? "Proses Pembayaran" : "Pembayaran Diterima");
    }
    $("#blokKasir").toggle(!customer && cara() === "tunai"); // kolom uang tunai cuma buat kasir
    $("#panelBayar").html(panelBayar(cara(), total(), customer));
  }

  function tampilKatalog() {
    const kata = $("#cariKatalog").val().toLowerCase();
    const ikon = { Bola: "⚽", Raket: "🏸", Sepatu: "👟", Pakaian: "👕", Fitness: "🏋️", Aksesoris: "🎒" };
    const hasil = produk.filter(p => p.nama.toLowerCase().includes(kata));
    $("#katalog").html(hasil.map(p => `
      <article class="kartu">
        <div class="gambar">${ikon[p.kategori]}
          <img src="img/${encodeURIComponent(p.nama)}.jpeg" alt="${aman(p.nama)}" onerror="this.remove()">
        </div>
        <h3>${aman(p.nama)}</h3>
        <small>${aman(p.kategori)} · Stok ${p.stok}</small>
        <strong>${rupiah(p.harga)}</strong>
        <button class="btn tambah" data-id="${p.id}" ${p.stok === 0 ? "disabled" : ""}>${p.stok === 0 ? "Stok Habis" : "+ Keranjang"}</button>
      </article>`).join("") || '<p class="kosong">Produk tidak ditemukan.</p>');
  }

  function tampilKeranjang() {
    $("#keranjang").html(keranjang.map(i => `
      <li>
        <div>${aman(i.nama)}<br><small>${rupiah(i.harga * i.jumlah)}</small></div>
        <div class="qty">
          <button type="button" class="btn btn-kecil btn-garis kurang" data-id="${i.id}">−</button>
          <b>${i.jumlah}</b>
          <button type="button" class="btn btn-kecil btn-garis tambah" data-id="${i.id}">+</button>
        </div>
      </li>`).join("") || '<li class="kosong">Keranjang masih kosong.</li>');
    $("#totalBelanja").text(rupiah(total()));
    hitungKembalian();
    $("#panelBayar").html(panelBayar(cara(), total(), customer));
  }

  function hitungKembalian() {
    $("#kembalian").text(rupiah(Math.max(Number($("#bayar").val()) - total(), 0)));
  }

  $(document).on("click", ".tambah", function () {
    const id = $(this).data("id");
    const p = produk.find(x => x.id === id);
    const item = keranjang.find(x => x.id === id);
    if (item && item.jumlah >= p.stok) return notifikasi("Stok tidak mencukupi.", true);
    if (item) item.jumlah++;
    else keranjang.push({ id: id, nama: p.nama, harga: p.harga, jumlah: 1 });
    tampilKeranjang();
  });

  $(document).on("click", ".kurang", function () {
    const item = keranjang.find(x => x.id === $(this).data("id"));
    item.jumlah--;
    if (item.jumlah === 0) keranjang = keranjang.filter(x => x !== item);
    tampilKeranjang();
  });

  $("#cariKatalog").on("input", tampilKatalog);
  $("#bayar").on("input", hitungKembalian);
  $("input[name=carabayar]").on("change", aturForm);
  $("#tutupStruk").on("click", () => $("#modalStruk").fadeOut());

  // validasi form terus simpan transaksi
  $("#formBayar").on("submit", function (e) {
    e.preventDefault();
    if (keranjang.length === 0) return notifikasi("Keranjang masih kosong.", true);

    const nama = $("#pelanggan").val().trim();
    let bayar = total(); // qris/transfer dianggap pas
    $("#errorPelanggan").text(nama.length < 3 ? "Nama minimal 3 huruf." : "");
    $("#errorBayar").text("");
    let valid = nama.length >= 3;

    if (customer) bayar = 0; // customer belum bayar, nanti admin yg konfirmasi
    else if (cara() === "tunai") {
      bayar = Number($("#bayar").val());
      if (bayar < total()) { $("#errorBayar").text("Uang yang dibayar kurang."); valid = false; }
    }
    if (!valid) return;

    // cek stok terbaru, abis itu dikurangin
    produk = ambilProduk();
    for (const item of keranjang) {
      if (produk.find(p => p.id === item.id).stok < item.jumlah) {
        tampilKatalog();
        return notifikasi("Stok " + item.nama + " tidak cukup lagi.", true);
      }
    }
    keranjang.forEach(item => { produk.find(p => p.id === item.id).stok -= item.jumlah; });

    const t = {
      nota: "SZ-" + Date.now(), tanggal: formatTgl(new Date()), waktu: new Date().toISOString(),
      pelanggan: nama, username: customer ? sesi.username : "",
      jenis: customer ? "online" : "kasir", status: customer ? "Menunggu" : "Selesai",
      metodeBayar: cara(), items: keranjang, total: total(), bayar: bayar
    };
    simpan("sz_transaksi", ambilTransaksi().concat(t));
    simpan("sz_produk", produk);

    tampilStruk(t);
    keranjang = [];
    this.reset();
    aturForm();
    tampilKeranjang();
    tampilKatalog();
  });

  function tampilStruk(t) {
    const barang = t.items.map(i => `<li><span>${aman(i.nama)} × ${i.jumlah}</span><span>${rupiah(i.harga * i.jumlah)}</span></li>`).join("");
    let isi = `<p>${t.nota}<br>${t.tanggal} · ${aman(t.pelanggan)}</p><ul class="daftar">${barang}</ul>
               <p class="total">Total <strong>${rupiah(t.total)}</strong></p>
               <p class="total">Metode <span>${NAMA_BAYAR[t.metodeBayar]}</span></p>`;
    if (t.jenis === "online") {
      $("#modalStruk h2").text("Pesanan Terkirim");
      isi += `<div class="panel-bayar">${panelBayar(t.metodeBayar, t.total, true)}</div>
              <p class="info-bayar">Status: <b>Menunggu konfirmasi admin</b>. Pantau di menu <a href="pesanan.html">Pesanan Saya</a>.</p>
              <a class="btn btn-penuh" href="${linkWa("Halo admin, saya sudah pesan " + t.nota + " (" + rupiah(t.total) + "), lewat " + NAMA_BAYAR[t.metodeBayar])}" target="_blank" rel="noopener">💬 Hubungi Admin via WhatsApp</a>`;
    } else {
      $("#modalStruk h2").text("Struk Pembelian");
      if (t.metodeBayar === "tunai") {
        isi += `<p class="total">Bayar <span>${rupiah(t.bayar)}</span></p><p class="total">Kembali <span>${rupiah(t.bayar - t.total)}</span></p>`;
      }
    }
    $("#isiStruk").html(isi);
    $("#modalStruk").fadeIn();
  }

  tampilKatalog();
  tampilKeranjang();
  aturForm();
  halamanRefresh = function () { produk = ambilProduk(); tampilKatalog(); };
}

// halaman pesanan
if (akses && document.getElementById("daftarPesanan")) {
  const admin = sesi.role === "admin";
  if (!admin) $(".judul-halaman").text("Pesanan Saya");

  function tampilPesanan() {
    const status = $("#filterStatus").val();
    const daftar = ambilTransaksi()
      .filter(t => t.jenis === "online" && (admin || t.username === sesi.username) && (!status || t.status === status))
      .reverse();

    $("#daftarPesanan").html(daftar.map(t => {
      const menunggu = t.status === "Menunggu";
      const tombol = (ke, teks, kelas) => `<button type="button" class="btn btn-kecil ${kelas} aksi" data-nota="${t.nota}" data-ke="${ke}">${teks}</button>`;
      const aksi = !menunggu ? "" : admin
        ? tombol("Selesai", "Konfirmasi &amp; Selesai", "") + tombol("Dibatalkan", "Tolak", "btn-hapus")
        : tombol("Dibatalkan", "Batalkan Pesanan", "btn-hapus");
      // customer yg belum bayar bisa liat qr/rekening lagi
      const panel = menunggu && !admin && t.metodeBayar !== "tunai"
        ? `<div class="panel-bayar">${panelBayar(t.metodeBayar, t.total, true)}</div>` : "";

      return `<article class="kartu pesanan">
        <div class="pesanan-atas">
          <div><strong>${t.nota}</strong><br><small>${new Date(t.waktu).toLocaleString("id-ID")} · ${aman(t.pelanggan)}</small></div>
          <span class="status s-${t.status.toLowerCase()}">${t.status}</span>
        </div>
        <ul class="daftar">${t.items.map(i => `<li><span>${aman(i.nama)} × ${i.jumlah}</span><span>${rupiah(i.harga * i.jumlah)}</span></li>`).join("")}</ul>
        <p class="meta"><span class="badge">${NAMA_BAYAR[t.metodeBayar]}</span></p>
        <p class="total">Total <strong>${rupiah(t.total)}</strong></p>
        ${panel}<div class="aksi-pesanan">${aksi}${admin ? "" : `<a class="btn btn-kecil btn-garis" href="${linkWa("Halo admin, saya mau tanya pesanan " + t.nota)}" target="_blank" rel="noopener">💬 Chat Admin</a>`}</div>
      </article>`;
    }).join("") || '<p class="kosong kartu">Belum ada pesanan.</p>');
    segarkanLencana();
  }

  // admin konfirmasi/tolak, customer batalin. kalau batal stok balik lagi
  $("#daftarPesanan").on("click", ".aksi", function () {
    const semua = ambilTransaksi();
    const t = semua.find(x => x.nota === $(this).data("nota"));
    const ke = $(this).data("ke");
    if (!t || t.status !== "Menunggu") return tampilPesanan();

    if (ke === "Selesai" && t.metodeBayar !== "tunai" && !confirm("Pembayaran " + NAMA_BAYAR[t.metodeBayar] + " sudah kamu terima?")) return;
    if (ke === "Dibatalkan") {
      if (!confirm("Yakin batalkan pesanan ini? Stok akan dikembalikan.")) return;
      const produk = ambilProduk();
      t.items.forEach(i => { produk.find(p => p.id === i.id).stok += i.jumlah; });
      simpan("sz_produk", produk);
    }
    t.status = ke;
    simpan("sz_transaksi", semua);
    notifikasi("Pesanan " + (ke === "Selesai" ? "selesai." : "dibatalkan."));
    tampilPesanan();
  });

  $("#filterStatus").on("change", tampilPesanan);
  tampilPesanan();
  halamanRefresh = tampilPesanan;
}

// halaman laporan
if (akses && document.getElementById("tabelLaporan")) {
  let data = transaksiSah();
  const barang = t => t.items.map(i => i.nama + " (" + i.jumlah + ")").join(", ");

  function tampilLaporan() {
    const terjual = {}; // object: { namaProduk: jumlah }
    let baris = "", pendapatan = 0, jumlahBarang = 0;

    for (const t of data) { // looping
      pendapatan += t.total;
      for (const i of t.items) {
        jumlahBarang += i.jumlah;
        terjual[i.nama] = (terjual[i.nama] || 0) + i.jumlah;
      }
      baris = `<tr><td>${t.nota}</td><td>${t.tanggal}</td><td>${aman(t.pelanggan)}</td><td>${aman(barang(t))}</td><td>${rupiah(t.total)}</td></tr>` + baris;
    }
    const terlaris = Object.keys(terjual).sort((a, b) => terjual[b] - terjual[a])[0] || "-";

    $("#jumlahTransaksi").text(data.length);
    $("#jumlahBarang").text(jumlahBarang);
    $("#pendapatan").text(rupiah(pendapatan));
    $("#terlaris").text(terlaris);
    $("#tabelLaporan").html(baris || '<tr><td colspan="5" class="kosong">Belum ada transaksi.</td></tr>');
  }

  // validasi filter tanggal
  $("#formFilter").on("submit", function (e) {
    e.preventDefault();
    const dari = $("#dari").val(), sampai = $("#sampai").val();
    const pesan = !dari || !sampai ? "Isi kedua tanggal." : dari > sampai ? "Tanggal awal tidak boleh melebihi tanggal akhir." : "";
    $("#errorFilter").text(pesan);
    if (pesan) return;
    data = transaksiSah().filter(t => t.tanggal >= dari && t.tanggal <= sampai);
    tampilLaporan();
  });

  $("#reset").on("click", function () {
    $("#dari, #sampai").val("");
    $("#errorFilter").text("");
    data = transaksiSah();
    tampilLaporan();
  });

  $("#unduh").on("click", function () {
    if (data.length === 0) return notifikasi("Tidak ada data untuk diunduh.", true);
    const sel = teks => '"' + String(teks).replace(/"/g, '""') + '"';
    const baris = [["Nota", "Tanggal", "Pelanggan", "Barang", "Total"]].concat(data.map(t => [t.nota, t.tanggal, t.pelanggan, barang(t), t.total]));
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\ufeff" + baris.map(b => b.map(sel).join(",")).join("\n")], { type: "text/csv" }));
    link.download = "laporan-penjualan.csv";
    link.click();
  });

  $("#cetak").on("click", () => window.print());
  tampilLaporan();
}