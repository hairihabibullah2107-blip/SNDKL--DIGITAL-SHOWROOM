import { useCallback, useEffect, useMemo, useState } from 'react';
import { Instagram, Lock, MessageCircle, RefreshCw } from 'lucide-react';
import { AdminDashboardSupabase } from './components/AdminDashboardSupabase';
import { loadShowroomBootstrap } from './lib/showroom-bootstrap';
import type { Category, Product } from './types';

const WA_NUMBER = '6282266412844';
const money = (value: number) => new Intl.NumberFormat('id-ID').format(value);

const garmentPrices = [
  { material: 'Combed 30s', short: 55000, long: 65000 },
  { material: 'Combed 24s', short: 65000, long: 75000 },
];
const addOns = [
  { title: 'Up Size XXL–XXXL', price: 10000, note: 'Tambahan ukuran' },
  { title: 'Tambah Karet Lengan', price: 10000, note: 'Finishing lengan' },
  { title: 'Kerah Kancing', price: 25000, note: 'Model kerah kancing' },
  { title: 'Packing Exclusive', price: 15000, note: 'Kemasan premium' },
];
const packages = [
  { name: 'Basic', price: 70000, details: ['Kaos Combed 30s', 'Sablon DTF 1 sisi (A4)'] },
  { name: 'Standard', price: 85000, details: ['Kaos Combed 30s', 'Sablon DTF 1 sisi (A3)', 'Sablon DTF 1 sisi (Logo)'] },
  { name: 'Exclusive', price: 99000, details: ['Kaos Combed 24s', 'Sablon DTF 1 sisi (A3)', 'Sablon DTF 2 logo'] },
];

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(() =>
    typeof window !== 'undefined' &&
    (window.location.pathname.endsWith('/admin') || new URLSearchParams(window.location.search).get('view') === 'admin')
  );
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [brandName, setBrandName] = useState('SANDIKALE');
  const [brandTagline, setBrandTagline] = useState('DESIGN & PRODUCTION');
  const [instagramUrl, setInstagramUrl] = useState('https://instagram.com/_sandikale');
  const [instagramHandle, setInstagramHandle] = useState('@_sandikale');
  const [storeAddress, setStoreAddress] = useState('Dusun Penangke, Desa Sesaot, Narmada, Lombok Barat, NTB');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 3200);
  }, []);

  const load = async () => {
    setRefreshing(true);
    try {
      const data = await loadShowroomBootstrap();
      setCategories(data.categories);
      setProducts(data.products);
      setBrandName(data.siteContent.brandName || 'SANDIKALE');
      setBrandTagline('DESIGN & PRODUCTION');
      setInstagramUrl(data.siteContent.instagramUrl || 'https://instagram.com/_sandikale');
      setInstagramHandle(data.siteContent.instagramHandle || '@_sandikale');
      setStoreAddress(data.siteContent.storeAddress || 'Dusun Penangke, Desa Sesaot, Narmada, Lombok Barat, NTB');
    } catch (error) {
      console.error('Showroom catalog failed to load:', error);
      notify('Katalog belum dapat dimuat. Silakan coba muat ulang.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { void load(); }, []);
  useEffect(() => {
    const onPopState = () => setIsAdminRoute(
      window.location.pathname.endsWith('/admin') || new URLSearchParams(window.location.search).get('view') === 'admin'
    );
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const categoryMatch = activeCategory === 'all' || product.categorySlug === activeCategory;
      const searchMatch = !query || [product.name, product.categoryName, product.description, product.fabricWeight]
        .some((value) => String(value || '').toLowerCase().includes(query));
      return categoryMatch && searchMatch;
    });
  }, [products, activeCategory, search]);

  const openAdmin = () => {
    window.history.pushState({}, '', '?view=admin');
    setIsAdminRoute(true);
  };
  const exitAdmin = () => {
    window.history.pushState({}, '', window.location.pathname);
    setIsAdminRoute(false);
    void load();
  };

  if (isAdminRoute) return <AdminDashboardSupabase onExitAdmin={exitAdmin} onToast={notify} />;

  return (
    <div className="min-h-screen bg-[#f5f5f3] text-[#171717]">
      <header className="sticky top-0 z-40 border-b border-black/10 bg-[#f5f5f3]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-8">
          <a href="#top" className="font-display text-2xl font-extrabold tracking-tight">{brandName}</a>
          <nav className="hidden items-center gap-7 text-xs font-bold uppercase tracking-[.14em] md:flex">
            <a href="#pricelist" className="hover:text-[#7a1f2b]">Pricelist</a>
            <a href="#catalog" className="hover:text-[#7a1f2b]">Catalog</a>
            <a href="#contact" className="hover:text-[#7a1f2b]">Kontak</a>
          </nav>
          <button onClick={() => { void load(); }} disabled={refreshing} aria-label="Muat ulang katalog" className="flex h-9 items-center gap-2 rounded border border-black/15 px-3 text-xs font-semibold uppercase tracking-wider hover:bg-black hover:text-white disabled:opacity-50">
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /> <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </header>

      <main id="top">
        <section className="relative overflow-hidden bg-[#101010] text-white">
          <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 75% 35%, #7a1f2b 0, transparent 38%), linear-gradient(120deg, transparent, #333)' }} />
          <div className="relative mx-auto grid min-h-[420px] max-w-7xl items-end gap-8 px-4 py-16 md:min-h-[500px] md:grid-cols-[1.2fr_.8fr] md:px-8 md:py-20">
            <div className="max-w-3xl">
              <p className="mb-5 text-xs font-bold uppercase tracking-[.28em] text-[#c66b75]">{brandTagline} / CUSTOM APPAREL</p>
              <h1 className="font-display text-5xl font-extrabold uppercase leading-[.95] tracking-tight sm:text-6xl md:text-8xl">Custom apparel.<br /><span className="text-[#a63a48]">Your identity.</span></h1>
              <p className="mt-6 max-w-xl text-sm leading-7 text-white/65 md:text-base">Lihat pilihan harga, paket sablon, dan katalog produk SANDIKALE. Semua informasi tersedia untuk membantu kamu menentukan kebutuhan custom apparel.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#pricelist" className="rounded bg-white px-6 py-3 text-xs font-extrabold uppercase tracking-widest text-black hover:bg-[#a63a48] hover:text-white">Lihat Pricelist</a>
                <a href="#catalog" className="rounded border border-white/30 px-6 py-3 text-xs font-extrabold uppercase tracking-widest hover:bg-white/10">Jelajahi Catalog</a>
              </div>
            </div>
            <div className="hidden justify-self-end border-l border-white/15 pl-8 md:block">
              <p className="text-xs uppercase tracking-[.2em] text-white/40">SANDIKALE / 001</p>
              <p className="mt-3 max-w-[230px] font-display text-3xl font-bold uppercase leading-tight">Quality apparel, made with purpose.</p>
            </div>
          </div>
        </section>

        <section id="pricelist" className="scroll-mt-20 py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-4 md:px-8">
            <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div><p className="text-xs font-bold uppercase tracking-[.22em] text-[#7a1f2b]">Harga transparan</p><h2 className="mt-2 font-display text-4xl font-extrabold uppercase md:text-6xl">Pricelist</h2></div>
              <p className="max-w-md text-sm leading-6 text-neutral-500">Harga kaos dan layanan tambahan SANDIKALE. Seluruh harga dalam Rupiah.</p>
            </div>

            <div className="grid gap-8 lg:grid-cols-[1.15fr_.85fr]">
              <div className="overflow-hidden border border-black/15 bg-white">
                <div className="bg-[#111] px-5 py-4 text-white"><h3 className="font-display text-lg font-bold uppercase tracking-wide">Kaos &amp; Add-on</h3><p className="mt-1 text-xs text-white/55">Bahan nyaman + hasil sablon berkualitas</p></div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[440px] text-left text-sm">
                    <thead className="bg-neutral-100 text-[11px] uppercase tracking-wider text-neutral-500"><tr><th className="px-5 py-3">Jenis kaos</th><th className="px-5 py-3 text-right">Lengan pendek</th><th className="px-5 py-3 text-right">Lengan panjang</th></tr></thead>
                    <tbody>{garmentPrices.map((item) => <tr key={item.material} className="border-t border-black/10"><td className="px-5 py-4 font-semibold">{item.material}</td><td className="px-5 py-4 text-right font-bold tabular-nums">Rp {money(item.short)}</td><td className="px-5 py-4 text-right font-bold tabular-nums">Rp {money(item.long)}</td></tr>)}</tbody>
                  </table>
                </div>
                <p className="px-5 py-3 text-xs text-neutral-500">Daftar harga kaos untuk size XS–XL.</p>
                <div className="grid gap-px bg-black/10 sm:grid-cols-2">{addOns.map((item) => <div key={item.title} className="flex items-center justify-between gap-3 bg-white px-5 py-4"><div><p className="text-sm font-bold">{item.title}</p><p className="mt-1 text-[11px] text-neutral-500">{item.note}</p></div><p className="whitespace-nowrap text-sm font-extrabold">+ Rp {money(item.price)}</p></div>)}</div>
              </div>

              <div className="border border-black/15 bg-white">
                <div className="bg-[#7a1f2b] px-5 py-4 text-white"><h3 className="font-display text-lg font-bold uppercase tracking-wide">Paket Custom</h3><p className="mt-1 text-xs text-white/70">Lebih hemat + desain sesukamu</p></div>
                <div className="divide-y divide-black/10">{packages.map((item, index) => <article key={item.name} className="p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-neutral-500">Paket 0{index + 1}</p><h4 className="mt-1 font-display text-2xl font-extrabold uppercase">{item.name}</h4></div><p className="whitespace-nowrap text-lg font-extrabold tabular-nums">Rp {money(item.price)}</p></div><ul className="mt-4 space-y-2 text-sm text-neutral-600">{item.details.map((detail) => <li key={detail} className="flex gap-2"><span className="text-[#7a1f2b]">—</span>{detail}</li>)}</ul></article>)}</div>
                <p className="px-5 pb-5 text-[11px] italic text-neutral-500">*Gambar produk pada materi promosi hanya contoh.</p>
              </div>
            </div>
          </div>
        </section>

        <section id="catalog" className="scroll-mt-20 border-y border-black/10 bg-white py-16 md:py-24">
          <div className="mx-auto max-w-7xl px-4 md:px-8">
            <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div><p className="text-xs font-bold uppercase tracking-[.22em] text-[#7a1f2b]">Pilihan produk</p><h2 className="mt-2 font-display text-4xl font-extrabold uppercase md:text-6xl">Catalog</h2></div>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari produk..." aria-label="Cari produk katalog" className="h-11 w-full border border-black/15 bg-[#f7f7f5] px-4 text-sm outline-none focus:border-[#7a1f2b] md:max-w-xs" />
            </div>
            <div className="mt-7 flex gap-2 overflow-x-auto pb-2">
              <button onClick={() => setActiveCategory('all')} className={`whitespace-nowrap border px-4 py-2 text-xs font-bold uppercase tracking-wider ${activeCategory === 'all' ? 'border-[#111] bg-[#111] text-white' : 'border-black/15 hover:border-[#7a1f2b]'}`}>Semua</button>
              {categories.map((category) => <button key={category.id} onClick={() => setActiveCategory(category.slug)} className={`whitespace-nowrap border px-4 py-2 text-xs font-bold uppercase tracking-wider ${activeCategory === category.slug ? 'border-[#111] bg-[#111] text-white' : 'border-black/15 hover:border-[#7a1f2b]'}`}>{category.name}</button>)}
            </div>

            {loading ? <div className="py-20 text-center text-sm text-neutral-500">Memuat katalog SANDIKALE...</div> : visibleProducts.length ? <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{visibleProducts.map((product) => <article key={product.id} className="group overflow-hidden border border-black/10 bg-[#f7f7f5]"><div className="aspect-[4/4.5] overflow-hidden bg-[#ededeb]">{product.images[0] ? <img src={product.images[0]} alt={product.name} loading="lazy" className="h-full w-full object-contain p-5 transition-transform duration-300 group-hover:scale-[1.03]" /> : <div className="flex h-full items-center justify-center font-display text-4xl font-extrabold text-black/15">SNDKL</div>}</div><div className="p-5"><p className="text-[10px] font-bold uppercase tracking-[.18em] text-[#7a1f2b]">{product.categoryName}</p><h3 className="mt-2 font-display text-xl font-extrabold uppercase">{product.name}</h3><p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-neutral-500">{product.description || product.fabricWeight}</p><p className="mt-4 text-lg font-extrabold">Rp {money(product.price)}</p><p className="mt-1 text-[10px] uppercase tracking-wider text-neutral-400">{product.madeToOrder ? 'Made to order' : 'Produk katalog'} · {product.fit}</p></div></article>)}</div> : <div className="mt-8 border border-dashed border-black/20 py-16 text-center"><p className="font-display text-xl font-bold uppercase">Belum ada produk tersedia</p><p className="mt-2 text-sm text-neutral-500">Produk yang dipublikasikan admin akan tampil di bagian ini.</p></div>}
          </div>
        </section>
      </main>

      <footer id="contact" className="scroll-mt-20 bg-[#101010] py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 md:flex-row md:items-end md:justify-between md:px-8">
          <div><p className="font-display text-3xl font-extrabold uppercase">{brandName}</p><p className="mt-2 text-xs uppercase tracking-[.2em] text-white/45">{brandTagline}</p><p className="mt-5 max-w-md text-xs leading-6 text-white/55">{storeAddress}</p><p className="mt-1 text-xs text-white/55">WhatsApp: +62 822-6641-2844</p></div>
          <div className="flex flex-wrap gap-3"><a href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Halo SANDIKALE, saya ingin bertanya tentang pricelist dan katalog.')}`} target="_blank" rel="noreferrer" className="flex h-11 items-center gap-2 bg-[#7a1f2b] px-5 text-xs font-bold uppercase tracking-wider hover:bg-[#922b39]"><MessageCircle className="h-4 w-4" /> WhatsApp</a><a href={instagramUrl} target="_blank" rel="noreferrer" className="flex h-11 items-center gap-2 border border-white/25 px-5 text-xs font-bold uppercase tracking-wider hover:bg-white/10"><Instagram className="h-4 w-4" /> {instagramHandle}</a></div>
        </div>
        <div className="mx-auto mt-10 flex max-w-7xl items-center justify-between border-t border-white/10 px-4 pt-5 text-[10px] text-white/35 md:px-8"><span>© {new Date().getFullYear()} {brandName}. All rights reserved.</span><button onClick={openAdmin} aria-label="Admin login" title="Admin login" className="rounded p-1 hover:text-white"><Lock className="h-3.5 w-3.5" /></button></div>
      </footer>
      {toast && <div role="status" className="fixed bottom-5 right-5 z-50 bg-[#111] px-4 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </div>
  );
}
