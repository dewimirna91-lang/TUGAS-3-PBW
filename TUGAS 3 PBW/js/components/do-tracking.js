const Tracking = Vue.defineAsyncComponent(() => {
    return fetch('templates/do-tracking.html').then(response => response.text()).then(template => {
        return {
            template: template,
            data() {
                return {
                    paketList: [],
                    upbjjList: [],
                    pengirimanList: [],
                    derivedPaketFromItems: [],
                    dummyTrackingData: null,

                    form: {
                        nomorDO: "",
                        nim: "",
                        nama: "",
                        ekspedisi: "",
                        paketKode: "",
                        tanggalKirim: "",
                    },
                    searchQuery: '',
                    activeSearch: '',
                    orders: [],
                    showDetailModal: false,
                    detailOrder: null,
                    _activeOrderIndex: -1,
                    newHistoryNote: '',
                    today: new Date(),
                };
            },

            computed: {
                allPaketList() {
                    if (Array.isArray(this.paketList)) return this.paketList;
                    if (this.derivedPaketFromItems.length) return this.derivedPaketFromItems;
                    return [];
                },
                ekspedisiOptions() {
                    if (Array.isArray(this.pengirimanList) && this.pengirimanList.length) return this.pengirimanList;
                    if (Array.isArray(this.upbjjList) && this.upbjjList.length) return this.upbjjList;
                    if (Array.isArray(window.dataBahanAjar)) {
                        const set = new Set(window.dataBahanAjar.map(i => i.upbjj).filter(Boolean));
                        return Array.from(set);
                    }
                    return [];
                },
                paketDetail() {
                    const kode = this.form.paketKode;
                    if (!kode) return null;
                    return this.allPaketList.find(p => p.kode === kode) || null;
                },
                totalHarga() {
                    const harga = this.paketDetail && (this.paketDetail.harga || 0);
                    if (this && this.$formatRupiah) return this.$formatRupiah(harga);
                    return (Number(harga) || 0).toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
                },
                nextNomorDO() {
                    return this._generateNextDO();
                },
                displayedOrders() {
                    const all = Array.isArray(this.orders) ? this.orders : [];
                    const q = (this.activeSearch || '').toString().trim().toLowerCase();
                    if (!q) return all;
                    return all.filter(o => {
                        const nomor = (o.nomorDO || '').toString().toLowerCase();
                        const nim = (o.nim || '').toString().toLowerCase();
                        const nama = (o.nama || '').toString().toLowerCase();
                        return nomor.includes(q) || nim.includes(q) || nama.includes(q);
                    });
                },
            },

            methods: {
                _generateNextDO() {
                    const year = new Date().getFullYear();
                    const prefix = `DO${year}-`;
                    const numbers = [];
                    this.orders.forEach(o => {
                        if (typeof o.nomer === "string") return;
                        if (o.nomorDO && o.nomorDO.startsWith(prefix)) {
                            numbers.push(o.nomorDO);
                        }
                    });
                    if (typeof window.dataTracking === "object" && window.dataTracking !== null) {
                        Object.values(window.dataTracking).forEach(rec => {
                            if (rec && rec.nomorDO && rec.nomorDO.startsWith(prefix)) numbers.push(rec.nomorDO);
                        });
                    }
                    let maxSeq = 0;
                    numbers.forEach(str => {
                        const m = str.match(new RegExp(`DO${year}-(\\d+)`));
                        if (m && m[1]) {
                            const v = parseInt(m[1], 10);
                            if (v > maxSeq) maxSeq = v;
                        }
                    });

                    const next = (maxSeq + 1).toString().padStart(3, '0');
                    return `${prefix}${next}`;
                },
                _formatDateISO(d) {
                    if (!d) return '';
                    const y = d.getFullYear();
                    const m = (d.getMonth() + 1).toString().padStart(2, '0');
                    const day = d.getDate().toString().padStart(2, '0');
                    return `${y}-${m}-${day}`;
                },
                validateForm(item) {
                    let isValid = true;
                    const fields = ['nomorDO', 'nim', 'nama', 'ekspedisi', 'paketKode', 'tanggalKirim'];

                    fields.forEach(field => {
                        const feedback = document.getElementById(`${field}-msg`);
                        const input = document.getElementById(`${field}`);
                        const value = item[field];
                        if (input) input.classList.remove('is-invalid');
                        if (feedback) feedback.textContent = '';
                        if (!value || value === '') {
                            isValid = false;
                            if (input) input.classList.add('is-invalid');
                            if (feedback) feedback.textContent = `${field.charAt(0).toUpperCase() + field.slice(1)} harus diisi`;
                        } else {
                            if (field === "ekspedisi") {
                                const isValidEkspedisi = Array.isArray(this.ekspedisiOptions) ? this.ekspedisiOptions.some(e => {
                                    if (typeof e === "string") return e === value;
                                    if (e.kode) return e.kode === value;
                                    if (e.nama) return e.nama === value;
                                    return false;
                                }) : false;
                                console.log("Validating ekspedisi:", value, this.ekspedisiOptions, isValidEkspedisi);

                                if (!isValidEkspedisi) {
                                    isValid = false;
                                    if (input) input.classList.add("is-invalid");
                                    if (feedback) feedback.textContent = "Ekspedisi tidak valid";
                                }
                            }
                            if (field === 'paketKode') {
                                const isValidPaket = Array.isArray(this.allPaketList) ? this.allPaketList.some(p => p.kode === value) : false;
                                console.log('Validating paketKode:', value, this.allPaketList, isValidPaket);

                                if (!isValidPaket) {
                                    isValid = false;
                                    if (input) input.classList.add('is-invalid');
                                    if (feedback) feedback.textContent = 'Paket tidak valid';
                                }
                            }
                        }
                    });

                    return isValid;
                },
                resetValidation() {
                    const fields = ['kode', 'judul', 'kategori', 'upbjj', 'lokasiRak', 'harga'];
                    fields.forEach(field => {
                        const input = document.getElementById(`${field}`);
                        const feedback = document.getElementById(`${field}-msg`);
                        if (input) input.classList.remove('is-invalid');
                        if (feedback) feedback.textContent = '';
                    });
                },
                newDO() {
                    this.form.nomorDO = this._generateNextDO();
                    this.form.tanggalKirim = this._formatDateISO(new Date());
                    this.form.nim = '';
                    this.form.nama = '';
                    this.form.ekspedisi = this.ekspedisiOptions.length ? this.ekspedisiOptions[0] : '';
                    this.form.paketKode = this.allPaketList.length ? this.allPaketList[0].kode : '';
                },
                applySearch() {
                    this.activeSearch = (this.searchQuery || '').toString().trim();
                },
                clearSearch() {
                    this.searchQuery = '';
                    this.activeSearch = '';
                },
                saveDO() {
                    if (!this.validateForm(this.form)) return;

                    const paket = this.paketDetail;
                    const total = paket ? (paket.harga || 0) : 0;

                    const order = {
                        nomorDO: this.form.nomorDO || this._generateNextDO(),
                        nim: this.form.nim,
                        nama: this.form.nama,
                        paketKode: this.form.paketKode,
                        paketNama: paket ? (paket.nama || paket.title || paket.label || paket.kode) : '',
                        ekspedisi: this.form.ekspedisi,
                        tanggalKirim: this.form.tanggalKirim,
                        total: total,
                        status: 'Dalam Proses',
                        perjalanan: []
                    };

                    this.orders.push(order);
                    this.newDO();
                },
                badgeClass(status) {
                    if (!status) return "badge bg-secondary";
                    if (status === "Dalam Perjalanan") return "badge bg-primary";
                    if (status === "Dalam Proses") return "badge bg-warning text-dark";
                    if (status === "Dikirim") return "badge bg-info";
                    if (status === "Selesai") return "badge bg-success";
                    return "badge bg-secondary";
                },
                openDetail(order) {
                    let target = null;
                    if (typeof order === 'string') {
                        target = this.orders.find(x => x.nomorDO === order) || null;
                    } else if (order && order.nomorDO) {
                        target = this.orders.find(x => x.nomorDO === order.nomorDO) || order;
                    } else {
                        target = null;
                    }
                    if (target) {
                        this._activeOrderIndex = this.orders.findIndex(x => x.nomorDO === target.nomorDO);
                        this.detailOrder = JSON.parse(JSON.stringify(target));
                    } else {
                        this._activeOrderIndex = -1;
                        this.detailOrder = null;
                    }
                    this.newHistoryNote = '';
                    this.showDetailModal = !!this.detailOrder;
                },
                closeDetail() {
                    this.showDetailModal = false;
                    this.detailOrder = null;
                    this._activeOrderIndex = -1;
                    this.newHistoryNote = '';
                },
                addPerjalanan() {
                    if (!this.detailOrder) return;
                    const note = (this.newHistoryNote || '').toString().trim();
                    if (!note) return;

                    const entry = {
                        waktu: new Date().toISOString(),
                        keterangan: note
                    };
                    if (this._activeOrderIndex !== -1 && this.orders[this._activeOrderIndex]) {
                        const ord = this.orders[this._activeOrderIndex];
                        if (!Array.isArray(ord.perjalanan)) ord.perjalanan = [];
                        ord.perjalanan.push(entry);
                        ord.status = 'Dalam Perjalanan';
                        this.detailOrder.perjalanan = JSON.parse(JSON.stringify(ord.perjalanan));
                        this.detailOrder.status = ord.status;
                    } else {
                        if (!Array.isArray(this.detailOrder.perjalanan)) this.detailOrder.perjalanan = [];
                        this.detailOrder.perjalanan.push(entry);
                        this.detailOrder.status = 'Dalam Perjalanan';
                    }

                    this.newHistoryNote = '';
                },
                markSelesai() {
                    if (this._activeOrderIndex !== -1 && this.orders[this._activeOrderIndex]) {
                        this.orders[this._activeOrderIndex].status = 'Selesai';
                        if (this.detailOrder) this.detailOrder.status = 'Selesai';
                    }
                    this.newHistoryNote = '';
                },
                paketIsiList(p) {
                    if (!p) return [];
                    return p.isi || p.items || p.list || [];
                },
                fmtTanggalDisplay(d) {
                    if (!d) return '-';
                    try {
                        const dt = new Date(d);
                        return dt.toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
                    } catch (e) {
                        return d;
                    }
                },
                fmtTanggalWaktuDisplay(d) {
                    if (!d) return '-';
                    try {
                        const dt = new Date(d);
                        return dt.toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
                    } catch (e) {
                        return d;
                    }
                },
                _buildDerivedPaketFromItems() {
                    if (Array.isArray(window.dataBahanAjar) && !this.paketList) {
                        this.derivedPaketFromItems = window.dataBahanAjar.map(it => ({
                            kode: it.kode || ("PKT-" + (it.kode || Math.random().toString(36).slice(2, 7))),
                            nama: it.judul || it.nama || ("Paket " + (it.kode || "")),
                            isi: [it.judul || ""],
                            harga: it.harga || 0
                        }));
                    }
                },
                setStatus(order, status) {
                    const idx = this.orders.findIndex(o => o.nomorDO === order.nomorDO);
                    if (idx !== -1) {
                        this.orders[idx].status = status;
                    }
                },
                getPerjalananSorted(order) {
                    const arr = order && Array.isArray(order.perjalanan) ? [...order.perjalanan] : [];
                    return arr.sort((a, b) => {
                        const ta = new Date(a.waktu).getTime() || 0;
                        const tb = new Date(b.waktu).getTime() || 0;
                        return tb - ta;
                    });
                },
                toggleBodyClass() {
                    const anyOpen = !!(this.showAddModal || this.showEditModal);
                    try {
                        if (anyOpen) {
                            document.body.classList.add('modal-open');
                        } else {
                            document.body.classList.remove('modal-open');
                        }
                    } catch (e) {
                    }
                },
                _getPaketNama(kode) {
                    if (!kode) return '';
                    const paket = this.allPaketList.find(p => p.kode === kode);
                    return paket ? (paket.nama || paket.title || paket.label || kode) : kode;
                },
            },
            watch: {
                'form.paketKode'(nv, ov) {
                    if (!this.form.tanggalKirim) {
                        this.form.tanggalKirim = this._formatDateISO(new Date());
                    }
                },
                'form.nim'(nv, ov) {
                    this.form.nim = (nv || '').trim();
                    if (!this.form.nim) {
                        this.form.nama = '';
                        return;
                    }
                    if (Array.isArray(this.orders) && this.orders.length) {
                        const found = this.orders.find(o => (o.nim || '').toString().trim().toLowerCase() === this.form.nim.toString().trim().toLowerCase());
                        if (found && found.nama) {
                            this.form.nama = found.nama;
                            return;
                        }
                    }
                    const searchInDummy = (data) => {
                        if (!data) return null;
                        if (Array.isArray(data)) {
                            for (const el of data) {
                                if (!el || typeof el !== 'object') continue;
                                const keys = Object.keys(el);
                                if (keys.length === 1 && el[keys[0]] && typeof el[keys[0]] === 'object') {
                                    const rec = el[keys[0]];
                                    if ((rec.nim && rec.nim.toString().trim().toLowerCase() === this.form.nim.toString().trim().toLowerCase()) || (rec.nomorDO && rec.nomorDO.toString().trim().toLowerCase() === this.form.nim.toString().trim().toLowerCase())) return rec;
                                } else {
                                    if ((el.nim && el.nim.toString().trim().toLowerCase() === this.form.nim.toString().trim().toLowerCase()) || (el.nomorDO && el.nomorDO.toString().trim().toLowerCase() === this.form.nim.toString().trim().toLowerCase())) return el;
                                }
                            }
                            return null;
                        }
                        if (typeof data === 'object') {
                            for (const k of Object.keys(data)) {
                                const rec = data[k];
                                if (!rec || typeof rec !== 'object') continue;
                                if ((rec.nim && rec.nim.toString().trim().toLowerCase() === this.form.nim.toString().trim().toLowerCase()) || (rec.nomorDO && rec.nomorDO.toString().trim().toLowerCase() === this.form.nim.toString().trim().toLowerCase())) return rec;
                            }
                        }
                        return null;
                    };

                    let rec = null;
                    if (this.dummyTrackingData) rec = searchInDummy(this.dummyTrackingData);
                    if (!rec && typeof window.dataTracking === 'object' && window.dataTracking !== null) {
                        rec = searchInDummy(window.dataTracking);
                    }

                    if (rec && rec.nama) {
                        this.form.nama = rec.nama;
                    }
                },
                showDetailModal() {
                    this.toggleBodyClass();
                }
            },

            mounted() {
                this.newDO();
                if (typeof ApiService === 'undefined') {
                    console.error('Terjadi kesalahan pada API service.');
                    Swal.fire({
                        icon: 'error',
                        title: 'Oops...',
                        text: 'Terjadi kesalahan pada API service.'
                    });
                    this._buildDerivedPaketFromItems();
                    if (typeof window.dataTracking === "object" && window.dataTracking !== null) {
                        const arr = Object.keys(window.dataTracking).map(k => {
                            const rec = window.dataTracking[k];
                            return {
                                nomorDO: rec.nomorDO || k,
                                nim: rec.nim || rec.namaN || "",
                                nama: rec.nama || rec.namaPenerima || "",
                                paketKode: rec.paket || "",
                                paketNama: rec.namaPaket || rec.paket || "",
                                ekspedisi: rec.ekspedisi || "",
                                tanggalKirim: rec.tanggalKirim || rec.tanggal || "",
                                total: rec.total || rec.totalPembayaran || 0,
                                status: rec.status || "Dalam Proses",
                                perjalanan: Array.isArray(rec.perjalanan) ? rec.perjalanan : []
                            };
                        });
                        this.orders = arr;
                    }
                } else {
                    Promise.all([
                        ApiService.getPaket(),
                        ApiService.getPengirimanList(),
                        ApiService.getUpbjjList(),
                        ApiService.getTracking()
                    ]).then(([paket, pengiriman, upbjj, tracking]) => {
                        this.paketList = paket || [];
                        this.pengirimanList = pengiriman || [];
                        this.upbjjList = upbjj || [];
                        this.dummyTrackingData = tracking || null;
                        const normalizeTracking = (data) => {
                            const out = [];
                            if (!data) return out;
                            if (Array.isArray(data)) {
                                data.forEach(el => {
                                    if (el && typeof el === 'object') {
                                        const keys = Object.keys(el);
                                        if (keys.length === 1 && el[keys[0]] && typeof el[keys[0]] === 'object') {
                                            const rec = el[keys[0]];
                                            const paketNama = this._getPaketNama(rec.paket || '');
                                            out.push({
                                                nomorDO: rec.nomorDO || keys[0],
                                                nim: rec.nim || rec.namaN || '',
                                                nama: rec.nama || rec.namaPenerima || '',
                                                paketKode: rec.paket || '',
                                                paketNama: paketNama || rec.namaPaket || rec.paket || '',
                                                ekspedisi: rec.ekspedisi || '',
                                                tanggalKirim: rec.tanggalKirim || rec.tanggal || '',
                                                total: rec.total || rec.totalPembayaran || 0,
                                                status: rec.status || 'Dalam Proses',
                                                perjalanan: Array.isArray(rec.perjalanan) ? rec.perjalanan : []
                                            });
                                        } else {
                                            const rec = el;
                                            const paketNama = this._getPaketNama(rec.paket || '');
                                            out.push({
                                                nomorDO: rec.nomorDO || (rec.id || ''),
                                                nim: rec.nim || rec.namaN || '',
                                                nama: rec.nama || rec.namaPenerima || '',
                                                paketKode: rec.paket || '',
                                                paketNama: paketNama || rec.namaPaket || rec.paket || '',
                                                ekspedisi: rec.ekspedisi || '',
                                                tanggalKirim: rec.tanggalKirim || rec.tanggal || '',
                                                total: rec.total || rec.totalPembayaran || 0,
                                                status: rec.status || 'Dalam Proses',
                                                perjalanan: Array.isArray(rec.perjalanan) ? rec.perjalanan : []
                                            });
                                        }
                                    }
                                });
                                return out;
                            }
                            if (typeof data === 'object') {
                                Object.keys(data).forEach(k => {
                                    const rec = data[k];
                                    if (rec && typeof rec === 'object') {
                                        const paketNama = this._getPaketNama(rec.paket || '');
                                        out.push({
                                            nomorDO: rec.nomorDO || k,
                                            nim: rec.nim || rec.namaN || '',
                                            nama: rec.nama || rec.namaPenerima || '',
                                            paketKode: rec.paket || '',
                                            paketNama: paketNama || rec.namaPaket || rec.paket || '',
                                            ekspedisi: rec.ekspedisi || '',
                                            tanggalKirim: rec.tanggalKirim || rec.tanggal || '',
                                            total: rec.total || rec.totalPembayaran || 0,
                                            status: rec.status || 'Dalam Proses',
                                            perjalanan: Array.isArray(rec.perjalanan) ? rec.perjalanan : []
                                        });
                                    }
                                });
                            }
                            return out;
                        };
                        if ((!Array.isArray(this.paketList) || this.paketList.length === 0) && typeof ApiService !== 'undefined') {
                            ApiService.getStok().then(stok => {
                                this.derivedPaketFromItems = (stok || []).map(it => ({
                                    kode: it.kode || ('PKT-' + Math.random().toString(36).slice(2, 7)),
                                    nama: it.judul || it.nama || ('Paket ' + (it.kode || '')),
                                    isi: [it.judul || ''],
                                    harga: it.harga || 0
                                }));
                                this.$nextTick(() => { });
                            });
                        }
                        if (this.dummyTrackingData) {
                            this.orders = normalizeTracking(this.dummyTrackingData);
                        }
                    }).catch(err => {
                        console.warn('Gagal mengambil data dari API Service', err);
                    });
                }
                this._escHandler = (e) => {
                    if (e.key === 'Escape' || e.key === 'Esc') {
                        this.clearSearch();
                    }
                };
                window.addEventListener('keydown', this._escHandler);
            },

            unmounted() {
                try {
                    window.removeEventListener('keydown', this._escHandler);
                } catch (e) {
                }
            }
        };
    });
});