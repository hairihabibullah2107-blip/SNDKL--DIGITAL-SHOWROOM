import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'motion/react';
import { ArrowDown, ArrowUpRight, Instagram, Lock, MessageCircle, RefreshCw, Ruler, Shirt, Sparkles, WandSparkles } from 'lucide-react';
import { AdminDashboardSupabase } from './components/AdminDashboardSupabase';
import { loadShowroomBootstrap } from './lib/showroom-bootstrap';
import type { Category, Product } from './types';
import heroImage from './assets/images/hero_sandikale_streetwear_1795511846725.jpg';
import acidWashImage from './assets/images/prod_acid_wash_tee_1795511848578.jpg';
import boxyImage from './assets/images/prod_boxy_heavy_tee_1795511847020.jpg';
import creamImage from './assets/images/prod_cream_graphic_tee_1795511847871.jpg';
import hoodieImage from './assets/images/prod_oversized_hoodie_1795511847099.jpg';

const WA_NUMBER = '6282266412844';
const money = (value: number) => new Intl.NumberFormat('id-ID').format(value);
const waLink = (message: string) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`;

const portfolioProjects = [
  { title: 'Community Identity Tee', category: 'CUSTOM COMMUNITY', detail: 'Kaos identitas komunitas · Front & back artwork' },
  { title: 'Cerek Streetwear', category: 'CUSTOM APPAREL', detail: 'Graphic tee dengan karakter streetwear' },
  { title: 'Two Stroke Club', category: 'COMMUNITY MERCH', detail: 'Merchandise komunitas otomotif' },
  { title: 'SANDIKALE Signature', category: 'BRAND MERCH', detail: 'Custom apparel dengan identitas brand' },
  { title: 'Event & Team Apparel', category: 'CUSTOM ORDER', detail: 'Kaos custom untuk kebutuhan tim dan acara' },
  { title: 'Graphic Statement Tee', category: 'GRAPHIC TEE', detail: 'Artwork grafis pada kaos warna gelap' },
  { title: 'Eco Tourism Apparel', category: 'ORGANIZATION', detail: 'Kaos identitas kegiatan dan organisasi' },
  { title: 'Papa Arum Edition', category: 'PERSONALIZED TEE', detail: 'Kaos custom dengan ilustrasi personal' },
];

const garments = [
  { material: 'Combed 30s', short: 50000, long: 60000, description: 'Ringan, adem, nyaman untuk pemakaian harian.', image: acidWashImage, tag: 'EVERYDAY COMFORT', number: '01' },
  { material: 'Combed 24s', short: 55000, long: 65000, description: 'Lebih tebal dengan karakter kain yang mantap.', image: boxyImage, tag: 'HEAVIER FEEL', number: '02' },
];
const addOns = [
  { title: 'Up Size XXL–XXXL', price: 10000, note: 'Tambahan untuk ukuran XXL sampai XXXL', icon: Ruler, image: boxyImage, code: 'SIZE / 01' },
  { title: 'Karet Lengan', price: 10000, note: 'Detail finishing bagian lengan', icon: Shirt, image: acidWashImage, code: 'FINISH / 02' },
];
const dtfOptions = [
  { title: 'DTF Logo', size: 'CUSTOM LOGO', price: 5000, image: creamImage, code: 'PRINT / 01', note: 'Untuk identitas brand dan detail kecil.' },
  { title: 'DTF A4', size: '21 × 29,7 CM', price: 25000, image: acidWashImage, code: 'PRINT / 02', note: 'Area cetak ideal untuk grafis ukuran sedang.' },
  { title: 'DTF A3', size: '29,7 × 42 CM', price: 40000, image: boxyImage, code: 'PRINT / 03', note: 'Area cetak lebih luas untuk artwork utama.' },
];

function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduceMotion = useReducedMotion();
  return <motion.div className={className} initial={reduceMotion ? false : { opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.14 }} transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}

function ScrollProgress() { const { scrollYProgress } = useScroll(); const scaleX = useSpring(scrollYProgress, { stiffness: 110, damping: 28, restDelta: 0.001 }); return <motion.div aria-hidden='true' className='fixed left-0 right-0 top-0 z-[70] h-[3px] origin-left bg-[#a53a49]' style={{ scaleX }} />; }

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(() => typeof window !== 'undefined' && (window.location.pathname.endsWith('/admin') || new URLSearchParams(window.location.search).get('view') === 'admin'));
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [brandName, setBrandName] = useState('SANDIKALE');
  const [brandTagline, setBrandTagline] = useState('DESIGN & PRODUCTION');
  const [instagramUrl, setInstagramUrl] = useState('https://instagram.com/_sandikale');
  const [instagramHandle, setInstagramHandle] = useState('@_sandikale');
  const [storeAddress, setStoreAddress] = useState('Dusun Penangke, Desa Sesaot, Narmada, Lombok Barat, NTB');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activePortfolioIndex, setActivePortfolioIndex] = useState(0);
  const [portfolioZoom, setPortfolioZoom] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [estimateFabric, setEstimateFabric] = useState('30s');
  const [estimateSleeve, setEstimateSleeve] = useState('short');
  const [estimateSize, setEstimateSize] = useState('M');
  const [estimatePrint, setEstimatePrint] = useState('a4');
  const [estimateRib, setEstimateRib] = useState(false);
  const [estimateQuantity, setEstimateQuantity] = useState(12);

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

  useEffect(() => {
    if (portfolioZoom) return;
    const timer = window.setInterval(() => setActivePortfolioIndex((current) => (current + 1) % portfolioProjects.length), 3400);
    return () => window.clearInterval(timer);
  }, [portfolioZoom]);

  useEffect(() => { void load(); }, []);
  useEffect(() => {
    const onPopState = () => setIsAdminRoute(window.location.pathname.endsWith('/admin') || new URLSearchParams(window.location.search).get('view') === 'admin');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const categoryMatch = activeCategory === 'all' || product.categorySlug === activeCategory;
      const searchMatch = !query || [product.name, product.categoryName, product.description, product.fabricWeight].some((value) => String(value || '').toLowerCase().includes(query));
      return categoryMatch && searchMatch;
    });
  }, [products, activeCategory, search]);

  const estimateBase = estimateFabric === '30s' ? (estimateSleeve === 'short' ? 50000 : 60000) : (estimateSleeve === 'short' ? 55000 : 65000);
  const estimatePrintPrice = estimatePrint === 'logo' ? 5000 : estimatePrint === 'a3' ? 40000 : 25000;
  const estimateSizePrice = ['XXL','XXXL'].includes(estimateSize) ? 10000 : 0;
  const estimateRibPrice = estimateRib ? 10000 : 0;
  const estimateUnit = estimateBase + estimatePrintPrice + estimateSizePrice + estimateRibPrice;
  const estimateTotal = estimateUnit * Math.max(1, estimateQuantity || 1);
  const estimateMessage = `Halo SANDIKALE, saya ingin estimasi custom apparel dengan detail berikut:
Bahan: Combed ${estimateFabric}
Lengan: ${estimateSleeve === 'short' ? 'Pendek' : 'Panjang'}
Ukuran: ${estimateSize}
DTF: ${estimatePrint.toUpperCase()}
Karet lengan: ${estimateRib ? 'Ya' : 'Tidak'}
Jumlah: ${estimateQuantity} pcs
Estimasi per pcs: Rp ${money(estimateUnit)}
Estimasi total: Rp ${money(estimateTotal)}
Mohon konfirmasi harga dan ketersediaan.`;
  const openAdmin = () => { window.history.pushState({}, '', '?view=admin'); setIsAdminRoute(true); };
  const exitAdmin = () => { window.history.pushState({}, '', window.location.pathname); setIsAdminRoute(false); void load(); };
  if (isAdminRoute) return <AdminDashboardSupabase onExitAdmin={exitAdmin} onToast={notify} />;

  return (
    <div className="min-h-screen overflow-hidden bg-[#f0efec] text-[#171717]">
      <ScrollProgress />
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#101010]/95 text-white backdrop-blur-xl">
        <div className="mx-auto flex h-[70px] max-w-[1440px] items-center justify-between px-5 md:px-10">
          <a href="#top" aria-label="SANDIKALE — kembali ke beranda" className="font-display text-[20px] font-extrabold tracking-[.015em] sm:text-[24px]">{brandName}</a>
          <nav className="hidden items-center gap-9 text-[10px] font-bold uppercase tracking-[.2em] md:flex">
            <a className="transition-colors hover:text-[#d58a93]" href="#pricelist">Pricelist</a><a className="transition-colors hover:text-[#d58a93]" href="#estimator">Price Simulator</a><a className="transition-colors hover:text-[#d58a93]" href="#dtf">DTF Printing</a><a className="transition-colors hover:text-[#d58a93]" href="#catalog">Catalog</a><a className="transition-colors hover:text-[#d58a93]" href="#contact">Contact</a>
          </nav>
          <a href={waLink('Halo SANDIKALE, saya ingin bertanya tentang produk dan pricelist.')} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 bg-[#8d303d] px-4 py-3 text-[9px] font-extrabold uppercase tracking-[.16em] transition hover:bg-[#aa4351] sm:px-5"><MessageCircle size={13}/> <span className="hidden sm:inline">Let’s talk</span><span className="sm:hidden">Chat</span></a>
        </div>
      </header>

      <main id="top">
        <section className="relative min-h-[680px] overflow-hidden bg-[#0b0b0b] text-white md:min-h-[760px]">
          <img src={heroImage} alt="Editorial streetwear SANDIKALE" className="absolute inset-0 h-full w-full object-cover object-center opacity-65"/>
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/10"/>
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/15"/>
          <div className="hero-fanout" aria-label="SANDIKALE custom apparel collection">
            {[{src:creamImage,label:'GRAPHIC TEE'},{src:acidWashImage,label:'CUSTOM PRINT'},{src:boxyImage,label:'HEAVY TEE'},{src:hoodieImage,label:'STREETWEAR'},{src:heroImage,label:'SANDIKALE'}].map((card,i)=><div className="hero-fanout-card" key={card.label} style={{'--fan-index':i} as React.CSSProperties}><img src={card.src} alt={card.label}/><span>{card.label}</span></div>)}
          </div>
          <div className="relative z-10 mx-auto flex min-h-[680px] max-w-[1440px] flex-col justify-between px-5 pb-12 pt-16 md:min-h-[760px] md:px-10 md:pb-16 md:pt-24">
            <div className="flex items-center gap-3 text-[9px] font-bold uppercase tracking-[.32em] text-white/65"><span className="h-px w-9 bg-[#b14a59]"/>{brandTagline} <span className="text-[#b14a59]">/</span> LOMBOK, INDONESIA</div>
            <div className="max-w-[850px] md:max-w-[58%]">
              <motion.p initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7 }} className="mb-5 text-[10px] font-bold uppercase tracking-[.32em] text-[#e19aa3]">CUSTOM APPAREL — MADE TO REPRESENT YOU</motion.p>
              <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .8, delay: .1 }} className="font-display text-[clamp(3.25rem,7.8vw,7.25rem)] font-black uppercase leading-[.78] tracking-[-.055em]">Wear your<br/><span className="text-[#a53a49]">identity.</span></motion.h1>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .8, delay: .35 }} className="mt-8 flex max-w-xl flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <p className="max-w-[330px] text-sm leading-7 text-white/65">Bukan cuma bikin kaos. Kami bantu ubah ide, komunitas, dan karakter brand kamu jadi apparel yang punya identitas.</p>
                <a href="#pricelist" className="group inline-flex w-fit items-center gap-4 border-b border-white/40 pb-3 text-[10px] font-extrabold uppercase tracking-[.2em] transition hover:border-[#c45b69]">Explore collection <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-black transition group-hover:bg-[#a53a49] group-hover:text-white"><ArrowUpRight size={15}/></span></a>
              </motion.div>
            </div>
            <div className="flex items-end justify-between border-t border-white/20 pt-5 text-[9px] font-bold uppercase tracking-[.22em] text-white/50"><span>01 — Custom apparel studio</span><a href="#pricelist" className="flex items-center gap-2">Scroll to discover <ArrowDown size={13}/></a><span className="hidden sm:block">Quality / Detail / Identity</span></div>
          </div>
        </section>

        <section className="bg-[#111] py-4 text-white">
          <div className="marquee-track gap-12 whitespace-nowrap py-1 text-[10px] font-bold uppercase tracking-[.28em] text-white/65">{Array.from({length:4}).map((_,i)=><div key={i} className="flex items-center gap-12"><span>Custom apparel</span><span className="text-[#a53a49]">✳</span><span>DTF printing</span><span className="text-[#a53a49]">✳</span><span>Made with purpose</span><span className="text-[#a53a49]">✳</span><span>SANDIKALE studio</span><span className="text-[#a53a49]">✳</span></div>)}</div>
        </section>

        <section id="pricelist" className="scroll-mt-20 py-16 md:py-24">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="mb-4 text-[10px] font-extrabold uppercase tracking-[.28em] text-[#8d303d]">01 / Choose your fabric</p><h2 className="font-display text-5xl font-black uppercase leading-[.92] tracking-[-.035em] md:text-7xl">The base<br/>material<span className="text-[#8d303d]">.</span></h2></div><p className="max-w-sm text-sm leading-7 text-neutral-500">Pilih karakter kain yang paling sesuai dengan kebutuhan produksi. Harga dasar untuk ukuran XS–XL.</p></Reveal>
            <div className="grid gap-5 md:grid-cols-2">
              {garments.map((item,i)=><Reveal key={item.material} delay={i*.12}><article className="group relative overflow-hidden bg-[#171717] text-white"><div className="relative h-[340px] overflow-hidden sm:h-[410px]"><img src={item.image} alt={`Contoh visual kaos ${item.material}`} className="h-full w-full object-cover transition duration-700 group-hover:scale-105"/><div className="absolute inset-0 bg-gradient-to-t from-black via-black/5 to-black/10"/><div className="absolute left-6 top-6 flex items-center gap-3 text-[9px] font-bold uppercase tracking-[.2em]"><span className="text-[#e19aa3]">{item.number}</span><span className="h-px w-7 bg-white/50"/>{item.tag}</div><div className="absolute bottom-6 left-6 right-6"><h3 className="font-display text-4xl font-black uppercase tracking-tight sm:text-5xl">{item.material}</h3><p className="mt-2 max-w-xs text-xs leading-5 text-white/65">{item.description}</p></div></div><div className="grid grid-cols-2 border-t border-white/15"><div className="p-5 sm:p-7"><p className="text-[9px] font-bold uppercase tracking-[.18em] text-white/45">Short sleeve</p><p className="mt-2 text-2xl font-black tabular-nums sm:text-3xl">Rp {money(item.short)}</p></div><div className="border-l border-white/15 p-5 sm:p-7"><p className="text-[9px] font-bold uppercase tracking-[.18em] text-white/45">Long sleeve</p><p className="mt-2 text-2xl font-black tabular-nums sm:text-3xl">Rp {money(item.long)}</p></div></div></article></Reveal>)}
            </div>
            <Reveal className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{addOns.map((item,i)=>{const Icon=item.icon;return <article key={item.title} className="group relative min-h-[210px] overflow-hidden bg-white p-5 transition hover:-translate-y-1 hover:shadow-xl"><img src={item.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-[.13] grayscale transition duration-500 group-hover:scale-110 group-hover:opacity-[.2]"/><div className="relative flex h-full flex-col justify-between"><div className="flex items-start justify-between"><span className="grid h-11 w-11 place-items-center rounded-full bg-[#171717] text-white"><Icon size={19}/></span><span className="text-[8px] font-bold tracking-[.18em] text-neutral-400">{item.code}</span></div><div><h3 className="font-display text-2xl font-black uppercase">{item.title}</h3><p className="mt-1 text-[11px] text-neutral-500">{item.note}</p><p className="mt-4 text-lg font-black">+ Rp {money(item.price)}</p></div></div></article>})}</Reveal>
            <p className="mt-4 text-[10px] text-neutral-500">*Harga tambahan dihitung di luar harga dasar kaos.</p>
          </div>
        </section>


        <section id="estimator" className="scroll-mt-20 bg-[#e6e3de] py-16 md:py-24">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="mb-4 text-[10px] font-extrabold uppercase tracking-[.28em] text-[#8d303d]">02 / Build your estimate</p><h2 className="font-display text-5xl font-black uppercase leading-[.92] tracking-[-.035em] md:text-7xl">Make it<br/>your own<span className="text-[#8d303d]">.</span></h2></div><p className="max-w-sm text-sm leading-7 text-neutral-600">Atur bahan, model lengan, ukuran, cetak DTF, dan jumlah pesanan. Estimasi harga dihitung otomatis.</p></Reveal>
            <div className="grid gap-8 lg:grid-cols-[1.15fr_.85fr]">
              <Reveal className="bg-white p-5 shadow-sm sm:p-8"><div className="grid gap-6 sm:grid-cols-2">
                <label className="block"><span className="mb-3 block text-[9px] font-extrabold uppercase tracking-[.18em] text-neutral-500">01 / Material</span><select value={estimateFabric} onChange={e=>setEstimateFabric(e.target.value)} className="h-12 w-full border border-black/15 bg-[#f7f6f3] px-3 text-sm font-semibold"><option value="30s">Combed 30s</option><option value="24s">Combed 24s</option></select></label>
                <label className="block"><span className="mb-3 block text-[9px] font-extrabold uppercase tracking-[.18em] text-neutral-500">02 / Sleeve</span><select value={estimateSleeve} onChange={e=>setEstimateSleeve(e.target.value)} className="h-12 w-full border border-black/15 bg-[#f7f6f3] px-3 text-sm font-semibold"><option value="short">Lengan pendek</option><option value="long">Lengan panjang</option></select></label>
                <label className="block"><span className="mb-3 block text-[9px] font-extrabold uppercase tracking-[.18em] text-neutral-500">03 / Size</span><select value={estimateSize} onChange={e=>setEstimateSize(e.target.value)} className="h-12 w-full border border-black/15 bg-[#f7f6f3] px-3 text-sm font-semibold">{['S','M','L','XL','XXL','XXXL'].map(size=><option key={size} value={size}>{size}{['XXL','XXXL'].includes(size)?' (+Rp10.000)':''}</option>)}</select></label>
                <label className="block"><span className="mb-3 block text-[9px] font-extrabold uppercase tracking-[.18em] text-neutral-500">04 / DTF print</span><select value={estimatePrint} onChange={e=>setEstimatePrint(e.target.value)} className="h-12 w-full border border-black/15 bg-[#f7f6f3] px-3 text-sm font-semibold"><option value="logo">DTF Logo — Rp5.000</option><option value="a4">DTF A4 — Rp25.000</option><option value="a3">DTF A3 — Rp40.000</option></select></label>
                <label className="block"><span className="mb-3 block text-[9px] font-extrabold uppercase tracking-[.18em] text-neutral-500">05 / Quantity (pcs)</span><input type="number" min="1" max="10000" value={estimateQuantity} onChange={e=>setEstimateQuantity(Math.max(1,Math.min(10000,Number(e.target.value)||1)))} className="h-12 w-full border border-black/15 bg-[#f7f6f3] px-3 text-sm font-semibold"/></label>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 border border-black/15 bg-[#f7f6f3] px-3"><input type="checkbox" checked={estimateRib} onChange={e=>setEstimateRib(e.target.checked)} className="h-4 w-4 accent-[#8d303d]"/><span className="text-xs font-semibold">Tambah karet lengan (+Rp10.000)</span></label>
              </div><p className="mt-6 border-t border-black/10 pt-5 text-[10px] leading-5 text-neutral-500">Simulasi menggunakan harga satuan yang tercantum. Biaya desain khusus, posisi cetak tambahan, ongkos kirim, dan diskon kuantitas tidak dihitung. Harga final dikonfirmasi admin.</p></Reveal>
              <Reveal delay={.12} className="relative flex flex-col justify-between overflow-hidden bg-[#111] p-6 text-white sm:p-8"><div className="absolute -right-14 -top-14 h-48 w-48 rounded-full border-[28px] border-[#8d303d]/20"/><div className="relative"><p className="text-[9px] font-extrabold uppercase tracking-[.24em] text-[#d0808b]">Your project estimate</p><h3 className="mt-4 font-display text-3xl font-black uppercase">Estimated<br/>investment.</h3><div className="mt-8 space-y-4 border-y border-white/15 py-6 text-xs"><div className="flex justify-between gap-4 text-white/60"><span>Harga dasar kaos</span><b className="text-white">Rp {money(estimateBase)}</b></div><div className="flex justify-between gap-4 text-white/60"><span>DTF {estimatePrint.toUpperCase()}</span><b className="text-white">Rp {money(estimatePrintPrice)}</b></div><div className="flex justify-between gap-4 text-white/60"><span>Tambahan ukuran</span><b className="text-white">Rp {money(estimateSizePrice)}</b></div><div className="flex justify-between gap-4 text-white/60"><span>Karet lengan</span><b className="text-white">Rp {money(estimateRibPrice)}</b></div><div className="flex justify-between gap-4 text-white/60"><span>Jumlah pesanan</span><b className="text-white">{estimateQuantity} pcs</b></div></div><p className="mt-6 text-[9px] font-bold uppercase tracking-[.18em] text-white/45">Estimated price / piece</p><p className="mt-1 font-display text-3xl font-black">Rp {money(estimateUnit)}</p><p className="mt-6 text-[9px] font-bold uppercase tracking-[.18em] text-[#d0808b]">Estimated total</p><p className="mt-1 font-display text-4xl font-black leading-none sm:text-5xl">Rp {money(estimateTotal)}</p></div><a href={waLink(estimateMessage)} target="_blank" rel="noreferrer" className="relative mt-9 flex items-center justify-between bg-[#8d303d] px-5 py-4 text-[9px] font-extrabold uppercase tracking-[.17em] transition hover:bg-[#aa4351]">Confirm via WhatsApp <ArrowUpRight size={17}/></a></Reveal>
            </div>
          </div>
        </section>
        <section id="dtf" className="scroll-mt-20 bg-[#111] py-20 text-white md:py-28">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="mb-4 text-[10px] font-extrabold uppercase tracking-[.28em] text-[#d0808b]">02 / Print with precision</p><h2 className="font-display text-5xl font-black uppercase leading-[.92] tracking-[-.035em] md:text-7xl">DTF<br/>printing<span className="text-[#a53a49]">.</span></h2></div><p className="max-w-sm text-sm leading-7 text-white/55">Pilih ukuran cetak sesuai kebutuhan artwork. Setiap pilihan ditampilkan dengan contoh visual dan harga yang jelas.</p></Reveal>
            <div className="grid gap-4 md:grid-cols-3">
              {dtfOptions.map((item,i)=><Reveal key={item.title} delay={i*.1}><article className="group relative overflow-hidden border border-white/10 bg-[#1a1a1a]"><div className="relative h-[300px] overflow-hidden bg-[#242424]"><img src={item.image} alt={`Contoh visual ${item.title} SANDIKALE`} className="h-full w-full object-cover opacity-85 transition duration-700 group-hover:scale-105"/><div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/10"/><span className="absolute left-5 top-5 border border-white/30 bg-black/30 px-3 py-2 text-[8px] font-bold uppercase tracking-[.2em]">{item.code}</span><span className="absolute bottom-5 left-5 font-display text-4xl font-black uppercase">{item.size}</span></div><div className="p-6"><div className="flex items-start justify-between gap-3"><div><h3 className="font-display text-2xl font-black uppercase">{item.title}</h3><p className="mt-2 text-xs text-white/50">{item.note}</p></div><p className="whitespace-nowrap text-xl font-black tabular-nums">Rp {money(item.price)}</p></div><a href={waLink(`Halo SANDIKALE, saya ingin konsultasi DTF ${item.title} seharga Rp ${money(item.price)}.`)} target="_blank" rel="noreferrer" className="mt-6 flex items-center justify-between border-t border-white/10 pt-5 text-[9px] font-extrabold uppercase tracking-[.2em] text-white/70 transition hover:text-[#e19aa3]">Discuss this print <ArrowUpRight size={16}/></a></div></article></Reveal>)}
            </div>
            <Reveal className="mt-5 grid gap-3 sm:grid-cols-2"><article className="flex items-center justify-between gap-4 border border-white/10 bg-[#1a1a1a] p-5"><div><p className="text-[9px] font-bold uppercase tracking-[.18em] text-white/45">Additional option</p><h3 className="mt-1 font-display text-xl font-black uppercase">XXL–XXXL</h3></div><p className="text-lg font-black">+ Rp 10.000</p></article><article className="flex items-center justify-between gap-4 border border-white/10 bg-[#1a1a1a] p-5"><div><p className="text-[9px] font-bold uppercase tracking-[.18em] text-white/45">Sleeve finishing</p><h3 className="mt-1 font-display text-xl font-black uppercase">Karet Lengan</h3></div><p className="text-lg font-black">+ Rp 10.000</p></article></Reveal>
          </div>
        </section>

        <section className="bg-[#e6e3de] py-16 md:py-24">
          <div className="mx-auto grid max-w-[1440px] gap-10 px-5 md:grid-cols-[.8fr_1.2fr] md:items-center md:px-10">
            <Reveal><p className="mb-4 text-[10px] font-extrabold uppercase tracking-[.28em] text-[#8d303d]">03 / Print with precision</p><h2 className="font-display text-5xl font-black uppercase leading-[.92] tracking-[-.035em] md:text-7xl">Details<br/>make the<br/><span className="text-[#8d303d]">difference.</span></h2><p className="mt-7 max-w-sm text-sm leading-7 text-neutral-600">Dari penempatan logo sampai ukuran artwork, setiap detail menentukan karakter akhir apparel kamu.</p><a href={waLink('Halo SANDIKALE, saya ingin konsultasi ukuran dan penempatan sablon DTF.')} target="_blank" rel="noreferrer" className="mt-8 inline-flex items-center gap-3 bg-[#171717] px-5 py-4 text-[9px] font-extrabold uppercase tracking-[.18em] text-white transition hover:bg-[#8d303d]">Discuss your design <ArrowUpRight size={15}/></a></Reveal>
            <Reveal delay={.15} className="grid grid-cols-2 gap-3"><div className="relative overflow-hidden bg-white p-3"><img src={creamImage} alt="Contoh kaos dengan sablon grafis" className="aspect-[4/5] w-full object-cover"/><div className="absolute bottom-6 left-6 bg-white/90 px-3 py-2 text-[9px] font-black uppercase tracking-wider">DTF / FRONT PRINT</div></div><div className="relative mt-10 overflow-hidden bg-white p-3"><img src={boxyImage} alt="Contoh detail kaos custom" className="aspect-[4/5] w-full object-cover"/><div className="absolute bottom-6 left-6 bg-white/90 px-3 py-2 text-[9px] font-black uppercase tracking-wider">APPAREL / DETAIL</div></div></Reveal>
          </div>
        </section>

        <section id="portfolio" className="scroll-mt-20 overflow-hidden bg-[#e6e3de] py-16 md:py-24">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div><p className="mb-4 text-[10px] font-extrabold uppercase tracking-[.28em] text-[#8d303d]">04 / Selected projects</p><h2 className="font-display text-5xl font-black uppercase leading-[.92] tracking-[-.035em] md:text-7xl">Made by<br/>SANDIKALE<span className="text-[#8d303d]">.</span></h2></div>
              <p className="max-w-sm text-sm leading-7 text-neutral-600">Beberapa project custom apparel yang pernah kami kerjakan. Pilih salah satu desain pada rak untuk melihat detailnya.</p>
            </Reveal>
            <div className="relative">
              <div className="absolute left-0 right-0 top-5 h-px bg-neutral-400/70" />
              <div className="relative grid grid-cols-2 gap-3 pt-10 sm:grid-cols-4 lg:gap-5">
                {portfolioProjects.map((item, index) => {
                  const x = (index % 4) * (100 / 3);
                  const y = Math.floor(index / 4) * 100;
                  const active = index === activePortfolioIndex;
                  return <button key={item.title} type="button" onClick={() => setActivePortfolioIndex(index)} aria-pressed={active} className={`group relative text-left transition duration-500 ${active ? '-translate-y-2' : 'opacity-70 hover:-translate-y-1 hover:opacity-100'}`}>
                    <span className={`absolute -top-[29px] left-1/2 z-10 h-3 w-3 -translate-x-1/2 rounded-full border-2 ${active ? 'border-[#8d303d] bg-[#8d303d]' : 'border-neutral-500 bg-[#e6e3de]'}`} />
                    <span className={`relative block aspect-[4/4.3] overflow-hidden bg-white p-2 shadow-lg transition ${active ? 'outline outline-2 outline-[#8d303d] shadow-xl' : ''}`}>
                      <span className="block h-full w-full bg-no-repeat" style={{backgroundImage:`url('${import.meta.env.BASE_URL}images/sandikale-portfolio-rack.jpg')`,backgroundSize:'400% 200%',backgroundPosition:`${x}% ${y}%`}} />
                      {active && <span className="absolute left-3 top-3 bg-[#8d303d] px-2 py-1 text-[8px] font-bold uppercase tracking-wider text-white">Selected</span>}
                    </span>
                    <span className="mt-3 block text-[8px] font-extrabold uppercase tracking-[.16em] text-[#8d303d]">{item.category}</span>
                    <span className="mt-1 block font-display text-[11px] font-black uppercase leading-snug sm:text-xs">{item.title}</span>
                  </button>;
                })}
              </div>
            </div>
            <div className="mt-8 flex flex-col justify-between gap-5 border-t border-black/15 pt-6 sm:flex-row sm:items-center">
              <div><p className="text-[9px] font-extrabold uppercase tracking-[.2em] text-[#8d303d]">Project {String(activePortfolioIndex+1).padStart(2,'0')} / 08</p><h3 className="mt-2 font-display text-xl font-black uppercase">{portfolioProjects[activePortfolioIndex].title}</h3><p className="mt-1 text-xs text-neutral-600">{portfolioProjects[activePortfolioIndex].detail}</p></div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setActivePortfolioIndex((i) => (i + portfolioProjects.length - 1) % portfolioProjects.length)} className="border border-black/20 px-4 py-3 text-[9px] font-extrabold uppercase tracking-wider transition hover:bg-black hover:text-white">← Prev</button>
                <button type="button" onClick={() => setActivePortfolioIndex((i) => (i + 1) % portfolioProjects.length)} className="border border-black/20 px-4 py-3 text-[9px] font-extrabold uppercase tracking-wider transition hover:bg-black hover:text-white">Next →</button>
                <button type="button" onClick={() => setPortfolioZoom(true)} className="bg-[#171717] px-5 py-3 text-[9px] font-extrabold uppercase tracking-wider text-white transition hover:bg-[#8d303d]">View detail ↗</button>
              </div>
            </div>
          </div>
          {portfolioZoom && <div role="dialog" aria-modal="true" aria-label={`Detail ${portfolioProjects[activePortfolioIndex].title}`} className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#f0efec]/[.98] p-5" onClick={() => setPortfolioZoom(false)}>
            <button type="button" onClick={() => setPortfolioZoom(false)} className="absolute right-5 top-5 bg-[#171717] px-4 py-3 text-[9px] font-extrabold uppercase tracking-wider text-white">Close ×</button>
            <div className="mb-4 text-center"><p className="text-[9px] font-extrabold uppercase tracking-[.2em] text-[#8d303d]">{portfolioProjects[activePortfolioIndex].category}</p><h3 className="mt-2 font-display text-xl font-black uppercase">{portfolioProjects[activePortfolioIndex].title}</h3></div>
            <div className="h-[min(65vh,620px)] w-full max-w-4xl bg-no-repeat" style={{backgroundImage:`url('${import.meta.env.BASE_URL}images/sandikale-portfolio-rack.jpg')`,backgroundSize:'400% 200%',backgroundPosition:`${(activePortfolioIndex%4)*(100/3)}% ${Math.floor(activePortfolioIndex/4)*100}%`}} />
            <p className="mt-4 text-[9px] uppercase tracking-[.16em] text-neutral-500">Klik area luar untuk kembali</p>
          </div>}
        </section>

        <section id="catalog" className="scroll-mt-20 bg-[#f0efec] py-16 md:py-24">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="mb-4 text-[10px] font-extrabold uppercase tracking-[.28em] text-[#8d303d]">05 / Catalog</p><h2 className="font-display text-5xl font-black uppercase leading-[.92] tracking-[-.035em] md:text-7xl">The<br/>catalog<span className="text-[#8d303d]">.</span></h2></div><div className="flex flex-col gap-3 sm:flex-row sm:items-center"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari produk..." aria-label="Cari produk katalog" className="h-11 min-w-0 border border-black/15 bg-white px-4 text-xs outline-none focus:border-[#8d303d] sm:w-56"/><button onClick={()=>{void load();}} disabled={refreshing} className="flex h-11 items-center justify-center gap-2 border border-black/20 px-4 text-[9px] font-extrabold uppercase tracking-wider hover:bg-black hover:text-white disabled:opacity-50"><RefreshCw size={13} className={refreshing?'animate-spin':''}/> Refresh</button></div></Reveal>
            <div className="mt-8 flex gap-2 overflow-x-auto pb-2">{[{id:'all',name:'All pieces'},...categories.map(c=>({id:c.slug,name:c.name}))].map(c=><button key={c.id} onClick={()=>setActiveCategory(c.id)} className={`whitespace-nowrap border px-4 py-3 text-[9px] font-extrabold uppercase tracking-[.16em] transition ${activeCategory===c.id?'border-[#171717] bg-[#171717] text-white':'border-black/15 bg-white hover:border-[#8d303d]'}`}>{c.name}</button>)}</div>
            {loading?<div className="py-20 text-center text-xs text-neutral-500">Loading selected works...</div>:visibleProducts.length?<div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visibleProducts.map((product,i)=><Reveal key={product.id} delay={(i%3)*.08}><article className="group overflow-hidden bg-white"><div className="relative aspect-[4/4.7] overflow-hidden bg-[#dedbd6]">{product.images[0]?<img src={product.images[0]} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105"/>:<div className="grid h-full place-items-center"><img src={[acidWashImage,boxyImage,creamImage,hoodieImage][i%4]} alt="SANDIKALE apparel sample" className="h-full w-full object-cover"/></div>}<span className="absolute left-4 top-4 bg-[#f0efec] px-3 py-2 text-[8px] font-extrabold uppercase tracking-[.18em]">{product.categoryName}</span><a href={waLink(`Halo SANDIKALE, saya tertarik dengan produk ${product.name}.`)} target="_blank" rel="noreferrer" aria-label={`Tanya produk ${product.name}`} className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-white text-black transition hover:bg-[#8d303d] hover:text-white"><ArrowUpRight size={18}/></a></div><div className="p-5"><div className="flex items-start justify-between gap-3"><h3 className="font-display text-xl font-black uppercase">{product.name}</h3><p className="whitespace-nowrap text-sm font-black">Rp {money(product.price)}</p></div><p className="mt-2 line-clamp-2 text-[11px] leading-5 text-neutral-500">{product.description||product.fabricWeight||'Custom apparel by SANDIKALE.'}</p><p className="mt-4 text-[8px] font-bold uppercase tracking-[.17em] text-[#8d303d]">{product.madeToOrder?'Made to order':'Catalog piece'} · {product.fit}</p></div></article></Reveal>)}</div>:<div className="mt-8 border border-dashed border-black/20 py-16 text-center"><p className="font-display text-xl font-black uppercase">New pieces coming soon</p><p className="mt-2 text-xs text-neutral-500">Produk yang dipublikasikan admin akan tampil di sini.</p></div>}
          </div>
        </section>
      </main>

      <footer id="contact" className="scroll-mt-20 bg-[#0b0b0b] text-white">
        <div className="mx-auto max-w-[1440px] px-5 pb-10 pt-20 md:px-10 md:pt-28"><Reveal className="flex flex-col justify-between gap-10 border-b border-white/15 pb-12 md:flex-row md:items-end"><div><p className="text-[10px] font-bold uppercase tracking-[.28em] text-[#d0808b]">Have an idea? Let’s make it real.</p><h2 className="mt-5 font-display text-6xl font-black uppercase leading-[.9] tracking-[-.04em] md:text-[7rem]">Make it<br/><span className="text-[#a53a49]">yours.</span></h2></div><a href={waLink('Halo SANDIKALE, saya ingin konsultasi custom apparel.')} target="_blank" rel="noreferrer" className="flex h-16 w-fit items-center gap-5 bg-white px-7 text-[10px] font-extrabold uppercase tracking-[.2em] text-black transition hover:bg-[#a53a49] hover:text-white">Start a project <ArrowUpRight size={18}/></a></Reveal>
          <div className="grid gap-8 py-10 text-xs sm:grid-cols-2 lg:grid-cols-4"><div><p className="font-display text-3xl font-extrabold tracking-[.015em]">{brandName}</p><p className="mt-2 text-[9px] uppercase tracking-[.2em] text-white/40">{brandTagline}</p></div><div><p className="mb-3 text-[9px] font-bold uppercase tracking-[.2em] text-white/40">Visit us</p><p className="max-w-[230px] leading-6 text-white/70">{storeAddress}</p></div><div><p className="mb-3 text-[9px] font-bold uppercase tracking-[.2em] text-white/40">Contact</p><p className="text-white/70">+62 822-6641-2844</p><p className="mt-2 text-white/70">{instagramHandle}</p></div><div><p className="mb-3 text-[9px] font-bold uppercase tracking-[.2em] text-white/40">Follow the work</p><a href={instagramUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-white/70 hover:text-white"><Instagram size={15}/> Instagram <ArrowUpRight size={13}/></a></div></div>
          <div className="flex items-center justify-between border-t border-white/10 pt-5 text-[8px] uppercase tracking-[.16em] text-white/30"><span>© {new Date().getFullYear()} {brandName}. All rights reserved.</span><button onClick={openAdmin} aria-label="Admin login" title="Admin login" className="rounded p-1 hover:text-white"><Lock size={13}/></button></div>
        </div>
      </footer>
      {toast&&<div role="status" className="fixed bottom-5 right-5 z-[60] bg-[#171717] px-4 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </div>
  );
}
