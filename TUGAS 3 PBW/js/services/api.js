const ApiService = (function () {
    let _cache = null;

    function loadData() {
        if (_cache) return Promise.resolve(_cache);
        return axios.get('data/dataBahanAjar.json')
            .then(resp => {
                _cache = resp.data || {};
                return _cache;
            })
            .catch(err => {
                console.error('Gagal memuat', err);
                Swal.fire({
                    icon: 'error',
                    title: 'Gagal',
                    text: 'Terjadi kesalahan.',
                    footer: err
                });
                _cache = {
                    upbjjList: [],
                    kategoriList: [],
                    pengirimanList: [],
                    paket: [],
                    stok: [],
                    tracking: []
                };
                return _cache;
            });
    }

    return {
        getData: function () {
            return loadData();
        },
        getUpbjjList: function () {
            return loadData().then(d => d.upbjjList || []);
        },
        getKategoriList: function () {
            return loadData().then(d => d.kategoriList || []);
        },
        getPengirimanList: function () {
            return loadData().then(d => d.pengirimanList || []);
        },
        getPaket: function () {
            return loadData().then(d => d.paket || []);
        },
        getStok: function () {
            return loadData().then(d => d.stok || []);
        },
        getTracking: function () {
            return loadData().then(d => d.tracking || []);
        },
        _clearCache: function () { _cache = null; }
    };
})();

window.ApiService = ApiService;