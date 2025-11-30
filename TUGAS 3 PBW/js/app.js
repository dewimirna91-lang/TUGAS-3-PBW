const { createApp, ref } = Vue;

const app = createApp({
    setup() {
        const tab = ref('dashboard');

        const state = ref({
            stok: [],
            tracking: [],
            paket: [],
            pengirimanList: []
        });

        function handleNewDO(newOrder) {
            console.log('New order received:', newOrder);
        }

        function changeTab(newTab) {
            tab.value = newTab;
        }

        return {
            tab,
            state,
            handleNewDO,
            changeTab
        };
    }
});

app.component('dashboard', Dashboard);
app.component('ba-stock-table', Stok);
app.component('do-tracking', Tracking);

function formatRupiah(value) {
    const n = Number(value) || 0;
    return n.toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
}

app.config.globalProperties.$formatRupiah = formatRupiah;

app.mount('#app');