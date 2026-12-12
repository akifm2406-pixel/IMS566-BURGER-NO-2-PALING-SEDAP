/* ==========================================================================
   BURGER NO. 2 PALING SEDAP — APPLICATION ENGINE
   --------------------------------------------------------------------------
   A single dependency-free script shared by all 11 pages.
   It contains, in order:
     01  Helpers
     02  Bilingual dictionary (BM / EN) & language engine
     03  Data layer  — products, orders, reviews, 14-day sales
     04  Shared shell — session guard, navigation, toasts, confirm dialog
     05  Cart & checkout engine (shared by the 4 customer pages)
     06  Page: access gateway        (index.html)
     07  Page: customer home         (utama.html)
     08  Page: menu catalogue        (semua-menu.html)
     09  Page: customer reviews      (ulasan.html)
     10  Page: admin dashboard       (dashboard.html)
     11  Page: admin menu CRUD       (menu.html)
     12  Page: admin reviews/orders  (reviews.html)
   --------------------------------------------------------------------------
   Storage keys are versioned (…_v2) so old demo data never breaks the site.
   ========================================================================== */

(function () {
    'use strict';

    /* ======================================================================
       01 — HELPERS
       ====================================================================== */
    var $ = function (sel, root) { return (root || document).querySelector(sel); };
    var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

    /** Escape untrusted text before it is inserted with innerHTML. */
    function esc(value) {
        return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function money(n) {
        return 'RM ' + (Number(n) || 0).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    function count(n) { return (Number(n) || 0).toLocaleString('en-MY'); }
    function pad2(n) { return (n < 10 ? '0' : '') + n; }

    var MONTHS = {
        ms: ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogos', 'Sep', 'Okt', 'Nov', 'Dis'],
        en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    };
    var DAYS = {
        ms: ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'],
        en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    };

    function fmtDate(iso) {
        var d = new Date(iso);
        if (isNaN(d.getTime())) { return '—'; }
        return pad2(d.getDate()) + ' ' + MONTHS[lang][d.getMonth()] + ' ' + d.getFullYear();
    }

    function fmtDateTime(iso) {
        var d = new Date(iso);
        if (isNaN(d.getTime())) { return '—'; }
        return fmtDate(iso) + ' · ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    }

    /** "8 min lalu" / "8 min ago" — used by the live order log. */
    function relTime(iso) {
        var mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
        if (mins < 1) { return lang === 'en' ? 'just now' : 'baru sahaja'; }
        if (mins < 60) { return mins + (lang === 'en' ? ' min ago' : ' min lalu'); }
        var hrs = Math.round(mins / 60);
        if (hrs < 24) { return hrs + (lang === 'en' ? ' hr ago' : ' jam lalu'); }
        var days = Math.round(hrs / 24);
        return days + (lang === 'en' ? ' d ago' : ' hari lalu');
    }

    function pctDelta(current, previous) {
        if (!previous) { return 0; }
        return ((current - previous) / previous) * 100;
    }

    /* ======================================================================
       02 — BILINGUAL DICTIONARY
       ====================================================================== */
    var I18N = {
        ms: {
            /* navigation */
            nav_home: 'Utama', nav_menu: 'Semua Menu', nav_reviews: 'Ulasan Pelanggan', nav_delivery: 'Delivery & Sosial',
            nav_cart: 'Troli', nav_logout: 'Keluar sesi', nav_switch: 'Tukar peranan', nav_open: 'Buka menu',
            /* gateway */
            gw_badge: 'Akses Eksklusif', gw_title: 'Satu sesi. Satu peranan.',
            gw_sub: 'Pilih mod Pelanggan untuk membuat tempahan, atau mod Pentadbir untuk mengurus menu dan jualan. Setiap sesi hanya membenarkan satu peranan.',
            gw_demo_label: 'Akaun demo pentadbir', gw_demo_user: 'Emel', gw_demo_pass: 'Kata laluan',
            gw_hotline: 'Talian bantuan', gw_role_heading: 'Pilih peranan akses anda', gw_role_sub: 'Anda boleh menukar peranan pada bila-bila masa selepas keluar sesi.',
            role_user: 'Pelanggan', role_user_desc: 'Lihat menu, tempah & bayar, beri ulasan',
            role_admin: 'Pentadbir', role_admin_desc: 'Urus menu, pesanan & dashboard jualan',
            gw_login_heading: 'Selamat kembali', gw_login_sub: 'Log masuk dengan akaun staf yang berdaftar.',
            gw_reg_heading: 'Daftar staf baharu', gw_reg_sub: 'Akaun baharu akan didaftarkan sebagai pentadbir.',
            tab_login: 'Log masuk', tab_register: 'Daftar',
            f_name: 'Nama penuh', f_name_ph: 'Contoh: Amirul Hakim', f_email: 'Emel', f_password: 'Kata laluan', f_confirm: 'Sahkan kata laluan',
            btn_enter_customer: 'Masuk sebagai pelanggan', btn_login: 'Log masuk pentadbir', btn_register: 'Daftar & masuk',
            fill_demo: 'Isi akaun demo', show_pass: 'Tunjuk kata laluan', hide_pass: 'Sembunyi kata laluan',
            err_login: 'Emel atau kata laluan tidak sah. Sila cuba lagi.', err_fields: 'Sila lengkapkan semua ruang yang bertanda.',
            err_email_exists: 'Emel ini sudah berdaftar. Sila log masuk.', err_pass_match: 'Kata laluan tidak sepadan.',
            msg_demo: 'Akaun demo telah diisi. Tekan log masuk untuk teruskan.', msg_registered: 'Akaun berjaya didaftarkan. Selamat bertugas!',
            gw_session_active: 'Sesi aktif:', gw_continue: 'Teruskan sesi', gw_switch: 'Keluar sesi',
            gw_secure: 'Kata laluan disimpan secara setempat dalam pelayar anda — ini projek demonstrasi, bukan sistem pengeluaran.',
            /* home */
            home_badge: 'Patty homemade & sos lada hitam', home_title: 'Nama je No. 2, rasa memang <span class="text-amber">paling sedap.</span>',
            home_sub: 'Burger daging smash tebal, keju cheddar meleleh dan ayam rangup Korea — dipanggang segar setiap kali tempahan masuk.',
            home_cta_menu: 'Lihat semua menu', home_cta_wa: 'Tanya di WhatsApp',
            home_ticket_t: 'Siap dalam 15–20 minit', home_ticket_s: 'Tempah dalam talian, ambil di kedai atau biar dihantar.',
            feat_1_t: 'Patty daging homemade', feat_1_d: 'Daging lembu segar diadun rempah rahsia dan dipanggang sejurus tempahan diterima.',
            feat_2_t: 'Bayar kad atau FPX', feat_2_d: 'Bayar terus di laman web dan dapatkan nombor resit rasmi serta anggaran masa siap.',
            feat_3_t: 'Sokongan WhatsApp', feat_3_d: 'Soalan menu, tempahan pukal atau lokasi — pasukan kami balas terus di WhatsApp.',
            featured_eyebrow: 'Pilihan ramai', featured_title: 'Menu paling dicari', featured_sub: 'Tiga hidangan yang paling kerap ditempah pelanggan minggu ini.',
            featured_all: 'Lihat semua menu',
            quick_title: 'Teroka laman', quick_sub: 'Semua yang anda perlukan sebelum membuat tempahan.',
            q_menu_t: 'Katalog menu', q_menu_d: 'Tapisan kategori, carian dan harga penuh untuk 12 hidangan.',
            q_rev_t: 'Ulasan pelanggan', q_rev_d: 'Baca testimoni sebenar atau kongsi pengalaman anda sendiri.',
            q_del_t: 'Delivery & sosial', q_del_d: 'GrabFood, foodpanda, ShopeeFood, WhatsApp, TikTok dan lokasi kedai.',
            cta_title: 'Lapar? Troli anda menunggu.', cta_sub: 'Pilih hidangan, bayar dalam talian, dan kami siapkan panas-panas untuk anda.',
            cta_btn: 'Mula tempah sekarang',
            /* menu */
            menu_eyebrow: 'Katalog penuh', menu_title: 'Semua menu Burger No. 2',
            menu_sub: '12 hidangan merentas burger daging, ayam rangup, snek dan minuman. Semua harga termasuk cukai.',
            search_ph: 'Cari nama hidangan atau ramuan…', cat_all: 'Semua kategori',
            sort_pop: 'Paling popular', sort_price_lo: 'Harga: rendah ke tinggi', sort_price_hi: 'Harga: tinggi ke rendah', sort_name: 'Nama A–Z',
            results_many: 'hidangan ditemui', results_one: 'hidangan ditemui',
            add_cart: 'Tambah ke troli', sold_out: 'Habis dijual', wa_ask: 'Tanya di WhatsApp',
            no_results: 'Tiada hidangan sepadan', no_results_sub: 'Cuba kata kunci lain atau pilih kategori yang berbeza.',
            cat_beef: 'Signature Beef', cat_chicken: 'Crispy Chicken', cat_double: 'Double Overload', cat_sides: 'Sides', cat_drinks: 'Minuman',
            kcal: 'kcal', per_item: 'setiap satu',
            /* reviews */
            rev_eyebrow: 'Testimoni disahkan', rev_title: 'Apa kata pelanggan',
            rev_sub: 'Maklum balas daripada pelanggan yang telah menempah melalui laman web dan aplikasi penghantaran.',
            rev_write: 'Tulis ulasan', rev_based: 'Berdasarkan', rev_reviews: 'ulasan', rev_dist: 'Taburan penilaian',
            rev_form_title: 'Kongsi pengalaman anda', rev_form_sub: 'Ulasan anda akan terus dipaparkan di halaman ini dan di panel pentadbir.',
            rev_name: 'Nama anda', rev_product: 'Hidangan yang ditempah', rev_rating: 'Penilaian', rev_comment: 'Komen anda',
            rev_submit: 'Hantar ulasan', rev_thanks: 'Terima kasih! Ulasan anda telah diterbitkan.',
            rev_empty: 'Belum ada ulasan', rev_empty_sub: 'Jadilah yang pertama berkongsi pengalaman anda.',
            rev_select: 'Pilih hidangan',
            /* delivery */
            del_eyebrow: 'Delivery & khidmat pelanggan', del_title: 'Tempah ikut cara anda',
            del_sub: 'Empat aplikasi penghantaran, WhatsApp untuk pertanyaan terus, dan lokasi kedai untuk ambil sendiri.',
            del_s1_title: 'Platform penghantaran', del_s1_sub: 'Pesanan melalui aplikasi rakan penghantaran rasmi kami.',
            del_s2_title: 'Media sosial rasmi', del_s2_sub: 'Promosi, menu baharu dan video dapur — ikuti kami.',
            del_s3_title: 'Lokasi & waktu operasi', del_s3_sub: 'Singgah terus ke gerai kami untuk burger panas dari kuali panggang.',
            ch_wa: 'WhatsApp pertanyaan', ch_wa_desc: 'Soalan menu, tempahan pukul dan aduan',
            ch_catalog: 'Katalog WhatsApp', ch_catalog_desc: 'Gambar dan senarai harga terkini',
            ch_order_app: 'Aplikasi penghantaran', hours_label: 'Waktu operasi', hours_value: 'Setiap hari · 5:00 petang – 12:00 malam',
            phone_label: 'Telefon / WhatsApp', address_label: 'Alamat', address_value: 'Sungai Petani, Kedah',
            maps_btn: 'Buka Google Maps', wa_btn: 'Tanya di WhatsApp', del_note: 'Harga pada aplikasi penghantaran mungkin berbeza sedikit daripada harga laman web.',
            /* cart & checkout */
            cart_title: 'Troli pesanan', cart_empty: 'Troli anda masih kosong',
            cart_empty_sub: 'Layari menu dan tambah hidangan kegemaran anda.', cart_empty_cta: 'Lihat menu',
            cart_subtotal: 'Subjumlah', cart_total: 'Jumlah', cart_checkout: 'Teruskan ke pembayaran',
            cart_est: 'Anggaran siap', cart_remove: 'Buang',
            pay_title: 'Pembayaran', pay_sub: 'Pilih kaedah bayaran dan sahkan pesanan anda.',
            pay_name: 'Nama pelanggan', pay_method: 'Kaedah pengambilan', pay_pickup: 'Ambil di kedai', pay_delivery: 'Penghantaran',
            pay_amount: 'Jumlah perlu dibayar', pay_choose: 'Kaedah bayaran', pay_fpx: 'FPX / Online banking', pay_card: 'Kad debit / kredit',
            pay_bank: 'Pilih bank', pay_card_name: 'Nama pemegang kad', pay_card_no: 'Nombor kad', pay_card_exp: 'Luput (MM/YY)', pay_card_cvv: 'CVV',
            pay_confirm: 'Sahkan pembayaran', pay_cancel: 'Batal', pay_secure: 'Demo sahaja — tiada bayaran sebenar diproses.',
            /* receipt */
            receipt_title: 'Pembayaran berjaya', receipt_sub: 'Resit pembelian rasmi', receipt_no: 'No. resit',
            receipt_cust: 'Pelanggan', receipt_time: 'Tarikh & masa', receipt_method: 'Kaedah bayaran', receipt_pickup: 'Pengambilan',
            receipt_ready: 'Anggaran siap', receipt_items: 'Butiran pesanan', receipt_total: 'Jumlah dibayar',
            receipt_print: 'Cetak resit', receipt_done: 'Selesai',
            /* toasts */
            toast_added: 'ditambah ke troli', toast_removed: 'dibuang dari troli', toast_empty_cart: 'Troli anda masih kosong.',
            toast_card_err: 'Sila semak butiran kad anda.', toast_name_err: 'Sila masukkan nama pelanggan.',
            toast_order_ok: 'Pesanan diterima!', toast_saved: 'Perubahan telah disimpan.', toast_deleted: 'Rekod telah dipadam.',
            toast_restored: 'Menu asal telah dipulihkan.', toast_review_ok: 'Ulasan anda telah dihantar.',
            /* footer */
            foot_about: 'Burger daging homemade, ayam rangup dan sos lada hitam rahsia — dipanggang segar setiap hari di Sungai Petani, Kedah.',
            foot_explore: 'Teroka', foot_admin: 'Pentadbiran', foot_contact: 'Hubungi',
            foot_rights: 'Hak cipta terpelihara.', foot_note: 'Projek demonstrasi IMS566. Semua data adalah contoh.',
            /* admin shell */
            rail_dash: 'Dashboard', rail_menu: 'Urus menu', rail_orders: 'Ulasan & pesanan', rail_role: 'Pentadbir',
            rail_group: 'Pengurusan', rail_logout: 'Keluar sesi',
            /* dashboard */
            dash_title: 'Dashboard jualan', dash_sub: 'Ringkasan prestasi hari ini merentas semua saluran pesanan.',
            kpi_revenue: 'Jualan hari ini', kpi_orders: 'Pesanan hari ini', kpi_aov: 'Purata nilai pesanan', kpi_menu: 'Menu aktif',
            vs_yest: 'berbanding semalam', today: 'Hari ini',
            chart_rev: 'Trend jualan', chart_rev_sub: 'Hasil harian (RM) bagi tempoh dipilih.', range_7: '7 hari', range_14: '14 hari',
            chart_channel: 'Saluran pesanan', chart_channel_sub: 'Pecahan pesanan hari ini.',
            chart_top: 'Hidangan terlaris', chart_top_sub: 'Unit terjual minggu ini.', units: 'unit',
            latest: 'Pesanan terkini', latest_sub: 'Aktiviti masuk daripada semua saluran.', view_orders: 'Lihat semua',
            stock_title: 'Amaran stok', stock_sub: 'Hidangan yang perlu ditambah atau ditutup.',
            stock_out: 'Habis dijual', stock_low: 'Stok rendah', stock_ok: 'Stok baik',
            /* admin menu */
            adm_menu_title: 'Urus katalog menu', adm_menu_sub: 'Tambah, kemas kini atau padam hidangan. Perubahan terus tersiar ke laman pelanggan.',
            adm_add: 'Tambah hidangan', adm_restore: 'Pulihkan asal', adm_search: 'Cari hidangan…',
            adm_grid: 'Kad', adm_table: 'Jadual',
            th_item: 'Hidangan', th_cat: 'Kategori', th_price: 'Harga', th_status: 'Status', th_actions: 'Tindakan',
            edit: 'Kemas kini', del: 'Padam', del_q: 'Padam hidangan ini?', del_q_sub: 'Hidangan akan hilang daripada katalog pelanggan serta-merta.',
            btn_yes: 'Ya, padam', btn_no: 'Batal',
            save: 'Simpan', cancel: 'Batal', f_item: 'Nama hidangan', f_cat: 'Kategori', f_price: 'Harga (RM)', f_img: 'URL gambar',
            f_desc_ms: 'Penerangan (BM)', f_desc_en: 'Description (EN)', f_status: 'Status stok',
            st_ok: 'Tersedia', st_best: 'Terlaris', st_low: 'Stok rendah', st_out: 'Habis dijual',
            modal_add: 'Tambah hidangan', modal_edit: 'Kemas kini hidangan', empty_admin: 'Tiada hidangan sepadan carian anda.',
            /* admin reviews & orders */
            adm_rev_title: 'Ulasan & pesanan', adm_rev_sub: 'Urus maklum balas pelanggan dan pantau pesanan yang masuk.',
            tab_reviews: 'Ulasan pelanggan', tab_orders: 'Log pesanan', adm_add_rev: 'Tambah ulasan',
            th_order: 'No. pesanan', th_customer: 'Pelanggan', th_channel: 'Saluran', th_total: 'Jumlah', th_time: 'Masa',
            o_new: 'Baharu', o_prep: 'Disediakan', o_ready: 'Siap', o_done: 'Selesai', o_cancel: 'Dibatalkan',
            advance: 'Kemas kini status', view: 'Lihat', export: 'Eksport CSV', no_orders: 'Tiada pesanan sepadan.',
            order_detail: 'Butiran pesanan', close: 'Tutup', status: 'Status', items: 'Item',
            search_order: 'Cari pesanan atau pelanggan…', all_status: 'Semua status',
            avg_rating: 'Purata penilaian', total_reviews: 'Jumlah ulasan'
        },
        en: {
            nav_home: 'Home', nav_menu: 'All Menus', nav_reviews: 'Customer Reviews', nav_delivery: 'Delivery & Social',
            nav_cart: 'Cart', nav_logout: 'Sign out', nav_switch: 'Switch role', nav_open: 'Open menu',
            gw_badge: 'Exclusive access', gw_title: 'One session. One role.',
            gw_sub: 'Pick Customer mode to order food, or Administrator mode to manage the menu and sales. Each session allows exactly one role.',
            gw_demo_label: 'Demo administrator account', gw_demo_user: 'Email', gw_demo_pass: 'Password',
            gw_hotline: 'Hotline', gw_role_heading: 'Choose your access role', gw_role_sub: 'You can switch roles at any time by signing out.',
            role_user: 'Customer', role_user_desc: 'Browse the menu, order & pay, leave a review',
            role_admin: 'Administrator', role_admin_desc: 'Manage the menu, orders & sales dashboard',
            gw_login_heading: 'Welcome back', gw_login_sub: 'Sign in with a registered staff account.',
            gw_reg_heading: 'Register new staff', gw_reg_sub: 'New accounts are created with administrator access.',
            tab_login: 'Sign in', tab_register: 'Register',
            f_name: 'Full name', f_name_ph: 'e.g. Amirul Hakim', f_email: 'Email', f_password: 'Password', f_confirm: 'Confirm password',
            btn_enter_customer: 'Enter as customer', btn_login: 'Sign in as administrator', btn_register: 'Register & sign in',
            fill_demo: 'Fill demo account', show_pass: 'Show password', hide_pass: 'Hide password',
            err_login: 'Invalid email or password. Please try again.', err_fields: 'Please complete every required field.',
            err_email_exists: 'That email is already registered. Please sign in.', err_pass_match: 'Passwords do not match.',
            msg_demo: 'Demo credentials filled. Press sign in to continue.', msg_registered: 'Account created. Welcome aboard!',
            gw_session_active: 'Active session:', gw_continue: 'Continue session', gw_switch: 'Sign out',
            gw_secure: 'Passwords are stored locally in your browser — this is a demo project, not a production system.',
            home_badge: 'Homemade patties & black pepper sauce', home_title: 'Called No. 2, but it tastes <span class="text-amber">number one.</span>',
            home_sub: 'Thick smashed beef patties, melted cheddar and crispy Korean chicken — grilled fresh with every order.',
            home_cta_menu: 'Explore the menu', home_cta_wa: 'Chat on WhatsApp',
            home_ticket_t: 'Ready in 15–20 minutes', home_ticket_s: 'Order online, collect in store or have it delivered.',
            feat_1_t: 'Homemade beef patties', feat_1_d: 'Fresh beef seasoned with our secret spice blend and grilled the moment you order.',
            feat_2_t: 'Card or FPX checkout', feat_2_d: 'Pay right on the website and receive an official receipt number plus a ready-time estimate.',
            feat_3_t: 'WhatsApp support', feat_3_d: 'Menu questions, bulk orders or directions — our team replies directly on WhatsApp.',
            featured_eyebrow: 'Crowd favourites', featured_title: 'Most ordered this week', featured_sub: 'The three dishes customers keep coming back for.',
            featured_all: 'See all menus',
            quick_title: 'Explore the site', quick_sub: 'Everything you need before placing an order.',
            q_menu_t: 'Menu catalogue', q_menu_d: 'Category filters, live search and full pricing for 12 dishes.',
            q_rev_t: 'Customer reviews', q_rev_d: 'Read verified testimonials or share your own experience.',
            q_del_t: 'Delivery & social', q_del_d: 'GrabFood, foodpanda, ShopeeFood, WhatsApp, TikTok and our store location.',
            cta_title: 'Hungry? Your cart is waiting.', cta_sub: 'Pick your dishes, pay online, and we will have them hot and ready.',
            cta_btn: 'Start an order',
            menu_eyebrow: 'Full catalogue', menu_title: 'The complete Burger No. 2 menu',
            menu_sub: '12 dishes across beef burgers, crispy chicken, sides and drinks. All prices include tax.',
            search_ph: 'Search a dish or an ingredient…', cat_all: 'All categories',
            sort_pop: 'Most popular', sort_price_lo: 'Price: low to high', sort_price_hi: 'Price: high to low', sort_name: 'Name A–Z',
            results_many: 'dishes found', results_one: 'dish found',
            add_cart: 'Add to cart', sold_out: 'Sold out', wa_ask: 'Ask on WhatsApp',
            no_results: 'No dishes match', no_results_sub: 'Try a different keyword or pick another category.',
            cat_beef: 'Signature Beef', cat_chicken: 'Crispy Chicken', cat_double: 'Double Overload', cat_sides: 'Sides', cat_drinks: 'Drinks',
            kcal: 'kcal', per_item: 'each',
            rev_eyebrow: 'Verified testimonials', rev_title: 'What customers say',
            rev_sub: 'Feedback from customers who ordered through the website and our delivery partners.',
            rev_write: 'Write a review', rev_based: 'Based on', rev_reviews: 'reviews', rev_dist: 'Rating distribution',
            rev_form_title: 'Share your experience', rev_form_sub: 'Your review appears on this page and in the administrator panel immediately.',
            rev_name: 'Your name', rev_product: 'Dish you ordered', rev_rating: 'Rating', rev_comment: 'Your comment',
            rev_submit: 'Submit review', rev_thanks: 'Thank you! Your review has been published.',
            rev_empty: 'No reviews yet', rev_empty_sub: 'Be the first to share your experience.',
            rev_select: 'Select a dish',
            del_eyebrow: 'Delivery & customer care', del_title: 'Order your way',
            del_sub: 'Four delivery apps, WhatsApp for direct questions, and a store you can walk into.',
            del_s1_title: 'Delivery platforms', del_s1_sub: 'Order through our official delivery partners.',
            del_s2_title: 'Official social media', del_s2_sub: 'Promotions, new items and kitchen videos — follow along.',
            del_s3_title: 'Location & opening hours', del_s3_sub: 'Drop by the stall for burgers straight off the grill.',
            ch_wa: 'WhatsApp enquiries', ch_wa_desc: 'Menu questions, bulk orders and feedback',
            ch_catalog: 'WhatsApp catalogue', ch_catalog_desc: 'Latest photos and price list',
            ch_order_app: 'Delivery app', hours_label: 'Opening hours', hours_value: 'Daily · 5:00 pm – 12:00 am',
            phone_label: 'Phone / WhatsApp', address_label: 'Address', address_value: 'Sungai Petani, Kedah',
            maps_btn: 'Open Google Maps', wa_btn: 'Chat on WhatsApp', del_note: 'Prices on delivery apps may differ slightly from website prices.',
            cart_title: 'Your order', cart_empty: 'Your cart is empty',
            cart_empty_sub: 'Browse the menu and add something delicious.', cart_empty_cta: 'Browse menu',
            cart_subtotal: 'Subtotal', cart_total: 'Total', cart_checkout: 'Continue to checkout',
            cart_est: 'Estimated ready', cart_remove: 'Remove',
            pay_title: 'Checkout', pay_sub: 'Choose a payment method and confirm your order.',
            pay_name: 'Customer name', pay_method: 'Collection method', pay_pickup: 'Self pick-up', pay_delivery: 'Delivery',
            pay_amount: 'Amount payable', pay_choose: 'Payment method', pay_fpx: 'FPX / Online banking', pay_card: 'Debit / credit card',
            pay_bank: 'Select bank', pay_card_name: 'Cardholder name', pay_card_no: 'Card number', pay_card_exp: 'Expiry (MM/YY)', pay_card_cvv: 'CVV',
            pay_confirm: 'Confirm payment', pay_cancel: 'Cancel', pay_secure: 'Demo only — no real payment is processed.',
            receipt_title: 'Payment successful', receipt_sub: 'Official purchase receipt', receipt_no: 'Receipt no.',
            receipt_cust: 'Customer', receipt_time: 'Date & time', receipt_method: 'Payment method', receipt_pickup: 'Collection',
            receipt_ready: 'Estimated ready', receipt_items: 'Order details', receipt_total: 'Total paid',
            receipt_print: 'Print receipt', receipt_done: 'Done',
            toast_added: 'added to cart', toast_removed: 'removed from cart', toast_empty_cart: 'Your cart is still empty.',
            toast_card_err: 'Please check your card details.', toast_name_err: 'Please enter a customer name.',
            toast_order_ok: 'Order received!', toast_saved: 'Changes saved.', toast_deleted: 'Record deleted.',
            toast_restored: 'Default menu restored.', toast_review_ok: 'Your review has been submitted.',
            foot_about: 'Homemade beef patties, crispy chicken and a secret black pepper sauce — grilled fresh every day in Sungai Petani, Kedah.',
            foot_explore: 'Explore', foot_admin: 'Administration', foot_contact: 'Contact',
            foot_rights: 'All rights reserved.', foot_note: 'IMS566 demo project. All data is sample data.',
            rail_dash: 'Dashboard', rail_menu: 'Manage menu', rail_orders: 'Reviews & orders', rail_role: 'Administrator',
            rail_group: 'Management', rail_logout: 'Sign out',
            dash_title: 'Sales dashboard', dash_sub: 'Today’s performance summary across every order channel.',
            kpi_revenue: 'Revenue today', kpi_orders: 'Orders today', kpi_aov: 'Average order value', kpi_menu: 'Active menu items',
            vs_yest: 'vs yesterday', today: 'Today',
            chart_rev: 'Sales trend', chart_rev_sub: 'Daily revenue (RM) for the selected range.', range_7: '7 days', range_14: '14 days',
            chart_channel: 'Order channels', chart_channel_sub: 'Today’s order split.',
            chart_top: 'Best sellers', chart_top_sub: 'Units sold this week.', units: 'units',
            latest: 'Latest orders', latest_sub: 'Incoming activity across all channels.', view_orders: 'View all',
            stock_title: 'Stock alerts', stock_sub: 'Dishes that need restocking or hiding.',
            stock_out: 'Sold out', stock_low: 'Low stock', stock_ok: 'In stock',
            adm_menu_title: 'Menu catalogue', adm_menu_sub: 'Create, update or delete dishes. Changes publish to the customer site instantly.',
            adm_add: 'Add dish', adm_restore: 'Restore defaults', adm_search: 'Search dishes…',
            adm_grid: 'Cards', adm_table: 'Table',
            th_item: 'Dish', th_cat: 'Category', th_price: 'Price', th_status: 'Status', th_actions: 'Actions',
            edit: 'Edit', del: 'Delete', del_q: 'Delete this dish?', del_q_sub: 'It will disappear from the customer catalogue immediately.',
            btn_yes: 'Yes, delete', btn_no: 'Cancel',
            save: 'Save', cancel: 'Cancel', f_item: 'Dish name', f_cat: 'Category', f_price: 'Price (RM)', f_img: 'Image URL',
            f_desc_ms: 'Description (BM)', f_desc_en: 'Description (EN)', f_status: 'Stock status',
            st_ok: 'Available', st_best: 'Best seller', st_low: 'Low stock', st_out: 'Sold out',
            modal_add: 'Add dish', modal_edit: 'Edit dish', empty_admin: 'No dishes match your search.',
            adm_rev_title: 'Reviews & orders', adm_rev_sub: 'Manage customer feedback and keep an eye on incoming orders.',
            tab_reviews: 'Customer reviews', tab_orders: 'Order log', adm_add_rev: 'Add review',
            th_order: 'Order no.', th_customer: 'Customer', th_channel: 'Channel', th_total: 'Total', th_time: 'Time',
            o_new: 'New', o_prep: 'Preparing', o_ready: 'Ready', o_done: 'Completed', o_cancel: 'Cancelled',
            advance: 'Advance status', view: 'View', export: 'Export CSV', no_orders: 'No orders match.',
            order_detail: 'Order details', close: 'Close', status: 'Status', items: 'Items',
            search_order: 'Search order or customer…', all_status: 'All statuses',
            avg_rating: 'Average rating', total_reviews: 'Total reviews'
        }
    };

    var lang = localStorage.getItem('bno2_lang') === 'en' ? 'en' : 'ms';

    /** Translate a key for the active language. */
    function t(key) {
        var dict = I18N[lang] || I18N.ms;
        return dict[key] !== undefined ? dict[key] : key;
    }

    /** Translate a { ms, en } pair (product / review text). */
    function tr(value) {
        if (!value) { return ''; }
        if (typeof value === 'string') { return value; }
        return value[lang] || value.ms || value.en || '';
    }

    /** Repaint every [data-i18n] / [data-i18n-placeholder] node on the page. */
    function applyI18n() {
        document.documentElement.lang = lang;

        $$('[data-i18n]').forEach(function (el) {
            var key = el.getAttribute('data-i18n');
            var dict = I18N[lang] || I18N.ms;
            if (dict[key] === undefined) { return; }
            if (el.hasAttribute('data-i18n-html')) {
                el.innerHTML = dict[key];
            } else {
                el.textContent = dict[key];
            }
        });

        $$('[data-i18n-placeholder]').forEach(function (el) {
            var key = el.getAttribute('data-i18n-placeholder');
            var dict = I18N[lang] || I18N.ms;
            if (dict[key] !== undefined) { el.setAttribute('placeholder', dict[key]); }
        });

        $$('[data-i18n-title]').forEach(function (el) {
            var key = el.getAttribute('data-i18n-title');
            var dict = I18N[lang] || I18N.ms;
            if (dict[key] !== undefined) { el.setAttribute('title', dict[key]); }
        });

        $$('[aria-label][data-i18n-label]').forEach(function (el) {
            var key = el.getAttribute('data-i18n-label');
            var dict = I18N[lang] || I18N.ms;
            if (dict[key] !== undefined) { el.setAttribute('aria-label', dict[key]); }
        });

        $$('.lang-btn').forEach(function (btn) {
            var on = btn.getAttribute('data-lang') === lang;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    }

    function setLang(next) {
        if (next !== 'ms' && next !== 'en') { return; }
        lang = next;
        localStorage.setItem('bno2_lang', next);
        applyI18n();
        /* Dynamic content registers its own repaint hook. */
        window.dispatchEvent(new CustomEvent('bn2:lang'));
    }

    /* ======================================================================
       03 — DATA LAYER
       ====================================================================== */
    var SEED_VERSION = 2;
    var KEY = {
        seed: 'bno2_seed_v2',
        products: 'bno2_products_v2',
        orders: 'bno2_orders_v2',
        reviews: 'bno2_reviews_v2',
        staff: 'bno2_staff_v2',
        cart: 'bno2_cart_v2'
    };

    var IMG = {
        burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
        egg: 'https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=800&q=80',
        double: 'https://images.unsplash.com/photo-1553979459-d2229ba7433b?auto=format&fit=crop&w=800&q=80',
        stack: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&w=800&q=80',
        chicken: 'https://images.unsplash.com/photo-1615297928064-24977384d0da?auto=format&fit=crop&w=800&q=80',
        chickenBurger: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?auto=format&fit=crop&w=800&q=80',
        lamb: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80',
        fries: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80',
        nachos: 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?auto=format&fit=crop&w=800&q=80',
        rings: 'https://images.unsplash.com/photo-1639024471283-03518883512d?auto=format&fit=crop&w=800&q=80',
        tea: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80',
        milo: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80'
    };

    var SEED_PRODUCTS = [
        {
            id: 'p01', name: 'Burger No.2 Classic Smash', cat: 'beef', price: 10.50, cost: 4.20, kcal: 480, units: 198, status: 'best', img: IMG.burger,
            desc: { ms: 'Patty daging lembu homemade 130g, keju cheddar leleh, sos lada hitam rahsia dan sayur segar.', en: '130g homemade beef patty, melted cheddar, secret black pepper sauce and fresh greens.' }
        },
        {
            id: 'p02', name: 'Special Telur Gedik', cat: 'beef', price: 12.50, cost: 5.10, kcal: 545, units: 152, status: 'best', img: IMG.egg,
            desc: { ms: 'Burger jalanan ikonik dengan telur mata cair, daging juicy, sos lada hitam dan mayonis berkrim.', en: 'The iconic street burger with a runny fried egg, juicy beef, black pepper sauce and creamy mayo.' }
        },
        {
            id: 'p03', name: 'Double Trouble Cheese Overload', cat: 'double', price: 15.90, cost: 6.70, kcal: 720, units: 214, status: 'best', img: IMG.double,
            desc: { ms: 'Dua lapis patty tebal, double cheddar, bawang karamel dan sos keju nacho yang banjir.', en: 'Two thick patties, double cheddar, caramelised onion and a flood of nacho cheese sauce.' }
        },
        {
            id: 'p04', name: 'Monster Triple Stack BBQ', cat: 'double', price: 21.00, cost: 9.10, kcal: 980, units: 88, status: 'ok', img: IMG.stack,
            desc: { ms: 'Tiga tingkat patty panggang, beef slice rangup, onion rings dan sos smoky BBQ pekat.', en: 'Three grilled patties, crispy beef slices, onion rings and a thick smoky BBQ sauce.' }
        },
        {
            id: 'p05', name: 'Crispy Spicy Korean Chicken', cat: 'chicken', price: 12.00, cost: 4.80, kcal: 610, units: 176, status: 'best', img: IMG.chicken,
            desc: { ms: 'Peha ayam goreng rangup bersalut sos pedas manis Korea, kubis ungu dan sos bawang putih.', en: 'Crispy fried chicken thigh in sweet-spicy Korean sauce, purple cabbage and garlic mayo.' }
        },
        {
            id: 'p06', name: 'Classic Crispy Chicken Cheese', cat: 'chicken', price: 11.00, cost: 4.40, kcal: 580, units: 121, status: 'ok', img: IMG.chickenBurger,
            desc: { ms: 'Ayam goreng keemasan — rangup di luar, juicy di dalam — dengan cheddar dan salad segar.', en: 'Golden fried chicken — crunchy outside, juicy inside — with cheddar and fresh salad.' }
        },
        {
            id: 'p07', name: 'Smoky Lamb Grill', cat: 'beef', price: 14.50, cost: 6.30, kcal: 660, units: 68, status: 'ok', img: IMG.lamb,
            desc: { ms: 'Patty kambing perap herba, sos pudina lada hitam dan bawang karamel.', en: 'Herb-marinated lamb patty, mint black pepper sauce and caramelised onion.' }
        },
        {
            id: 'p08', name: 'Cheesy Wedges & Curly Fries', cat: 'sides', price: 7.50, cost: 2.40, kcal: 390, units: 132, status: 'ok', img: IMG.fries,
            desc: { ms: 'Kentang goreng rangup dengan sos keju nacho hangat, mayonis dan taburan herba.', en: 'Crispy wedges and curly fries with warm nacho cheese, mayo and herbs.' }
        },
        {
            id: 'p09', name: 'Loaded Beef Nachos', cat: 'sides', price: 9.50, cost: 3.60, kcal: 520, units: 74, status: 'ok', img: IMG.nachos,
            desc: { ms: 'Kerepek nachos dilimpahi daging cincang berempah, sos keju panas dan jalapeno.', en: 'Nachos loaded with spiced minced beef, hot cheese sauce and jalapeños.' }
        },
        {
            id: 'p10', name: 'Onion Rings Basket', cat: 'sides', price: 6.50, cost: 2.10, kcal: 310, units: 96, status: 'low', img: IMG.rings,
            desc: { ms: 'Bawang dibalut adunan rangup, digoreng keemasan dan dihidang dengan sos chipotle.', en: 'Onion rings in a crunchy batter, fried golden and served with chipotle dip.' }
        },
        {
            id: 'p11', name: 'Iced Lemon Tea 1L', cat: 'drinks', price: 5.00, cost: 1.20, kcal: 120, units: 143, status: 'ok', img: IMG.tea,
            desc: { ms: 'Teh lemon sejuk 1 liter — cukup untuk dikongsi bersama.', en: 'One litre of iced lemon tea — enough to share.' }
        },
        {
            id: 'p12', name: 'Milo Dinosaur', cat: 'drinks', price: 6.50, cost: 1.90, kcal: 240, units: 0, status: 'out', img: IMG.milo,
            desc: { ms: 'Milo sejuk pekat dengan taburan serbuk Milo yang banyak.', en: 'Thick iced Milo topped with a generous heap of Milo powder.' }
        }
    ];

    /* 14 days of revenue/orders — the dashboard series. Values are sample data. */
    var SEED_DAILY = {
        revenue: [2140, 2380, 1960, 2520, 2880, 3120, 2740, 2210, 2460, 3020, 3350, 2890, 3180, 3460],
        orders: [52, 58, 47, 61, 70, 76, 66, 54, 60, 73, 81, 70, 77, 84]
    };

    var SEED_ORDERS = [
        { id: 'BNO2-1042', customer: 'Syafiq Rahman', channel: 'website', method: 'delivery', mins: 8, items: [['p03', 1], ['p08', 1]], status: 'new' },
        { id: 'BNO2-1041', customer: 'Aisyah Humaira', channel: 'grabfood', method: 'delivery', mins: 16, items: [['p05', 2]], status: 'preparing' },
        { id: 'BNO2-1038', customer: 'Hakim Zulkifli', channel: 'foodpanda', method: 'delivery', mins: 27, items: [['p01', 1], ['p11', 1]], status: 'preparing' },
        { id: 'BNO2-1035', customer: 'Nadia Farhana', channel: 'website', method: 'pickup', mins: 41, items: [['p02', 2], ['p10', 1]], status: 'ready' },
        { id: 'BNO2-1029', customer: 'Farid Iskandar', channel: 'walkin', method: 'pickup', mins: 55, items: [['p04', 1]], status: 'completed' },
        { id: 'BNO2-1024', customer: 'Siti Nurhaliza', channel: 'grabfood', method: 'delivery', mins: 72, items: [['p06', 1], ['p08', 2]], status: 'completed' },
        { id: 'BNO2-1019', customer: 'Amirul Hakim', channel: 'shoppee', method: 'delivery', mins: 96, items: [['p03', 2]], status: 'completed' },
        { id: 'BNO2-1015', customer: 'Mei Ling Tan', channel: 'website', method: 'pickup', mins: 118, items: [['p01', 1], ['p12', 1]], status: 'completed' },
        { id: 'BNO2-1009', customer: 'Raj Kumar', channel: 'foodpanda', method: 'delivery', mins: 150, items: [['p05', 1], ['p09', 1]], status: 'completed' },
        { id: 'BNO2-1004', customer: 'Zul Ariffin', channel: 'grabfood', method: 'delivery', mins: 190, items: [['p07', 1], ['p11', 2]], status: 'completed' },
        { id: 'BNO2-0998', customer: 'Hana Zainal', channel: 'website', method: 'delivery', mins: 240, items: [['p02', 1]], status: 'cancelled' },
        { id: 'BNO2-0991', customer: 'Izzat Roslan', channel: 'walkin', method: 'pickup', mins: 300, items: [['p03', 1], ['p08', 1]], status: 'completed' },
        { id: 'BNO2-0985', customer: 'Nurul Aina', channel: 'shoppee', method: 'delivery', mins: 380, items: [['p06', 2]], status: 'completed' },
        { id: 'BNO2-0977', customer: 'Daniel Lee', channel: 'foodpanda', method: 'delivery', mins: 470, items: [['p04', 1], ['p10', 1]], status: 'completed' },
        { id: 'BNO2-0968', customer: 'Syafiq Rahman', channel: 'grabfood', method: 'delivery', mins: 560, items: [['p01', 2]], status: 'completed' },
        { id: 'BNO2-0960', customer: 'Aisyah Humaira', channel: 'website', method: 'pickup', mins: 700, items: [['p05', 1], ['p12', 2]], status: 'completed' },
        { id: 'BNO2-0952', customer: 'Hakim Zulkifli', channel: 'grabfood', method: 'delivery', mins: 860, items: [['p03', 1]], status: 'completed' },
        { id: 'BNO2-0945', customer: 'Nadia Farhana', channel: 'foodpanda', method: 'delivery', mins: 1000, items: [['p02', 2]], status: 'completed' }
    ];

    var SEED_REVIEWS = [
        {
            id: 'r01', name: 'Muhammad Syafiq', channel: 'grabfood', rating: 5, product: 'p03', date: '2026-12-07',
            comment: { ms: 'Memang padu. Nama je No. 2, tapi bagi saya ni No. 1. Patty tebal, juicy, sos langsung tak kedekut.', en: 'Absolutely packed with flavour. It is called No. 2 but for me it is number one. Thick patty, juicy, and they do not skimp on sauce.' }
        },
        {
            id: 'r02', name: 'Aisyah Humaira', channel: 'foodpanda', rating: 5, product: 'p05', date: '2026-12-06',
            comment: { ms: 'Ayam dia besar dan masih rangup walaupun sampai ke rumah. Pembungkusan kemas, gambar sama macam realiti.', en: 'The chicken is huge and still crunchy when it reaches home. Neat packaging, and the food looks exactly like the photos.' }
        },
        {
            id: 'r03', name: 'Hakim Zulkifli', channel: 'website', rating: 4, product: 'p01', date: '2026-12-05',
            comment: { ms: 'Bayar guna FPX senang, terus dapat nombor resit. Daging rasa homemade, cuma harap saiz sedikit besar.', en: 'Paying by FPX was easy and the receipt number came straight away. The beef tastes homemade — just wish it was a little bigger.' }
        },
        {
            id: 'r04', name: 'Nadia Farhana', channel: 'walkin', rating: 5, product: 'p02', date: '2026-12-04',
            comment: { ms: 'Sos lada hitam dia memang kick. Harga sangat berbaloi dengan saiz burger yang mengenyangkan.', en: 'The black pepper sauce really kicks. Great value for a burger that actually fills you up.' }
        },
        {
            id: 'r05', name: 'Farid Iskandar', channel: 'website', rating: 3, product: 'p04', date: '2026-12-03',
            comment: { ms: 'Rasa sedap tapi agak berminyak pada saya. Part onion rings tu memang terbaik.', en: 'Tastes great but a bit oily for me. The onion rings on top are the best part.' }
        },
        {
            id: 'r06', name: 'Mei Ling Tan', channel: 'shoppee', rating: 5, product: 'p08', date: '2026-12-02',
            comment: { ms: 'Wedges dengan sos keju memang padu. Order waktu malam, sampai masih panas.', en: 'The wedges with cheese sauce are so good. Ordered late at night and it still arrived hot.' }
        },
        {
            id: 'r07', name: 'Raj Kumar', channel: 'foodpanda', rating: 4, product: 'p09', date: '2026-12-01',
            comment: { ms: 'Nachos banyak daging dan keju. Portion besar, sesuai dikongsi dua orang.', en: 'The nachos are loaded with beef and cheese. Big portion, easily shared between two.' }
        },
        {
            id: 'r08', name: 'Hana Zainal', channel: 'website', rating: 5, product: 'p06', date: '2026-11-29',
            comment: { ms: 'Ayam crispy betul-betul rangup dan tak berminyak. Akan order lagi minggu depan.', en: 'The crispy chicken is properly crunchy and not greasy at all. Ordering again next week.' }
        }
    ];

    function read(key, fallback) {
        try {
            var raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (err) {
            return fallback;
        }
    }

    function write(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* storage full / blocked */ }
    }

    /** Seed / version-check the demo dataset once per browser. */
    function initStorage() {
        var seeded = Number(localStorage.getItem(KEY.seed) || 0);
        if (seeded >= SEED_VERSION) { return; }

        if (!localStorage.getItem(KEY.products)) { write(KEY.products, SEED_PRODUCTS); }
        if (!localStorage.getItem(KEY.orders)) { write(KEY.orders, SEED_ORDERS); }
        if (!localStorage.getItem(KEY.reviews)) { write(KEY.reviews, SEED_REVIEWS); }
        if (!localStorage.getItem(KEY.staff)) {
            write(KEY.staff, [{
                name: 'Pengurus Burger No.2',
                email: 'admin@burgerno2.my',
                password: 'burger123',
                role: 'admin'
            }]);
        }
        localStorage.setItem(KEY.seed, String(SEED_VERSION));
    }

    function products() { return read(KEY.products, SEED_PRODUCTS); }
    function saveProducts(list) { write(KEY.products, list); }
    function orders() { return read(KEY.orders, SEED_ORDERS); }
    function saveOrders(list) { write(KEY.orders, list); }
    function reviews() { return read(KEY.reviews, SEED_REVIEWS); }
    function saveReviews(list) { write(KEY.reviews, list); }
    function staff() { return read(KEY.staff, []); }
    function cart() { return read(KEY.cart, []); }
    function saveCart(list) { write(KEY.cart, list); }

    function productOf(id) {
        return products().filter(function (p) { return p.id === id; })[0] || null;
    }

    function orderLines(order) {
        return order.items.map(function (line) {
            var p = productOf(line[0]);
            return {
                id: line[0],
                qty: line[1],
                name: p ? p.name : line[0],
                price: p ? p.price : 0
            };
        });
    }

    function orderTotal(order) {
        return orderLines(order).reduce(function (sum, l) { return sum + l.price * l.qty; }, 0);
    }

    function orderTime(order) {
        if (order.createdAt) { return order.createdAt; }
        return new Date(Date.now() - (order.mins || 0) * 60000).toISOString();
    }

    /** 14 daily points, always ending today, so the demo stays current. */
    function dailySeries() {
        var out = [];
        var today = new Date();
        for (var i = 13; i >= 0; i--) {
            var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
            out.push({
                date: d,
                iso: d.toISOString(),
                revenue: SEED_DAILY.revenue[13 - i],
                orders: SEED_DAILY.orders[13 - i]
            });
        }
        return out;
    }

    var CHANNELS = ['grabfood', 'foodpanda', 'website', 'shoppee', 'walkin'];
    var CHANNEL_SHARE = { grabfood: 34, foodpanda: 24, website: 22, shoppee: 14, walkin: 6 };
    var CHANNEL_LABEL = { grabfood: 'GrabFood', foodpanda: 'foodpanda', website: 'Website', shoppee: 'ShopeeFood', walkin: 'Walk-in' };
    var CHANNEL_COLOR = { grabfood: '#1F9D63', foodpanda: '#D70F64', website: '#F2A93B', shoppee: '#EA580C', walkin: '#17130F' };

    var STATUS_LABEL = { new: 'o_new', preparing: 'o_prep', ready: 'o_ready', completed: 'o_done', cancelled: 'o_cancel' };
    var STATUS_BADGE = { new: 'badge-out', preparing: 'badge-low', ready: 'badge-best', completed: 'badge-ok', cancelled: 'badge-neutral' };
    var NEXT_STATUS = { new: 'preparing', preparing: 'ready', ready: 'completed' };

    function catLabel(cat) {
        return { beef: 'cat_beef', chicken: 'cat_chicken', double: 'cat_double', sides: 'cat_sides', drinks: 'cat_drinks' }[cat] || cat;
    }

    function statusBadge(status) {
        var map = { best: ['badge-best', 'st_best'], ok: ['badge-ok', 'st_ok'], low: ['badge-low', 'st_low'], out: ['badge-out', 'st_out'] };
        var pair = map[status] || map.ok;
        return '<span class="badge-soft ' + pair[0] + '">' + t(pair[1]) + '</span>';
    }

    /* ======================================================================
       04 — SHARED SHELL
       ====================================================================== */
    var session = null;

    function readSession() {
        try { return JSON.parse(sessionStorage.getItem('bno2_session')); } catch (err) { return null; }
    }

    function startSession(data) {
        session = data;
        sessionStorage.setItem('bno2_session', JSON.stringify(data));
    }

    function endSession() {
        sessionStorage.removeItem('bno2_session');
        session = null;
    }

    function goTo(url) { window.location.href = url; }

    /** Toast notifications, replacing alert() everywhere. */
    function toast(message, kind) {
        var host = $('.bn2-toasts');
        if (!host) {
            host = document.createElement('div');
            host.className = 'bn2-toasts';
            document.body.appendChild(host);
        }
        var el = document.createElement('div');
        el.className = 'bn2-toast' + (kind === 'ok' ? ' is-ok' : kind === 'err' ? ' is-err' : '');
        el.setAttribute('role', 'status');
        var icon = kind === 'ok' ? 'fa-circle-check' : kind === 'err' ? 'fa-circle-exclamation' : 'fa-circle-info';
        el.innerHTML = '<i class="fa-solid ' + icon + '"></i><div>' + esc(message) + '</div>';
        host.appendChild(el);
        window.setTimeout(function () {
            el.classList.add('out');
            window.setTimeout(function () { el.remove(); }, 220);
        }, 3200);
    }

    /** Promise-free confirm dialog built on the Bootstrap modal. */
    function askConfirm(title, body, onYes, yesLabel) {
        var modalEl = $('#confirmModal');
        if (!modalEl) { onYes(); return; }
        $('#confirmTitle').textContent = title;
        $('#confirmBody').textContent = body;
        $('#confirmYes').textContent = yesLabel || t('btn_yes');
        var modal = bootstrap.Modal.getOrCreateInstance(modalEl);
        var handler = function (ev) {
            ev.preventDefault();
            modal.hide();
            onYes();
        };
        var btn = $('#confirmYes');
        btn.addEventListener('click', handler, { once: true });
        modalEl.addEventListener('hidden.bs.modal', function () {
            btn.removeEventListener('click', handler);
        }, { once: true });
        modal.show();
    }

    /** Mount the confirm dialog once per page. */
    function mountConfirm() {
        if ($('#confirmModal')) { return; }
        var wrap = document.createElement('div');
        wrap.innerHTML =
            '<div class="modal fade" id="confirmModal" tabindex="-1" aria-hidden="true">' +
                '<div class="modal-dialog modal-dialog-centered modal-sm">' +
                    '<div class="modal-content border-0" style="border-radius:20px;overflow:hidden">' +
                        '<div class="modal-body p-4 text-center">' +
                            '<div class="stat-icon is-ember mx-auto mb-3" style="width:52px;height:52px;font-size:1.2rem"><i class="fa-solid fa-triangle-exclamation"></i></div>' +
                            '<h3 id="confirmTitle" style="font-size:1.15rem"></h3>' +
                            '<p id="confirmBody" class="text-muted-2 mb-4" style="font-size:.86rem"></p>' +
                            '<div class="d-flex gap-2">' +
                                '<button type="button" class="btn btn-outline-ink flex-grow-1" data-bs-dismiss="modal" id="confirmNo"></button>' +
                                '<button type="button" class="btn btn-ember flex-grow-1" id="confirmYes"></button>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>';
        document.body.appendChild(wrap.firstChild);
        $('#confirmNo').textContent = t('btn_no');
    }

    /** Wire navigation toggles, language buttons and sign-out. */
    function bindShell() {
        var navToggle = $('#navToggle');
        var navMenu = $('#navMenu');
        if (navToggle && navMenu) {
            navToggle.addEventListener('click', function () {
                var open = navMenu.classList.toggle('open');
                navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            });
        }

        $$('.lang-btn').forEach(function (btn) {
            btn.addEventListener('click', function () { setLang(btn.getAttribute('data-lang')); });
        });

        $$('[data-logout]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                endSession();
                goTo('index.html');
            });
        });

        /* Admin rail (mobile drawer) */
        var rail = $('#consoleRail');
        var scrim = $('#consoleScrim');
        var railToggle = $('#railToggle');
        if (rail && railToggle) {
            var closeRail = function () {
                rail.classList.remove('open');
                if (scrim) { scrim.classList.remove('show'); }
            };
            railToggle.addEventListener('click', function () {
                rail.classList.toggle('open');
                if (scrim) { scrim.classList.toggle('show'); }
            });
            if (scrim) { scrim.addEventListener('click', closeRail); }
        }

        /* Session name badges */
        if (session) {
            $$('[data-session-name]').forEach(function (el) { el.textContent = session.name; });
            $$('[data-session-initial]').forEach(function (el) { el.textContent = (session.name || 'A').charAt(0).toUpperCase(); });
        }
    }

    /** Redirect visitors who are not signed in with the right role. */
    function guard(role) {
        session = readSession();
        if (role === 'public') { return true; }
        if (!session || (role && session.role !== role)) {
            goTo('index.html?reason=auth&need=' + role);
            return false;
        }
        return true;
    }

    /* ======================================================================
       05 — CART & CHECKOUT ENGINE
       ====================================================================== */

    var checkoutHTML =
        '<div class="offcanvas offcanvas-end cart-panel" tabindex="-1" id="cartOffcanvas" aria-labelledby="cartTitle">' +
            '<div class="offcanvas-header">' +
                '<h2 class="offcanvas-title" id="cartTitle"><i class="fa-solid fa-bag-shopping me-2"></i>' + t('cart_title') + '</h2>' +
                '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="offcanvas" aria-label="Close"></button>' +
            '</div>' +
            '<div class="offcanvas-body">' +
                '<div id="cartLines" class="flex-grow-1"></div>' +
                '<div id="cartFoot" class="d-none">' +
                    '<div class="est-banner mb-3"><span><i class="fa-solid fa-clock me-1"></i>' + t('cart_est') + '</span><strong id="cartEst">—</strong></div>' +
                    '<div class="cart-summary mb-3">' +
                        '<div class="row-line"><span>' + t('cart_subtotal') + '</span><span id="cartSubtotal">RM 0.00</span></div>' +
                        '<div class="row-line total"><span>' + t('cart_total') + '</span><span id="cartTotal">RM 0.00</span></div>' +
                    '</div>' +
                    '<button type="button" class="btn btn-ember w-100 btn-lg" id="cartCheckout">' + t('cart_checkout') + ' <i class="fa-solid fa-arrow-right"></i></button>' +
                '</div>' +
            '</div>' +
        '</div>' +

        '<div class="modal fade" id="payModal" tabindex="-1" aria-hidden="true">' +
            '<div class="modal-dialog modal-dialog-centered modal-lg">' +
                '<div class="modal-content border-0" style="border-radius:22px;overflow:hidden">' +
                    '<div class="modal-header bg-white border-bottom px-4 py-3">' +
                        '<div><h2 class="mb-0" style="font-size:1.25rem">' + t('pay_title') + '</h2><p class="text-muted-2 mb-0" style="font-size:.8rem">' + t('pay_sub') + '</p></div>' +
                        '<button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>' +
                    '</div>' +
                    '<form id="payForm" novalidate>' +
                        '<div class="modal-body p-4">' +
                            '<div class="row g-4">' +
                                '<div class="col-lg-6">' +
                                    '<div class="mb-3"><label class="form-label" for="payName">' + t('pay_name') + '</label>' +
                                        '<input type="text" class="form-control" id="payName" autocomplete="name" required></div>' +
                                    '<div class="mb-3"><label class="form-label" for="payMethod">' + t('pay_method') + '</label>' +
                                        '<select class="form-select" id="payMethod">' +
                                            '<option value="pickup">' + t('pay_pickup') + '</option>' +
                                            '<option value="delivery">' + t('pay_delivery') + '</option>' +
                                        '</select></div>' +
                                    '<div class="receipt-ready"><div class="text-uppercase" style="font-size:.66rem;letter-spacing:.14em;color:#8A5A05">' + t('receipt_ready') + '</div><b id="payEst">—</b></div>' +
                                '</div>' +
                                '<div class="col-lg-6">' +
                                    '<div class="rounded-3 bg-light p-3 mb-3 d-flex justify-content-between align-items-center">' +
                                        '<div><div class="text-muted-2" style="font-size:.74rem">' + t('pay_amount') + '</div><div class="display" style="font-size:1.6rem;color:#D42A2A" id="payAmount">RM 0.00</div></div>' +
                                        '<i class="fa-solid fa-lock" style="font-size:1.4rem;color:#C97F12"></i>' +
                                    '</div>' +
                                    '<div class="form-label">' + t('pay_choose') + '</div>' +
                                    '<div class="pay-methods mb-3">' +
                                        '<label class="pay-method"><input type="radio" name="payType" value="fpx" checked><i class="fa-solid fa-building-columns"></i><span>' + t('pay_fpx') + '</span></label>' +
                                        '<label class="pay-method"><input type="radio" name="payType" value="card"><i class="fa-regular fa-credit-card"></i><span>' + t('pay_card') + '</span></label>' +
                                    '</div>' +
                                    '<div id="fpxFields">' +
                                        '<label class="form-label" for="fpxBank">' + t('pay_bank') + '</label>' +
                                        '<select class="form-select" id="fpxBank">' +
                                            '<option>Maybank2u</option><option>CIMB Clicks</option><option>Public Bank (PBe)</option>' +
                                            '<option>RHB Now</option><option>Bank Islam</option><option>Hong Leong Connect</option><option>AmOnline</option>' +
                                        '</select>' +
                                    '</div>' +
                                    '<div id="cardFields" class="d-none">' +
                                        '<div class="mb-2"><label class="form-label" for="cardName">' + t('pay_card_name') + '</label><input type="text" class="form-control" id="cardName" placeholder="AMIRUL HAKIM"></div>' +
                                        '<div class="mb-2"><label class="form-label" for="cardNo">' + t('pay_card_no') + '</label><input type="text" class="form-control" id="cardNo" inputmode="numeric" maxlength="19" placeholder="4532 1234 5678 8890"></div>' +
                                        '<div class="row g-2">' +
                                            '<div class="col-6"><label class="form-label" for="cardExp">' + t('pay_card_exp') + '</label><input type="text" class="form-control" id="cardExp" maxlength="5" placeholder="09/29"></div>' +
                                            '<div class="col-6"><label class="form-label" for="cardCvv">' + t('pay_card_cvv') + '</label><input type="password" class="form-control" id="cardCvv" maxlength="4" placeholder="123"></div>' +
                                        '</div>' +
                                    '</div>' +
                                    '<p class="form-hint mt-3 mb-0"><i class="fa-solid fa-circle-info me-1"></i>' + t('pay_secure') + '</p>' +
                                '</div>' +
                            '</div>' +
                        '</div>' +
                        '<div class="modal-footer bg-light px-4">' +
                            '<button type="button" class="btn btn-outline-ink" data-bs-dismiss="modal">' + t('pay_cancel') + '</button>' +
                            '<button type="submit" class="btn btn-ember px-4"><i class="fa-solid fa-check"></i> ' + t('pay_confirm') + '</button>' +
                        '</div>' +
                    '</form>' +
                '</div>' +
            '</div>' +
        '</div>' +

        '<div class="modal fade" id="receiptModal" tabindex="-1" aria-hidden="true">' +
            '<div class="modal-dialog modal-dialog-centered">' +
                '<div class="modal-content border-0" style="border-radius:22px;overflow:hidden">' +
                    '<div class="modal-header bg-success text-white px-4">' +
                        '<h2 class="mb-0" style="font-size:1.15rem;color:#fff"><i class="fa-solid fa-circle-check me-2"></i>' + t('receipt_title') + '</h2>' +
                        '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>' +
                    '</div>' +
                    '<div class="modal-body p-4" id="receiptPrintArea">' +
                        '<div class="receipt">' +
                            '<div class="receipt-head">' +
                                '<h3>BURGER NO. 2 PALING SEDAP</h3>' +
                                '<small>' + t('receipt_sub') + '</small><br>' +
                                '<span class="receipt-no" id="rcNo">—</span>' +
                            '</div>' +
                            '<div class="receipt-row"><span>' + t('receipt_cust') + '</span><strong id="rcCust">—</strong></div>' +
                            '<div class="receipt-row"><span>' + t('receipt_time') + '</span><strong id="rcTime">—</strong></div>' +
                            '<div class="receipt-row"><span>' + t('receipt_method') + '</span><strong id="rcMethod">—</strong></div>' +
                            '<div class="receipt-row"><span>' + t('receipt_pickup') + '</span><strong id="rcPickup">—</strong></div>' +
                            '<div class="receipt-ready"><div class="text-uppercase" style="font-size:.66rem;letter-spacing:.14em;color:#8A5A05">' + t('receipt_ready') + '</div><b id="rcReady">—</b></div>' +
                            '<div class="receipt-items"><div class="text-uppercase" style="font-size:.66rem;letter-spacing:.14em;color:#94867B;margin-bottom:.5rem">' + t('receipt_items') + '</div><div id="rcItems"></div></div>' +
                            '<div class="receipt-total"><span style="font-weight:700">' + t('receipt_total') + '</span><strong id="rcTotal">RM 0.00</strong></div>' +
                        '</div>' +
                    '</div>' +
                    '<div class="modal-footer bg-light px-4 justify-content-between">' +
                        '<button type="button" class="btn btn-outline-ink btn-sm" id="rcPrint"><i class="fa-solid fa-print me-1"></i> ' + t('receipt_print') + '</button>' +
                        '<button type="button" class="btn btn-ember btn-sm" data-bs-dismiss="modal">' + t('receipt_done') + '</button>' +
                    '</div>' +
                '</div>' +
            '</div>' +
        '</div>';

    function estimateReady(totalQty) {
        var min = 10 + totalQty * 3;
        var max = min + 5;
        var at = new Date(Date.now() + max * 60000);
        var clock = pad2(at.getHours()) + ':' + pad2(at.getMinutes());
        return min + '–' + max + (lang === 'en' ? ' min (~' + clock + ')' : ' minit (~' + clock + ')');
    }

    function receiptNumber() {
        var d = new Date();
        return 'BNO2-' + String(d.getFullYear()).slice(2) + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + String(Math.floor(1000 + Math.random() * 9000));
    }

    function cartCount() {
        return cart().reduce(function (s, l) { return s + l.qty; }, 0);
    }

    function cartTotal() {
        return cart().reduce(function (s, l) {
            var p = productOf(l.id);
            return s + (p ? p.price * l.qty : 0);
        }, 0);
    }

    function addToCart(id) {
        var p = productOf(id);
        if (!p) { return; }
        if (p.status === 'out') { toast(t('sold_out'), 'err'); return; }
        var list = cart();
        var line = list.filter(function (l) { return l.id === id; })[0];
        if (line) { line.qty += 1; } else { list.push({ id: id, qty: 1 }); }
        saveCart(list);
        paintCart();
        toast(p.name + ' — ' + t('toast_added'), 'ok');
    }

    function changeQty(id, delta) {
        var list = cart();
        var line = list.filter(function (l) { return l.id === id; })[0];
        if (!line) { return; }
        line.qty += delta;
        if (line.qty <= 0) {
            list = list.filter(function (l) { return l.id !== id; });
        }
        saveCart(list);
        paintCart();
    }

    function paintCart() {
        var list = cart();
        var badge = $('#cartBadge');
        var total = cartTotal();
        var qty = cartCount();

        if (badge) {
            badge.textContent = qty;
            badge.classList.toggle('d-none', qty === 0);
        }

        var host = $('#cartLines');
        if (!host) { return; }

        if (!list.length) {
            host.innerHTML =
                '<div class="empty-state">' +
                    '<i class="fa-solid fa-basket-shopping"></i>' +
                    '<strong>' + t('cart_empty') + '</strong>' +
                    '<p>' + t('cart_empty_sub') + '</p>' +
                    '<a href="semua-menu.html" class="btn btn-ember btn-sm mt-3" data-bs-dismiss="offcanvas">' + t('cart_empty_cta') + '</a>' +
                '</div>';
            var foot = $('#cartFoot');
            if (foot) { foot.classList.add('d-none'); }
            return;
        }

        host.innerHTML = list.map(function (line) {
            var p = productOf(line.id);
            if (!p) { return ''; }
            return '<div class="cart-line">' +
                '<img class="cart-line-img" src="' + esc(p.img) + '" alt="">' +
                '<div class="cart-line-body">' +
                    '<div class="cart-line-name">' + esc(p.name) + '</div>' +
                    '<div class="cart-line-price">' + money(p.price * line.qty) + '</div>' +
                '</div>' +
                '<div class="qty">' +
                    '<button type="button" data-qty="' + esc(line.id) + '" data-delta="-1" aria-label="-">−</button>' +
                    '<span>' + line.qty + '</span>' +
                    '<button type="button" data-qty="' + esc(line.id) + '" data-delta="1" aria-label="+">+</button>' +
                '</div>' +
            '</div>';
        }).join('');

        var footEl = $('#cartFoot');
        if (footEl) { footEl.classList.remove('d-none'); }
        var subEl = $('#cartSubtotal');
        var totEl = $('#cartTotal');
        var estEl = $('#cartEst');
        if (subEl) { subEl.textContent = money(total); }
        if (totEl) { totEl.textContent = money(total); }
        if (estEl) { estEl.textContent = estimateReady(qty); }
    }

    function mountCheckout() {
        var holder = document.createElement('div');
        holder.innerHTML = checkoutHTML;
        while (holder.firstChild) { document.body.appendChild(holder.firstChild); }

        document.addEventListener('click', function (ev) {
            var add = ev.target.closest('[data-add]');
            if (add) {
                ev.preventDefault();
                addToCart(add.getAttribute('data-add'));
                return;
            }
            var qtyBtn = ev.target.closest('[data-qty]');
            if (qtyBtn) {
                changeQty(qtyBtn.getAttribute('data-qty'), Number(qtyBtn.getAttribute('data-delta')));
                return;
            }
            var open = ev.target.closest('[data-cart-open]');
            if (open) {
                ev.preventDefault();
                bootstrap.Offcanvas.getOrCreateInstance($('#cartOffcanvas')).show();
            }
        });

        $('#rcPrint').addEventListener('click', function () { window.print(); });

        $('#cartCheckout').addEventListener('click', function () {
            if (!cart().length) { toast(t('toast_empty_cart'), 'err'); return; }
            var nameField = $('#payName');
            if (nameField && !nameField.value && session && session.name) { nameField.value = session.name; }
            $('#payAmount').textContent = money(cartTotal());
            $('#payEst').textContent = estimateReady(cartCount());
            bootstrap.Offcanvas.getOrCreateInstance($('#cartOffcanvas')).hide();
            bootstrap.Modal.getOrCreateInstance($('#payModal')).show();
        });

        $$('input[name="payType"]').forEach(function (radio) {
            radio.addEventListener('change', function () {
                var isCard = radio.value === 'card';
                $('#fpxFields').classList.toggle('d-none', isCard);
                $('#cardFields').classList.toggle('d-none', !isCard);
            });
        });

        $('#payForm').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var name = $('#payName').value.trim();
            if (name.length < 2) { toast(t('toast_name_err'), 'err'); $('#payName').focus(); return; }

            var type = (document.querySelector('input[name="payType"]:checked') || {}).value || 'fpx';
            var methodLabel;
            if (type === 'card') {
                var holderName = $('#cardName').value.trim();
                var digits = $('#cardNo').value.replace(/\D/g, '');
                var exp = $('#cardExp').value.trim();
                var cvv = $('#cardCvv').value.trim();
                if (holderName.length < 3 || digits.length < 15 || !/^\d{2}\/\d{2}$/.test(exp) || cvv.length < 3) {
                    toast(t('toast_card_err'), 'err');
                    return;
                }
                methodLabel = 'Card •••• ' + digits.slice(-4);
            } else {
                methodLabel = 'FPX · ' + $('#fpxBank').value;
            }

            var pickup = $('#payMethod').value === 'delivery' ? t('pay_delivery') : t('pay_pickup');
            var lines = cart().map(function (l) {
                var p = productOf(l.id);
                return { id: l.id, qty: l.qty, name: p ? p.name : l.id, price: p ? p.price : 0 };
            });
            var total = lines.reduce(function (s, l) { return s + l.price * l.qty; }, 0);
            var ready = estimateReady(cartCount());
            var no = receiptNumber();

            /* Persist a real order for the admin order log */
            var list = orders();
            list.unshift({
                id: no,
                customer: name,
                channel: 'website',
                method: pickup,
                items: lines.map(function (l) { return [l.id, l.qty]; }),
                status: 'new',
                createdAt: new Date().toISOString(),
                payment: methodLabel,
                total: total
            });
            saveOrders(list);

            $('#rcNo').textContent = no;
            $('#rcCust').textContent = name;
            $('#rcTime').textContent = fmtDateTime(new Date().toISOString());
            $('#rcMethod').textContent = methodLabel;
            $('#rcPickup').textContent = pickup;
            $('#rcReady').textContent = ready;
            $('#rcTotal').textContent = money(total);
            $('#rcItems').innerHTML = lines.map(function (l) {
                return '<div class="item"><span>' + esc(l.name) + ' <strong>×' + l.qty + '</strong></span><span>' + money(l.price * l.qty) + '</span></div>';
            }).join('');

            saveCart([]);
            paintCart();
            ev.target.reset();
            $('#fpxFields').classList.remove('d-none');
            $('#cardFields').classList.add('d-none');
            bootstrap.Modal.getOrCreateInstance($('#payModal')).hide();
            bootstrap.Modal.getOrCreateInstance($('#receiptModal')).show();
            toast(t('toast_order_ok'), 'ok');
        });

        paintCart();
        window.addEventListener('bn2:lang', function () {
            /* Re-label the injected shell without rebuilding it */
            var map = [
                ['#cartTitle', 'cart_title'], ['#cartCheckout', 'cart_checkout'],
                ['#payForm .modal-title', null]
            ];
        });
    }

    /* ======================================================================
       06 — PAGE: ACCESS GATEWAY (index.html)
       ====================================================================== */
    function initGateway() {
        var roleUser = $('#roleUser');
        var roleAdmin = $('#roleAdmin');
        var panelCustomer = $('#panelCustomer');
        var panelAdmin = $('#panelAdmin');
        var alertBox = $('#authAlert');

        function showAlert(message, kind) {
            alertBox.className = 'alert alert-' + (kind || 'danger');
            alertBox.innerHTML = '<i class="fa-solid ' + (kind === 'info' ? 'fa-circle-info' : 'fa-triangle-exclamation') + '"></i><span></span>';
            alertBox.querySelector('span').textContent = message;
            alertBox.classList.remove('d-none');
        }
        function hideAlert() { alertBox.classList.add('d-none'); }

        function pickRole(role) {
            var isUser = role === 'user';
            roleUser.classList.toggle('active', isUser);
            roleAdmin.classList.toggle('active', !isUser);
            roleUser.setAttribute('aria-pressed', isUser ? 'true' : 'false');
            roleAdmin.setAttribute('aria-pressed', !isUser ? 'true' : 'false');
            panelCustomer.classList.toggle('d-none', !isUser);
            panelAdmin.classList.toggle('d-none', isUser);
            hideAlert();
        }

        roleUser.addEventListener('click', function () { pickRole('user'); });
        roleAdmin.addEventListener('click', function () { pickRole('admin'); });

        /* Tabs */
        $$('.auth-tab').forEach(function (tab) {
            tab.addEventListener('click', function () {
                $$('.auth-tab').forEach(function (x) { x.classList.remove('active'); x.setAttribute('aria-selected', 'false'); });
                tab.classList.add('active');
                tab.setAttribute('aria-selected', 'true');
                var which = tab.getAttribute('data-tab');
                $('#paneLogin').classList.toggle('d-none', which !== 'login');
                $('#paneRegister').classList.toggle('d-none', which !== 'register');
                hideAlert();
            });
        });

        /* Customer entry */
        $('#customerForm').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var name = $('#customerName').value.trim();
            startSession({ role: 'user', name: name || (lang === 'en' ? 'Guest' : 'Tetamu') });
            goTo('utama.html');
        });

        /* Password visibility */
        $('#togglePass').addEventListener('click', function () {
            var input = $('#loginPassword');
            var show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            this.innerHTML = '<i class="fa-solid ' + (show ? 'fa-eye-slash' : 'fa-eye') + '"></i>';
            this.setAttribute('aria-label', t(show ? 'hide_pass' : 'show_pass'));
        });

        /* Demo autofill */
        $('#fillDemo').addEventListener('click', function () {
            $('#loginEmail').value = 'admin@burgerno2.my';
            $('#loginPassword').value = 'burger123';
            showAlert(t('msg_demo'), 'info');
        });

        /* Sign in */
        $('#loginForm').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var email = $('#loginEmail').value.trim().toLowerCase();
            var pass = $('#loginPassword').value;
            var fieldError = $('#loginError');
            var ok = email.length > 3 && pass.length > 0;

            $('#loginEmail').classList.toggle('is-invalid', !ok);
            $('#loginPassword').classList.toggle('is-invalid', !ok);
            fieldError.classList.toggle('show', !ok);
            if (!ok) { showAlert(t('err_fields')); return; }
            fieldError.classList.remove('show');

            var match = staff().filter(function (u) {
                return u.email.toLowerCase() === email && u.password === pass;
            })[0];

            if (!match) {
                $('#loginPassword').classList.add('is-invalid');
                showAlert(t('err_login'));
                return;
            }

            startSession({ role: 'admin', name: match.name, email: match.email });
            goTo('dashboard.html');
        });

        /* Register */
        $('#registerForm').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var name = $('#regName').value.trim();
            var email = $('#regEmail').value.trim().toLowerCase();
            var pass = $('#regPassword').value;
            var confirm = $('#regConfirm').value;

            var valid = name.length >= 3 && /.+@.+\..+/.test(email) && pass.length >= 6;
            $('#regName').classList.toggle('is-invalid', name.length < 3);
            $('#regEmail').classList.toggle('is-invalid', !/.+@.+\..+/.test(email));
            $('#regPassword').classList.toggle('is-invalid', pass.length < 6);
            $('#regConfirm').classList.toggle('is-invalid', confirm !== pass || !confirm);

            if (!valid) { showAlert(t('err_fields')); return; }
            if (pass !== confirm) { showAlert(t('err_pass_match')); return; }

            var users = staff();
            if (users.some(function (u) { return u.email.toLowerCase() === email; })) {
                showAlert(t('err_email_exists'));
                return;
            }

            users.push({ name: name, email: email, password: pass, role: 'admin' });
            write(KEY.staff, users);
            startSession({ role: 'admin', name: name, email: email });
            goTo('dashboard.html');
        });

        /* Existing session shortcut + auth redirect notice */
        session = readSession();
        var strip = $('#sessionStrip');
        if (session && strip) {
            strip.classList.remove('d-none');
            $('#sessionName').textContent = session.name + ' · ' + (session.role === 'admin' ? t('role_admin') : t('role_user'));
            $('#continueBtn').addEventListener('click', function () {
                goTo(session.role === 'admin' ? 'dashboard.html' : 'utama.html');
            });
            $('#switchBtn').addEventListener('click', function () {
                endSession();
                strip.classList.add('d-none');
                toast(lang === 'en' ? 'Signed out.' : 'Sesi ditamatkan.', 'ok');
            });
        }

        var params = new URLSearchParams(window.location.search);
        if (params.get('reason') === 'auth') {
            showAlert(lang === 'en'
                ? 'Please sign in to open that page.'
                : 'Sila masuk sesi terlebih dahulu untuk membuka halaman tersebut.');
        }

        window.addEventListener('bn2:lang', function () {
            if (strip && !strip.classList.contains('d-none') && session) {
                $('#sessionName').textContent = session.name + ' · ' + (session.role === 'admin' ? t('role_admin') : t('role_user'));
            }
        });

        pickRole('user');
    }

    /* ======================================================================
       07 — PAGE: CUSTOMER HOME (utama.html)
       ====================================================================== */
    function initHome() {
        var grid = $('#featuredGrid');
        if (!grid) { return; }

        function render() {
            var picks = products()
                .filter(function (p) { return p.status !== 'out'; })
                .sort(function (a, b) { return b.units - a.units; })
                .slice(0, 3);

            grid.innerHTML = picks.map(function (p) {
                return '<div class="col-md-6 col-lg-4">' +
                    '<article class="card-surface dish card-hover">' +
                        '<div class="dish-thumb">' +
                            '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" onerror="this.src=\'' + IMG.burger + '\'">' +
                            '<span class="dish-cat">' + t(catLabel(p.cat)) + '</span>' +
                            '<span class="dish-price">' + money(p.price) + '</span>' +
                        '</div>' +
                        '<div class="dish-body">' +
                            '<h3 class="dish-title">' + esc(p.name) + '</h3>' +
                            '<p class="dish-desc">' + esc(tr(p.desc)) + '</p>' +
                            '<div class="dish-foot mt-auto">' +
                                '<button class="btn btn-ember btn-sm flex-grow-1" data-add="' + esc(p.id) + '">' +
                                    '<i class="fa-solid fa-cart-plus"></i> ' + t('add_cart') +
                                '</button>' +
                            '</div>' +
                        '</div>' +
                    '</article>' +
                '</div>';
            }).join('');
        }

        render();
        window.addEventListener('bn2:lang', render);
    }

    /* ======================================================================
       08 — PAGE: MENU CATALOGUE (semua-menu.html)
       ====================================================================== */
    function initMenuPage() {
        var grid = $('#menuGrid');
        if (!grid) { return; }

        var state = { cat: 'all', search: '', sort: 'popular' };

        $$('#catChips .chip').forEach(function (chip) {
            chip.addEventListener('click', function () {
                state.cat = chip.getAttribute('data-cat');
                $$('#catChips .chip').forEach(function (c) { c.classList.toggle('active', c === chip); });
                render();
            });
        });

        $('#menuSearch').addEventListener('input', function () {
            state.search = this.value.toLowerCase();
            render();
        });

        $('#sortSelect').addEventListener('change', function () {
            state.sort = this.value;
            render();
        });

        function render() {
            var list = products().filter(function (p) {
                var haystack = (p.name + ' ' + tr(p.desc)).toLowerCase();
                var matchText = haystack.indexOf(state.search) !== -1;
                var matchCat = state.cat === 'all' || p.cat === state.cat;
                return matchText && matchCat;
            });

            list.sort(function (a, b) {
                if (state.sort === 'price-lo') { return a.price - b.price; }
                if (state.sort === 'price-hi') { return b.price - a.price; }
                if (state.sort === 'name') { return a.name.localeCompare(b.name); }
                return b.units - a.units;
            });

            $('#resultCount').textContent = list.length + ' ' + t(list.length === 1 ? 'results_one' : 'results_many');

            if (!list.length) {
                grid.innerHTML = '<div class="col-12"><div class="card-surface empty-state">' +
                    '<i class="fa-solid fa-magnifying-glass"></i><strong>' + t('no_results') + '</strong><p>' + t('no_results_sub') + '</p></div></div>';
                return;
            }

            grid.innerHTML = list.map(function (p) {
                var out = p.status === 'out';
                return '<div class="col-md-6 col-lg-4">' +
                    '<article class="card-surface dish card-hover">' +
                        '<div class="dish-thumb">' +
                            '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" onerror="this.src=\'' + IMG.burger + '\'">' +
                            '<span class="dish-cat">' + t(catLabel(p.cat)) + '</span>' +
                            '<span class="dish-price">' + money(p.price) + '</span>' +
                        '</div>' +
                        '<div class="dish-body">' +
                            '<div class="d-flex justify-content-between align-items-start gap-2">' +
                                '<h3 class="dish-title">' + esc(p.name) + '</h3>' +
                                statusBadge(p.status) +
                            '</div>' +
                            '<p class="dish-desc">' + esc(tr(p.desc)) + '</p>' +
                            '<div class="dish-meta"><span><i class="fa-solid fa-fire"></i>' + p.kcal + ' ' + t('kcal') + '</span></div>' +
                            '<div class="dish-foot mt-auto">' +
                                '<button class="btn btn-ember btn-sm flex-grow-1" data-add="' + esc(p.id) + '"' + (out ? ' disabled' : '') + '>' +
                                    '<i class="fa-solid fa-cart-plus"></i> ' + (out ? t('sold_out') : t('add_cart')) +
                                '</button>' +
                                '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" title="' + t('wa_ask') + '" ' +
                                    'href="https://wa.me/601153383110?text=' + encodeURIComponent('Hi Burger No.2, saya ingin bertanya tentang ' + p.name) + '">' +
                                    '<i class="fa-brands fa-whatsapp"></i></a>' +
                            '</div>' +
                        '</div>' +
                    '</article>' +
                '</div>';
            }).join('');
        }

        render();
        window.addEventListener('bn2:lang', render);
    }

    /* ======================================================================
       09 — PAGE: CUSTOMER REVIEWS (ulasan.html)
       ====================================================================== */
    function initReviewsPage() {
        var grid = $('#reviewGrid');
        if (!grid) { return; }

        function render() {
            var list = reviews();

            var avg = list.length
                ? list.reduce(function (s, r) { return s + Number(r.rating); }, 0) / list.length
                : 0;

            $('#avgScore').textContent = avg ? avg.toFixed(1) : '—';
            $('#reviewCount').textContent = list.length;
            $('#avgStars').innerHTML = starString(avg);

            /* Distribution bars 5 → 1 */
            var bars = [5, 4, 3, 2, 1].map(function (star) {
                var n = list.filter(function (r) { return Number(r.rating) === star; }).length;
                var pct = list.length ? (n / list.length) * 100 : 0;
                return '<div class="rating-bar"><span>' + star + ' <i class="fa-solid fa-star" style="font-size:.66rem"></i></span>' +
                    '<span class="track"><span class="fill" style="width:' + pct.toFixed(1) + '%"></span></span>' +
                    '<b>' + n + '</b></div>';
            }).join('');
            $('#ratingBars').innerHTML = bars;

            if (!list.length) {
                grid.innerHTML = '<div class="col-12"><div class="card-surface empty-state">' +
                    '<i class="fa-regular fa-comment-dots"></i><strong>' + t('rev_empty') + '</strong><p>' + t('rev_empty_sub') + '</p></div></div>';
                return;
            }

            grid.innerHTML = list.map(function (r) {
                var p = productOf(r.product);
                return '<div class="col-md-6">' +
                    '<article class="card-surface review-card">' +
                        '<div class="review-top">' +
                            '<span class="avatar">' + esc((r.name || '?').charAt(0).toUpperCase()) + '</span>' +
                            '<div class="flex-grow-1"><p class="review-name">' + esc(r.name) + '</p>' +
                                '<div class="review-meta">' + fmtDate(r.date) + ' · ' + esc(CHANNEL_LABEL[r.channel] || r.channel) + '</div></div>' +
                            '<span class="stars-inline">' + starString(r.rating) + '</span>' +
                        '</div>' +
                        (p ? '<span class="review-product">' + esc(p.name) + '</span>' : '') +
                        '<p class="review-text">“' + esc(tr(r.comment)) + '”</p>' +
                    '</article>' +
                '</div>';
            }).join('');
        }

        /* Review form */
                    var form = $('#reviewForm');
        if (form) {
            var chosen = 5;

            function paintStars() {
                $$('#revStars button').forEach(function (b, i) {
                    b.classList.toggle('active', i < chosen);
                    b.setAttribute('aria-pressed', i < chosen ? 'true' : 'false');
                });
            }
            $$('#revStars button').forEach(function (b, i) {
                b.addEventListener('click', function () { chosen = i + 1; paintStars(); });
            });
            paintStars();

            form.addEventListener('submit', function (ev) {
                ev.preventDefault();
                var name = $('#revName').value.trim();
                var product = $('#revProduct').value;
                var comment = $('#revComment').value.trim();
                if (name.length < 2 || !comment) {
                    toast(lang === 'en' ? 'Please add your name and a comment.' : 'Sila isi nama dan komen anda.', 'err');
                    return;
                }
                var list = reviews();
                list.unshift({
                    id: 'r' + Date.now(),
                    name: name,
                    channel: 'website',
                    rating: chosen,
                    product: product,
                    date: new Date().toISOString().slice(0, 10),
                    comment: comment
                });
                saveReviews(list);
                form.reset();
                chosen = 5;
                paintStars();
                bootstrap.Modal.getOrCreateInstance($('#reviewModal')).hide();
                render();
                toast(t('rev_thanks'), 'ok');
            });
        }

        /* Options for the "dish ordered" select */
        function fillProductOptions() {
            var sel = $('#revProduct');
            if (!sel) { return; }
            var current = sel.value;
            sel.innerHTML = '<option value="">' + t('rev_select') + '</option>' + products().map(function (p) {
                return '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>';
            }).join('');
            if (current) { sel.value = current; }
        }

        fillProductOptions();
        render();
        window.addEventListener('bn2:lang', function () {
            fillProductOptions();
            render();
        });
    }

    function starString(value) {
        var full = Math.round(Number(value) || 0);
        var out = '';
        for (var i = 1; i <= 5; i++) {
            out += '<i class="fa-' + (i <= full ? 'solid' : 'regular') + ' fa-star"></i>';
        }
        return out;
    }

    /* ======================================================================
       10 — PAGE: ADMIN DASHBOARD (dashboard.html)
       ====================================================================== */
    var charts = {};

    function initDashboard() {
        if (!$('#revenueChart')) { return; }
        var range = 7;

        function render() {
            var series = dailySeries();
            var window7 = series.slice(range === 7 ? -7 : -14);
            var today = series[series.length - 1];
            var yesterday = series[series.length - 2];
            var all = products();
            var orderLog = orders();

            $('#welcomeName').textContent = (session && session.name ? session.name : 'Admin').toUpperCase();
            $('#todayLabel').textContent = fmtDate(new Date().toISOString());

            /* KPI cards */
            $('#kpiRevenue').textContent = money(today.revenue);
            $('#kpiOrders').textContent = count(today.orders);
            $('#kpiAov').textContent = money(today.revenue / today.orders);

            delta($('#kpiRevenueDelta'), pctDelta(today.revenue, yesterday.revenue));
            delta($('#kpiOrdersDelta'), pctDelta(today.orders, yesterday.orders));
            delta($('#kpiAovDelta'), pctDelta(today.revenue / today.orders, yesterday.revenue / yesterday.orders));

            var soldOut = all.filter(function (p) { return p.status === 'out'; }).length;
            $('#kpiMenuCount').textContent = all.length;
            $('#kpiMenuSub').textContent = lang === 'en'
                ? (all.length - soldOut) + ' available · ' + soldOut + ' sold out'
                : (all.length - soldOut) + ' tersedia · ' + soldOut + ' habis';

            /* Revenue line chart */
            drawRevenue(window7);
            /* Channel doughnut */
            drawChannels(today.orders);
            /* Top products */
            drawTopProducts(all);
            /* Latest orders */
            paintLatest(orderLog);
            /* Stock alerts */
            paintStock(all);
        }

        function delta(el, value) {
            if (!el) { return; }
            var up = value >= 0;
            el.className = 'delta ' + (Math.abs(value) < 0.05 ? 'flat' : up ? 'up' : 'down');
            el.innerHTML = '<i class="fa-solid fa-arrow-' + (Math.abs(value) < 0.05 ? 'right' : up ? 'up' : 'down') + '"></i>' +
                Math.abs(value).toFixed(1) + '%';
        }

        function drawRevenue(series) {
            var ctx = $('#revenueChart');
            if (!ctx || typeof Chart === 'undefined') { return; }
            if (charts.revenue) { charts.revenue.destroy(); }

            var labels = series.map(function (d) { return pad2(d.date.getDate()) + ' ' + MONTHS[lang][d.date.getMonth()]; });
            var values = series.map(function (d) { return d.revenue; });

            var gradient = ctx.getContext('2d').createLinearGradient(0, 0, 0, 280);
            gradient.addColorStop(0, 'rgba(212,42,42,.28)');
            gradient.addColorStop(1, 'rgba(212,42,42,0)');

            charts.revenue = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: labels,
                    datasets: [{
                        label: t('kpi_revenue'),
                        data: values,
                        borderColor: '#D42A2A',
                        backgroundColor: gradient,
                        borderWidth: 2.5,
                        fill: true,
                        tension: .35,
                        pointRadius: 0,
                        pointHoverRadius: 5,
                        pointHoverBackgroundColor: '#D42A2A',
                        pointHoverBorderColor: '#fff',
                        pointHoverBorderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { mode: 'index', intersect: false },
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: '#17130F',
                            padding: 10,
                            displayColors: false,
                            callbacks: {
                                label: function (c) { return money(c.parsed.y); }
                            }
                        }
                    },
                    scales: {
                        x: { grid: { display: false }, ticks: { color: '#94867B', font: { size: 11 } } },
                        y: {
                            grid: { color: 'rgba(232,222,210,.9)' },
                            border: { display: false },
                            ticks: { color: '#94867B', font: { size: 11 }, callback: function (v) { return 'RM ' + v; } }
                        }
                    }
                }
            });
        }

        function drawChannels(totalOrders) {
            var ctx = $('#channelChart');
            if (!ctx || typeof Chart === 'undefined') { return; }
            if (charts.channel) { charts.channel.destroy(); }

            /* Largest-remainder split so the parts always add up to the total */
            var total = totalOrders;
            var raw = CHANNELS.map(function (c) { return total * CHANNEL_SHARE[c] / 100; });
            var base = raw.map(Math.floor);
            var rest = total - base.reduce(function (s, n) { return s + n; }, 0);
            var order = raw.map(function (v, i) { return { i: i, frac: v - Math.floor(v) }; })
                .sort(function (a, b) { return b.frac - a.frac; });
            for (var k = 0; k < rest; k++) { base[order[k % order.length].i] += 1; }

            charts.channel = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: CHANNELS.map(function (c) { return CHANNEL_LABEL[c]; }),
                    datasets: [{
                        data: base,
                        backgroundColor: CHANNELS.map(function (c) { return CHANNEL_COLOR[c]; }),
                        borderWidth: 3,
                        borderColor: '#fff',
                        hoverOffset: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '62%',
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: '#17130F',
                            padding: 10,
                            callbacks: {
                                label: function (c) { return c.label + ': ' + c.parsed + ' ' + (lang === 'en' ? 'orders' : 'pesanan'); }
                            }
                        }
                    }
                }
            });

            $('#channelLegend').innerHTML = CHANNELS.map(function (c, i) {
                return '<div class="legend-item"><span class="legend-dot" style="background:' + CHANNEL_COLOR[c] + '"></span>' +
                    CHANNEL_LABEL[c] + '<b>' + base[i] + '</b></div>';
            }).join('');
        }

        function drawTopProducts(list) {
            var ctx = $('#topChart');
            if (!ctx || typeof Chart === 'undefined') { return; }
            if (charts.top) { charts.top.destroy(); }

            var top = list.slice().sort(function (a, b) { return b.units - a.units; }).slice(0, 6);

            charts.top = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: top.map(function (p) { return p.name.length > 24 ? p.name.slice(0, 23) + '…' : p.name; }),
                    datasets: [{
                        data: top.map(function (p) { return p.units; }),
                        backgroundColor: top.map(function (p, i) { return i === 0 ? '#D42A2A' : 'rgba(212,42,42,.28)'; }),
                        borderRadius: 6,
                        borderSkipped: false,
                        barThickness: 18
                    }]
                },
                options: {
                    indexAxis: 'y',
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: '#17130F',
                            displayColors: false,
                            callbacks: { label: function (c) { return c.parsed.x + ' ' + t('units'); } }
                        }
                    },
                    scales: {
                        x: { grid: { color: 'rgba(232,222,210,.9)' }, border: { display: false }, ticks: { color: '#94867B', font: { size: 11 } } },
                        y: { grid: { display: false }, border: { display: false }, ticks: { color: '#3A2F26', font: { size: 11 } } }
                    }
                }
            });
        }

        function paintLatest(list) {
            var sorted = list.slice().sort(function (a, b) {
                return new Date(orderTime(b)) - new Date(orderTime(a));
            }).slice(0, 6);

            $('#latestOrders').innerHTML = sorted.map(function (o) {
                return '<div class="list-row">' +
                    '<span class="avatar">' + esc(o.customer.charAt(0).toUpperCase()) + '</span>' +
                    '<div class="list-main"><strong>' + esc(o.customer) + '</strong>' +
                        '<span>' + esc(o.id) + ' · ' + esc(CHANNEL_LABEL[o.channel] || o.channel) + '</span></div>' +
                    '<div class="list-side">' + money(orderTotal(o)) + '<small>' + relTime(orderTime(o)) + '</small></div>' +
                '</div>';
            }).join('');
        }

        function paintStock(list) {
            var flagged = list.filter(function (p) { return p.status === 'out' || p.status === 'low'; });
            if (!flagged.length) {
                $('#stockList').innerHTML = '<div class="empty-state" style="padding:1.5rem 0"><i class="fa-solid fa-circle-check"></i><strong>' + t('stock_ok') + '</strong></div>';
                return;
            }
            $('#stockList').innerHTML = flagged.map(function (p) {
                var isOut = p.status === 'out';
                return '<div class="stock-alert' + (isOut ? '' : ' is-low') + '">' +
                    '<i class="fa-solid ' + (isOut ? 'fa-ban' : 'fa-triangle-exclamation') + '" style="color:' + (isOut ? '#A81B1B' : '#C97F12') + '"></i>' +
                    '<div class="flex-grow-1"><strong>' + esc(p.name) + '</strong><span>' + t(isOut ? 'stock_out' : 'stock_low') + '</span></div>' +
                    '<a href="menu.html" class="btn btn-sm btn-outline-ink">' + t('edit') + '</a>' +
                '</div>';
            }).join('');
        }

        $$('#rangeSeg button').forEach(function (btn) {
            btn.addEventListener('click', function () {
                range = Number(btn.getAttribute('data-range'));
                $$('#rangeSeg button').forEach(function (b) { b.classList.toggle('active', b === btn); });
                render();
            });
        });

        render();
        window.addEventListener('bn2:lang', render);
    }

    /* ======================================================================
       11 — PAGE: ADMIN MENU CRUD (menu.html)
       ====================================================================== */
    function initAdminMenu() {
        var grid = $('#adminMenuGrid');
        if (!grid) { return; }

        var modalEl = $('#menuModal');
        var state = { search: '', cat: 'all' };

        function render() {
            var list = products().filter(function (p) {
                var hay = (p.name + ' ' + p.cat + ' ' + tr(p.desc)).toLowerCase();
                return hay.indexOf(state.search) !== -1 && (state.cat === 'all' || p.cat === state.cat);
            });

            if (!list.length) {
                grid.innerHTML = '<div class="col-12"><div class="card-surface empty-state"><i class="fa-solid fa-box-open"></i><strong>' + t('empty_admin') + '</strong></div></div>';
                $('#adminMenuBody').innerHTML = '';
                return;
            }

            grid.innerHTML = list.map(function (p) {
                return '<div class="col-md-6 col-xl-4">' +
                    '<article class="card-surface dish">' +
                        '<div class="dish-thumb">' +
                            '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy" onerror="this.src=\'' + IMG.burger + '\'">' +
                            '<span class="dish-cat">' + t(catLabel(p.cat)) + '</span>' +
                            '<span class="dish-price">' + money(p.price) + '</span>' +
                        '</div>' +
                        '<div class="dish-body">' +
                            '<div class="d-flex justify-content-between align-items-start gap-2">' +
                                '<h3 class="dish-title">' + esc(p.name) + '</h3>' + statusBadge(p.status) +
                            '</div>' +
                            '<p class="dish-desc">' + esc(tr(p.desc)) + '</p>' +
                            '<div class="dish-foot mt-auto">' +
                                '<button class="btn btn-outline-ink btn-sm flex-grow-1" data-edit="' + esc(p.id) + '"><i class="fa-solid fa-pen"></i> ' + t('edit') + '</button>' +
                                '<button class="btn btn-sm btn-outline-ember" data-del="' + esc(p.id) + '" aria-label="' + t('del') + '"><i class="fa-solid fa-trash"></i></button>' +
                            '</div>' +
                        '</div>' +
                    '</article>' +
                '</div>';
            }).join('');

            $('#adminMenuBody').innerHTML = list.map(function (p) {
                return '<tr>' +
                    '<td><img class="table-thumb" src="' + esc(p.img) + '" alt="" onerror="this.src=\'' + IMG.burger + '\'"></td>' +
                    '<td><div class="cell-title">' + esc(p.name) + '</div><div class="cell-sub">' + esc(tr(p.desc)).slice(0, 60) + '…</div></td>' +
                    '<td><span class="badge-soft badge-neutral">' + t(catLabel(p.cat)) + '</span></td>' +
                    '<td class="cell-title">' + money(p.price) + '</td>' +
                    '<td>' + statusBadge(p.status) + '</td>' +
                    '<td class="text-end"><div class="row-actions">' +
                        '<button class="icon-action" data-edit="' + esc(p.id) + '" aria-label="' + t('edit') + '"><i class="fa-solid fa-pen"></i></button>' +
                        '<button class="icon-action danger" data-del="' + esc(p.id) + '" aria-label="' + t('del') + '"><i class="fa-solid fa-trash"></i></button>' +
                    '</div></td>' +
                '</tr>';
            }).join('');
        }

        function openForm(product) {
            $('#menuForm').reset();
            $('#fError').classList.add('d-none');
            $('#menuModalTitle').textContent = product ? t('modal_edit') : t('modal_add');
            $('#fId').value = product ? product.id : '';
            $('#fName').value = product ? product.name : '';
            $('#fCat').value = product ? product.cat : 'beef';
            $('#fPrice').value = product ? product.price : '';
            $('#fImg').value = product ? product.img : IMG.burger;
            $('#fDescMs').value = product ? (product.desc.ms || '') : '';
            $('#fDescEn').value = product ? (product.desc.en || '') : '';
            $('#fStatus').value = product ? product.status : 'ok';
            bootstrap.Modal.getOrCreateInstance(modalEl).show();
        }

        document.addEventListener('click', function (ev) {
            var editBtn = ev.target.closest('[data-edit]');
            if (editBtn) {
                var found = productOf(editBtn.getAttribute('data-edit'));
                if (found) { openForm(found); }
                return;
            }
            var delBtn = ev.target.closest('[data-del]');
            if (delBtn) {
                var id = delBtn.getAttribute('data-del');
                var p = productOf(id);
                askConfirm(t('del_q'), t('del_q_sub') + ' (' + (p ? p.name : id) + ')', function () {
                    saveProducts(products().filter(function (x) { return x.id !== id; }));
                    render();
                    toast(t('toast_deleted'), 'ok');
                });
            }
        });

        $('#menuForm').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var name = $('#fName').value.trim();
            var price = parseFloat($('#fPrice').value);
            var err = $('#fError');

            if (name.length < 3 || !(price > 0)) {
                err.textContent = lang === 'en' ? 'Enter a name (3+ characters) and a price above 0.' : 'Masukkan nama (3+ aksara) dan harga melebihi 0.';
                err.classList.remove('d-none');
                return;
            }
            err.classList.add('d-none');

            var id = $('#fId').value;
            var list = products();
            var record = {
                id: id || 'p' + Date.now(),
                name: name,
                cat: $('#fCat').value,
                price: price,
                cost: 0,
                kcal: 0,
                units: 0,
                status: $('#fStatus').value,
                img: $('#fImg').value.trim() || IMG.burger,
                desc: {
                    ms: $('#fDescMs').value.trim() || name,
                    en: $('#fDescEn').value.trim() || $('#fDescMs').value.trim() || name
                }
            };

            if (id) {
                var idx = list.findIndex(function (x) { return x.id === id; });
                var old = list[idx];
                record.cost = old.cost;
                record.kcal = old.kcal;
                record.units = old.units;
                list[idx] = record;
            } else {
                list.unshift(record);
            }

            saveProducts(list);
            bootstrap.Modal.getOrCreateInstance(modalEl).hide();
            render();
            toast(t('toast_saved'), 'ok');
        });

        $('#adminSearch').addEventListener('input', function () {
            state.search = this.value.toLowerCase();
            render();
        });
        $('#adminCatFilter').addEventListener('change', function () {
            state.cat = this.value;
            render();
        });

        $('#viewGrid').addEventListener('click', function () {
            this.classList.add('active');
            $('#viewTable').classList.remove('active');
            grid.classList.remove('d-none');
            $('#adminTableWrap').classList.add('d-none');
        });
        $('#viewTable').addEventListener('click', function () {
            this.classList.add('active');
            $('#viewGrid').classList.remove('active');
            grid.classList.add('d-none');
            $('#adminTableWrap').classList.remove('d-none');
        });

        $('#addItemBtn').addEventListener('click', function () { openForm(null); });

        $('#restoreBtn').addEventListener('click', function () {
            askConfirm(t('adm_restore'), t('del_q_sub'), function () {
                saveProducts(SEED_PRODUCTS);
                render();
                toast(t('toast_restored'), 'ok');
            }, t('adm_restore'));
        });

        render();
        window.addEventListener('bn2:lang', render);
    }

    /* ======================================================================
       12 — PAGE: ADMIN REVIEWS & ORDERS (reviews.html)
       ====================================================================== */
    function initAdminOrders() {
        var grid = $('#adminReviewGrid');
        if (!grid) { return; }

        var state = { search: '', status: 'all' };

        /* Tabs */
        $$('.console-tab').forEach(function (tab) {
            tab.addEventListener('click', function () {
                $$('.console-tab').forEach(function (x) { x.classList.remove('active'); });
                tab.classList.add('active');
                var which = tab.getAttribute('data-tab');
                $('#paneReviews').classList.toggle('d-none', which !== 'reviews');
                $('#paneOrders').classList.toggle('d-none', which !== 'orders');
            });
        });

        function renderReviews() {
            var list = reviews();
            var avg = list.length ? list.reduce(function (s, r) { return s + Number(r.rating); }, 0) / list.length : 0;
            $('#adminAvg').textContent = avg ? avg.toFixed(1) : '—';
            $('#adminCount').textContent = list.length;

            grid.innerHTML = list.map(function (r) {
                var p = productOf(r.product);
                return '<div class="col-md-6 col-xl-4">' +
                    '<article class="card-surface review-card">' +
                        '<div class="review-top">' +
                            '<span class="avatar">' + esc((r.name || '?').charAt(0).toUpperCase()) + '</span>' +
                            '<div class="flex-grow-1"><p class="review-name">' + esc(r.name) + '</p>' +
                                '<div class="review-meta">' + fmtDate(r.date) + ' · ' + esc(CHANNEL_LABEL[r.channel] || r.channel) + '</div></div>' +
                            '<span class="stars-inline">' + starString(r.rating) + '</span>' +
                        '</div>' +
                        (p ? '<span class="review-product">' + esc(p.name) + '</span>' : '') +
                        '<p class="review-text">“' + esc(tr(r.comment)) + '”</p>' +
                        '<div class="d-flex gap-2 pt-2 border-top">' +
                            '<button class="btn btn-sm btn-outline-ink flex-grow-1" data-edit-review="' + esc(r.id) + '"><i class="fa-solid fa-pen"></i> ' + t('edit') + '</button>' +
                            '<button class="btn btn-sm btn-outline-ember" data-del-review="' + esc(r.id) + '" aria-label="' + t('del') + '"><i class="fa-solid fa-trash"></i></button>' +
                        '</div>' +
                    '</article>' +
                '</div>';
            }).join('') || '<div class="col-12"><div class="card-surface empty-state"><i class="fa-regular fa-comment-dots"></i><strong>' + t('rev_empty') + '</strong></div></div>';
        }

        function renderOrders() {
            var list = orders().slice().sort(function (a, b) {
                return new Date(orderTime(b)) - new Date(orderTime(a));
            });

            list = list.filter(function (o) {
                var hay = (o.id + ' ' + o.customer).toLowerCase();
                var okText = hay.indexOf(state.search) !== -1;
                var okStatus = state.status === 'all' || o.status === state.status;
                return okText && okStatus;
            });

            if (!list.length) {
                $('#orderBody').innerHTML = '<tr><td colspan="6"><div class="empty-state" style="padding:1.5rem 0"><i class="fa-solid fa-receipt"></i><strong>' + t('no_orders') + '</strong></div></td></tr>';
                return;
            }

            $('#orderBody').innerHTML = list.map(function (o) {
                var next = NEXT_STATUS[o.status];
                return '<tr>' +
                    '<td><div class="cell-title">' + esc(o.id) + '</div><div class="cell-sub">' + esc(o.method) + '</div></td>' +
                    '<td><div class="cell-title">' + esc(o.customer) + '</div><div class="cell-sub">' + o.items.length + ' ' + t('items').toLowerCase() + '</div></td>' +
                    '<td><span class="badge-soft badge-neutral">' + esc(CHANNEL_LABEL[o.channel] || o.channel) + '</span></td>' +
                    '<td class="cell-title">' + money(orderTotal(o)) + '</td>' +
                    '<td><span class="badge-soft ' + (STATUS_BADGE[o.status] || 'badge-neutral') + '">' + t(STATUS_LABEL[o.status] || 'o_new') + '</span>' +
                        '<div class="cell-sub">' + relTime(orderTime(o)) + '</div></td>' +
                    '<td class="text-end"><div class="row-actions">' +
                        '<button class="icon-action" data-view-order="' + esc(o.id) + '" aria-label="' + t('view') + '"><i class="fa-solid fa-eye"></i></button>' +
                        (next ? '<button class="icon-action" data-advance="' + esc(o.id) + '" aria-label="' + t('advance') + '"><i class="fa-solid fa-forward-step"></i></button>' : '') +
                    '</div></td>' +
                '</tr>';
            }).join('');
        }

        function openReviewForm(record) {
            $('#adminReviewForm').reset();
            $('#adminReviewTitle').textContent = record ? t('edit') : t('adm_add_rev');
            $('#aId').value = record ? record.id : '';
            $('#aName').value = record ? record.name : '';
            $('#aChannel').value = record ? record.channel : 'website';
            $('#aRating').value = record ? record.rating : 5;
            $('#aProduct').innerHTML = '<option value="">' + t('rev_select') + '</option>' + products().map(function (p) {
                return '<option value="' + esc(p.id) + '">' + esc(p.name) + '</option>';
            }).join('');
            $('#aProduct').value = record ? record.product : '';
            $('#aComment').value = record ? tr(record.comment) : '';
            bootstrap.Modal.getOrCreateInstance($('#adminReviewModal')).show();
        }

        document.addEventListener('click', function (ev) {
            var editBtn = ev.target.closest('[data-edit-review]');
            if (editBtn) {
                var rec = reviews().filter(function (r) { return r.id === editBtn.getAttribute('data-edit-review'); })[0];
                if (rec) { openReviewForm(rec); }
                return;
            }
            var delBtn = ev.target.closest('[data-del-review]');
            if (delBtn) {
                var id = delBtn.getAttribute('data-del-review');
                askConfirm(t('del_q'), t('del_q_sub'), function () {
                    saveReviews(reviews().filter(function (r) { return r.id !== id; }));
                    renderReviews();
                    toast(t('toast_deleted'), 'ok');
                });
            }
            var viewBtn = ev.target.closest('[data-view-order]');
            if (viewBtn) {
                var order = orders().filter(function (o) { return o.id === viewBtn.getAttribute('data-view-order'); })[0];
                if (order) { showOrder(order); }
                return;
            }
            var advBtn = ev.target.closest('[data-advance]');
            if (advBtn) {
                var oid = advBtn.getAttribute('data-advance');
                var list = orders();
                var target = list.filter(function (o) { return o.id === oid; })[0];
                if (target && NEXT_STATUS[target.status]) {
                    target.status = NEXT_STATUS[target.status];
                    saveOrders(list);
                    renderOrders();
                    toast(t('toast_saved'), 'ok');
                }
            }
        });

        function showOrder(o) {
            $('#orderModalTitle').textContent = t('order_detail') + ' · ' + o.id;
            var lines = orderLines(o).map(function (l) {
                return '<div class="d-flex justify-content-between py-1 border-bottom"><span>' + esc(l.name) + ' <b>×' + l.qty + '</b></span><span>' + money(l.price * l.qty) + '</span></div>';
            }).join('');

            $('#orderModalBody').innerHTML =
                '<div class="receipt">' +
                    '<div class="receipt-row"><span>' + t('receipt_cust') + '</span><strong>' + esc(o.customer) + '</strong></div>' +
                    '<div class="receipt-row"><span>' + t('th_channel') + '</span><strong>' + esc(CHANNEL_LABEL[o.channel] || o.channel) + '</strong></div>' +
                    '<div class="receipt-row"><span>' + t('th_time') + '</span><strong>' + fmtDateTime(orderTime(o)) + '</strong></div>' +
                    '<div class="receipt-row"><span>' + t('receipt_pickup') + '</span><strong>' + esc(o.method) + '</strong></div>' +
                    '<div class="receipt-row"><span>' + t('status') + '</span><strong>' + t(STATUS_LABEL[o.status] || 'o_new') + '</strong></div>' +
                    '<div class="receipt-items"><div class="text-uppercase mb-2" style="font-size:.66rem;letter-spacing:.14em;color:#94867B">' + t('receipt_items') + '</div>' + lines + '</div>' +
                    '<div class="receipt-total"><span class="fw-bold">' + t('receipt_total') + '</span><strong>' + money(orderTotal(o)) + '</strong></div>' +
                '</div>';
            bootstrap.Modal.getOrCreateInstance($('#orderModal')).show();
        }

        $('#adminReviewForm').addEventListener('submit', function (ev) {
            ev.preventDefault();
            var id = $('#aId').value;
            var list = reviews();
            var record = {
                id: id || 'r' + Date.now(),
                name: $('#aName').value.trim(),
                channel: $('#aChannel').value,
                rating: Number($('#aRating').value),
                product: $('#aProduct').value,
                comment: $('#aComment').value.trim(),
                date: id ? (list.filter(function (r) { return r.id === id; })[0] || {}).date || new Date().toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10)
            };
            if (!record.name || !record.comment) {
                toast(lang === 'en' ? 'Name and comment are required.' : 'Nama dan komen diperlukan.', 'err');
                return;
            }
            if (id) {
                var idx = list.findIndex(function (r) { return r.id === id; });
                list[idx] = record;
            } else {
                list.unshift(record);
            }
            saveReviews(list);
            bootstrap.Modal.getOrCreateInstance($('#adminReviewModal')).hide();
            renderReviews();
            toast(t('toast_saved'), 'ok');
        });

        $('#addReviewBtn').addEventListener('click', function () { openReviewForm(null); });

        $('#orderSearch').addEventListener('input', function () {
            state.search = this.value.toLowerCase();
            renderOrders();
        });
        $('#orderStatusFilter').addEventListener('change', function () {
            state.status = this.value;
            renderOrders();
        });

        $('#exportOrders').addEventListener('click', function () {
            var rows = [['Order', 'Customer', 'Channel', 'Items', 'Total', 'Status', 'Time']];
            orders().forEach(function (o) {
                rows.push([
                    o.id, o.customer, CHANNEL_LABEL[o.channel] || o.channel,
                    orderLines(o).map(function (l) { return l.name + ' x' + l.qty; }).join(' | '),
                    orderTotal(o).toFixed(2),
                    t(STATUS_LABEL[o.status] || 'o_new'),
                    fmtDateTime(orderTime(o))
                ]);
            });
            var csv = rows.map(function (r) {
                return r.map(function (cell) { return '"' + String(cell).replace(/"/g, '""') + '"'; }).join(',');
            }).join('\r\n');

            var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'burger-no2-orders.csv';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(a.href);
        });

        renderReviews();
        renderOrders();
        window.addEventListener('bn2:lang', function () {
            renderReviews();
            renderOrders();
        });
    }

    /* ======================================================================
       BOOT
       ====================================================================== */
    function boot() {
        var page = document.body.getAttribute('data-page') || 'public';
        var role = document.body.getAttribute('data-role') || 'public';

        initStorage();
        applyI18n();

        if (!guard(role)) { return; }

        mountConfirm();
        bindShell();

        if (role === 'user') { mountCheckout(); }

        var routes = {
            gateway: initGateway,
            home: initHome,
            menu: initMenuPage,
            reviews: initReviewsPage,
            delivery: function () { /* static page — shell only */ },
            dashboard: initDashboard,
            adminMenu: initAdminMenu,
            adminOrders: initAdminOrders
        };

        if (routes[page]) { routes[page](); }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
