// Global functions that need to be accessible from onclick attributes
        
        function toggleDropdown(dropdownId) {
            const dropdown = document.getElementById(dropdownId);
            dropdown.classList.toggle('active');
            
            const chevron = document.getElementById(dropdownId.replace('Dropdown', 'Chevron'));
            if (chevron) {
                chevron.classList.toggle('fa-chevron-down');
                chevron.classList.toggle('fa-chevron-right');
            }
        }

        function toggleSubDropdown(dropdownId) {
            const dropdown = document.getElementById(dropdownId);
            dropdown.classList.toggle('active');
            
            const chevron = document.getElementById(dropdownId.replace('Dropdown', 'Chevron'));
            if (chevron) {
                chevron.classList.toggle('fa-chevron-down');
                chevron.classList.toggle('fa-chevron-right');
            }
        }

        function toggleSchool(dropdownId) {
            const dropdown = document.getElementById(dropdownId);
            dropdown.classList.toggle('active');
            
            const chevron = document.getElementById(dropdownId + 'Chevron');
            if (chevron) {
                chevron.classList.toggle('fa-chevron-down');
                chevron.classList.toggle('fa-chevron-right');
            }
        }

        function renderCard(item) {
            const grid = document.getElementById('cctvGrid');
            if (!grid || document.getElementById(item.cardId)) return;
            const wrap = document.createElement('div');
            wrap.className = 'cctv-card';
            wrap.id = item.cardId;
            wrap.dataset.sekolah = item.sekolahSlug;
            wrap.dataset.wilayah = item.wilayah;
            wrap.dataset.titik = item.titik;
            wrap.dataset.isActive = item.active ? '1' : '0';
            wrap.style.display = 'none';
            wrap.innerHTML = `
                <div class="card shadow-sm h-100">
                    <div class="card-body p-2">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <h6 class="mb-0 fw-bold">${item.sekolah}</h6>
                            <label class="toggle-switch">
                                <input type="checkbox" ${item.active ? 'checked' : ''} onchange="toggleCCTV(this, '${item.cardId}')">
                                <span class="slider"></span>
                            </label>
                        </div>
                        <p class="text-center mb-2" style="font-size: 0.8rem;">${shortNameOf(item.titik)}</p>
                        <div class="iframe-container">
                            <div class="iframe-loader">Memuat...</div>
                            <iframe loading="lazy" data-src="${item.link}" frameborder="0" allowfullscreen title="CCTV Live Stream"></iframe>
                        </div>
                        <div class="status-indicator mt-2">
                            <div class="status-dot"></div>
                            <span>${item.active ? 'Online' : 'Offline'}</span>
                        </div>
                    </div>
                </div>
            `;
            grid.appendChild(wrap);
        }

        function ensureCardRenderedById(cardId) {
            if (document.getElementById(cardId)) return true;
            const item = window.cctvById[cardId];
            if (!item) return false;
            renderCard(item);
            return !!document.getElementById(cardId);
        }
        function showCard(cardEl) {
            if (!cardEl) return;
            const iframe = cardEl.querySelector('iframe');
            if (iframe && !iframe.src) iframe.src = iframe.getAttribute('data-src') || '';
            cardEl.style.display = '';
            cardEl.dataset.isActive = '1';
            // Sync card toggle
            const cardToggle = cardEl.querySelector('.toggle-switch input');
            if (cardToggle) cardToggle.checked = true;
            // Sync sidebar checkbox
            const sidebarCheckbox = document.getElementById('checkbox-' + cardEl.id);
            if (sidebarCheckbox) sidebarCheckbox.checked = true;
            updateSchoolEyeIcon(cardEl.dataset.sekolah);
            updateHideAllButtonState();
            updateActiveCCTVCount();
            saveActiveCCTVState();
        }
        function hideCard(cardEl) {
            if (!cardEl) return;
            cardEl.style.display = 'none';
            cardEl.dataset.isActive = '0';
            const cardToggle = cardEl.querySelector('.toggle-switch input');
            if (cardToggle) cardToggle.checked = false;
            const sidebarCheckbox = document.getElementById('checkbox-' + cardEl.id);
            if (sidebarCheckbox) sidebarCheckbox.checked = false;
            updateSchoolEyeIcon(cardEl.dataset.sekolah);
            updateHideAllButtonState();
            updateActiveCCTVCount();
            saveActiveCCTVState();
        }

        function visibleCardsCount() {
            return Array.from(document.querySelectorAll('#cctvGrid .cctv-card'))
                .filter(n => n.style.display !== 'none').length;
        }

        function updateHideAllButtonState() {
            const btn = document.getElementById('sidebarHideAllBtn');
            const icon = document.getElementById('sidebarHideAllIcon');
            const hasVisible = visibleCardsCount() > 0;

            btn.disabled = !hasVisible;
            icon.classList.remove('fa-eye', 'fa-eye-slash');
            // ada yang tampil => tombol “Sembunyikan” aktif (ikon eye-slash), tidak ada => ikon eye
            icon.classList.add(hasVisible ? 'fa-eye-slash' : 'fa-eye');
        }

        // Ikon per-sekolah berdasarkan visibilitas kartu di grid
        function updateSchoolEyeIcon(sekolahSlug) {
            const eye = document.getElementById('eye-' + sekolahSlug);
            if (!eye) return;
            const anyVisible = Array.from(document.querySelectorAll(`#cctvGrid .cctv-card[data-sekolah="${sekolahSlug}"]`))
                .some(card => card.style.display !== 'none');

            eye.classList.remove('fa-eye', 'fa-eye-slash');
            eye.classList.add(anyVisible ? 'fa-eye' : 'fa-eye-slash');
        }

        function hideAllVisibleCCTV() {
            const cards = document.querySelectorAll('.cctv-card');

            cards.forEach(card => {
                if (card.style.display !== 'none') {
                    card.style.display = 'none';
                    card.dataset.isActive = '0';

                    const cardCheckbox = card.querySelector('.toggle-switch input[type="checkbox"]');
                    if (cardCheckbox) cardCheckbox.checked = false;

                    const sidebarCheckbox = document.getElementById(`checkbox-${card.id}`);
                    if (sidebarCheckbox) sidebarCheckbox.checked = false;
                }
            });

            // Sinkronkan semua ikon mata per-sekolah setelah disembunyikan
            document.querySelectorAll('[id^="eye-"]').forEach(icon => {
                const slug = icon.id.replace('eye-', '');
                updateSchoolEyeIcon(slug);
            });

            updateHideAllButtonState();
            updateActiveCCTVCount();
            saveActiveCCTVState();
        }

        // Fungsi untuk memilih CCTV dari sidebar
        function selectCCTV(namaSekolah, namaTitik) {
            const targetId = `${slugify(namaSekolah)}-${slugify(namaTitik)}`;
            // Pastikan kartu tersedia / dirender
            if (!ensureCardRenderedById(targetId)) return;
            const selectedCCTV = document.getElementById(targetId);
            if (!selectedCCTV) return;

            const alreadyVisible = selectedCCTV.style.display !== 'none';
            // Jika sudah terlihat -> klik lagi = sembunyikan saja
            if (alreadyVisible) {
                hideCard(selectedCCTV);
                return;
            }

            const iframe = selectedCCTV.querySelector('iframe');
            const loader = selectedCCTV.querySelector('.iframe-loader');

            if (iframe && !iframe.src && loader) {
                loader.style.display = 'block';
                iframe.src = iframe.dataset.src;
                iframe.onload = () => { if (loader) loader.style.display = 'none'; };
            }

            // Mode multi: langsung tampilkan tanpa menyembunyikan yang lain
            // Tampilkan CCTV yang dipilih (showCard akan sync toggle & checkbox)
            showCard(selectedCCTV);

            updateActiveCCTVCount();
            saveActiveCCTVState();
        }

        // Fungsi untuk menampilkan semua CCTV di sekolah tertentu
        function toggleAllSchoolCCTV(namaSekolah) {
            const schoolSlug = slugify(namaSekolah);
            const cards = document.querySelectorAll(`.cctv-card[data-sekolah="${schoolSlug}"]`);

            const anyVisible = Array.from(cards).some(card => card.style.display === 'block');
            const targetShow = !anyVisible;

            cards.forEach(card => {
                card.style.display = targetShow ? 'block' : 'none';
                card.dataset.isActive = targetShow ? '1' : '0';

                // Toggle di dalam card
                const cardCheckbox = card.querySelector('.toggle-switch input[type="checkbox"]');
                if (cardCheckbox) {
                    cardCheckbox.checked = targetShow;
                }
                

                // Checkbox di sidebar
                const sidebarCheckbox = document.getElementById(`checkbox-${card.id}`);
                if (sidebarCheckbox) {
                    sidebarCheckbox.checked = targetShow;
                }

                // Lazy load iframe kalau tampil
                if (targetShow) {
                    const iframe = card.querySelector('iframe');
                    if (iframe && !iframe.src) {
                        iframe.src = iframe.dataset.src;
                    }
                }
            });

            // Update ikon mata
            const eyeIcon = document.getElementById(`eye-${schoolSlug}`);
            if (eyeIcon) {
                eyeIcon.classList.remove('fa-eye', 'fa-eye-slash');
                eyeIcon.classList.add(targetShow ? 'fa-eye' : 'fa-eye-slash');
            }
            // perbaiki variabel salah (sekolahSlug tidak didefinisikan di fungsi ini)
            updateSchoolEyeIcon(schoolSlug);
            updateHideAllButtonState(); 
            updateActiveCCTVCount();
            saveActiveCCTVState();
        }

        // Toggle dari switch pada kartu di grid (satu-satunya definisi; hapus duplikat di bawah)
        function toggleCCTV(el, cardId) {
            const card = document.getElementById(cardId);
            if (!card) return;

            const sidebarCheckbox = document.getElementById('checkbox-' + cardId);
            const checked = !!el.checked;

            if (checked) {
                showCard(card);
                card.dataset.isActive = '1';
                if (sidebarCheckbox) sidebarCheckbox.checked = true;
                const iframe = card.querySelector('iframe');
                if (iframe && !iframe.src) iframe.src = iframe.dataset.src;
            } else {
                hideCard(card);
                card.dataset.isActive = '0';
                if (sidebarCheckbox) sidebarCheckbox.checked = false;
            }

            updateSchoolEyeIcon(card.dataset.sekolah);
            updateHideAllButtonState();
            updateActiveCCTVCount();
            saveActiveCCTVState();
        }

        // Toggle dari checkbox di sidebar per titik CCTV
        function toggleCCTVFromSidebar(checkbox) {
            const cardId = checkbox.dataset.cardId;
            let card = document.getElementById(cardId);

            // Jika belum dirender dan ingin ditampilkan -> render dulu
            if (!card && checkbox.checked) {
                ensureCardRenderedById(cardId);
                card = document.getElementById(cardId);
            }
            if (!card) return;

            if (checkbox.checked) {
                card.style.display = 'block';
                card.dataset.isActive = '1';
                const cardCheckbox = card.querySelector('.toggle-switch input');
                if (cardCheckbox) cardCheckbox.checked = true;
                const iframe = card.querySelector('iframe');
                if (iframe && !iframe.src) iframe.src = iframe.dataset.src;
            } else {
                card.style.display = 'none';
                card.dataset.isActive = '0';
                const cardCheckbox = card.querySelector('.toggle-switch input');
                if (cardCheckbox) cardCheckbox.checked = false;
            }

            const sekolahSlug = card.dataset.sekolah;
            updateSchoolEyeIcon(schoolSlug);
            updateHideAllButtonState();
            updateActiveCCTVCount();
            saveActiveCCTVState();
        }

    // (Definisi toggleCCTV duplikat dihapus untuk mencegah perilaku tidak konsisten)

        // Tampilkan jumlah CCTV aktif (kartu yang terlihat) secara live
        function updateActiveCCTVCount() {
            const el = document.getElementById('activeCCTVCountCard');
            if (!el) return;
            el.textContent = visibleCardsCount();
        }

        // Fungsi helper untuk slugify
        function slugify(text) {
            return text.toString().toLowerCase()
                .replace(/\s+/g, '-')
                .replace(/[^\w\-]+/g, '')
                .replace(/\-\-+/g, '-')
                .replace(/^-+/, '')
                .replace(/-+$/, '');
        }

        // Fungsi untuk dashboard admin
        function showDashboard() {
            alert('Dashboard Admin - Fitur ini akan menampilkan statistik lengkap, laporan keamanan, dan pengaturan sistem CCTV.');
            closeSidebar();
        }

        // Fungsi untuk about
        function showAbout() {
            alert('Tentang Sistem:\n\nDashboard CCTV Sekolah DIY\nVersi 1.0\n\nSistem monitoring keamanan sekolah yang terintegrasi untuk memantau kondisi keamanan di seluruh sekolah di Daerah Istimewa Yogyakarta.\n\nDikembangkan oleh Dinas Pendidikan DIY');
            closeSidebar();
        }

        function closeSidebar() {
            const sidebar = document.getElementById('sidebar');
            const sidebarOverlay = document.getElementById('sidebarOverlay');
            sidebar.classList.remove('active');
            sidebarOverlay.classList.remove('active');
            document.body.style.overflow = '';
        }

        // Update tombol hide/show berdasarkan CCTV yang terlihat
        function updateHideAllButton() {
            const visibleCards = document.querySelectorAll('.cctv-card[style*="display: block"]');
            const hideAllBtn = document.getElementById('sidebarHideAllBtn');
            const hideAllText = document.getElementById('sidebarHideAllText');
            const hideAllIcon = hideAllBtn.querySelector('i');
            
            if (visibleCards.length > 0) {
                hideAllText.textContent = 'Sembunyikan';
                hideAllIcon.className = 'fas fa-eye-slash me-1';
                hideAllBtn.disabled = false;
                hideAllBtn.style.opacity = '1';
            }
        }

        // Helper: Save active CCTV card IDs to localStorage
        function saveActiveCCTVState() {
            const activeIds = Array.from(document.querySelectorAll('#cctvGrid .cctv-card'))
                .filter(card => card.style.display !== 'none')
                .map(card => card.id);
            localStorage.setItem('activeCCTVCardIds', JSON.stringify(activeIds));
        }

        // Helper: Restore active CCTV card IDs from localStorage
        function restoreActiveCCTVState() {
            const activeIds = JSON.parse(localStorage.getItem('activeCCTVCardIds') || '[]');
            activeIds.forEach(cardId => {
                if (ensureCardRenderedById(cardId)) {
                    const card = document.getElementById(cardId);
                    showCard(card);
                    // Sync sidebar checkbox and card toggle
                    const sidebarCheckbox = document.getElementById('checkbox-' + cardId);
                    if (sidebarCheckbox) sidebarCheckbox.checked = true;
                    const cardCheckbox = card.querySelector('.toggle-switch input');
                    if (cardCheckbox) cardCheckbox.checked = true;
                }
            });
            // Sync icons and counts
            document.querySelectorAll('[id^="eye-"]').forEach(icon => {
                const slug = icon.id.replace('eye-', '');
                updateSchoolEyeIcon(slug);
            });
            updateHideAllButtonState();
            updateActiveCCTVCount();
        }

        document.addEventListener('DOMContentLoaded', function() {
            // Inisialisasi sidebar
            const sidebar = document.getElementById('sidebar');
            const sidebarToggle = document.getElementById('sidebarToggle');
            const sidebarClose = document.getElementById('sidebarClose');
            const sidebarOverlay = document.getElementById('sidebarOverlay');

            // Hitung tinggi navbar aktual lalu set CSS variable agar jarak atas konsisten di mobile & desktop
            const nav = document.querySelector('.navbar');
            if (nav) {
                const h = nav.getBoundingClientRect().height;
                document.documentElement.style.setProperty('--navbar-height', h + 'px');
            }

            document.querySelectorAll('.toggle-switch input').forEach(toggle => {
            toggle.checked = false;
        });

        document.querySelectorAll('.cctv-point-checkbox').forEach(sidebarCheckbox => {
            sidebarCheckbox.checked = false;
        });

        document.querySelectorAll('.cctv-card').forEach(card => {
            card.style.display = 'none';
        });

        updateActiveCCTVCount();

            function openSidebar() {
                sidebar.classList.add('active');
                sidebarOverlay.classList.add('active');
                document.body.style.overflow = 'hidden';
            }

            function updateTime() {
                const now = new Date();
                const timeString = now.toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                });
                document.getElementById('currentTime').textContent = timeString;
            }

            // Panggil sekali untuk isi awal
            updateTime();

            // Perbarui setiap detik
            setInterval(updateTime, 1000);

            sidebarToggle.addEventListener('click', openSidebar);
            sidebarClose.addEventListener('click', closeSidebar);
            sidebarOverlay.addEventListener('click', closeSidebar);
            
            // Fungsi untuk hide/show semua CCTV
            document.getElementById('sidebarHideAllBtn').addEventListener('click', function() {
                const visibleCards = document.querySelectorAll('.cctv-card[style*="display: block"]');
                
                if (visibleCards.length > 0) {
                    // Jika ada CCTV yang terlihat, sembunyikan semuanya
                    visibleCards.forEach(card => {
                        card.style.display = 'none';
                        const checkbox = card.querySelector('.toggle-switch input');
                        if (checkbox) {
                            checkbox.checked = false;
                        }
                        
                        // Uncheck sidebar checkbox yang sesuai
                        const cardId = card.id;
                        const sidebarCheckbox = document.getElementById(`checkbox-${cardId}`);
                        if (sidebarCheckbox) {
                            sidebarCheckbox.checked = false;
                        }
                    });
                }
                
                updateActiveCCTVCount();
            });

            // Fungsi untuk pencarian di sidebar
            document.getElementById('sidebarSearchInput').addEventListener('input', function() {
                const searchTerm = this.value.toLowerCase();
                const dropdownItems = document.querySelectorAll('.dropdown-item');
                
                if (searchTerm.length === 0) {
                    dropdownItems.forEach(item => item.style.display = 'block');
                    return;
                }
                
                dropdownItems.forEach(item => {
                    const text = item.textContent.toLowerCase();
                    item.style.display = text.includes(searchTerm) ? 'block' : 'none';
                });
            });

            restoreActiveCCTVState();
        });