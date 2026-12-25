import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from './lib/supabase';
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

function ScrollProgress() { const { scrollYProgress } = useScroll(); const scaleX = useSpring(scrollYProgress, { stiffness: 110, damping: 28, restDelta: 0.001 }); return <motion.div aria-hidden='true' className='fixed left-0 right-0 top-0 z-[70] h-[3px] origin-left bg-[#E11D2E]' style={{ scaleX }} />; }

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState(() => typeof window !== 'undefined' && (window.location.pathname.endsWith('/admin') || new URLSearchParams(window.location.search).get('view') === 'admin'));
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [brandName, setBrandName] = useState('SANDIKALE');
  const [heroImageUrl, setHeroImageUrl] = useState('');
  const [brandDetailImageUrl, setBrandDetailImageUrl] = useState('');
  const [siteMedia, setSiteMedia] = useState<Record<string,string>>({});
  const [dtfPackages, setDtfPackages] = useState<Array<{ title:string; size:string; price:number; image?:string; code?:string; note?:string; cta?:string }>>(dtfOptions);
  const [garmentPricing, setGarmentPricing] = useState([{"material":"Combed 30s","short":50000,"long":60000,"description":"Ringan, adem, nyaman untuk pemakaian harian.","tag":"EVERYDAY COMFORT","number":"01"},{"material":"Combed 24s","short":55000,"long":65000,"description":"Lebih tebal dengan karakter kain yang mantap.","tag":"HEAVIER FEEL","number":"02"}]);
  const [heroEyebrow, setHeroEyebrow] = useState('CUSTOM APPAREL — MADE TO REPRESENT YOU');
  const [heroTitle, setHeroTitle] = useState('Wear your|identity.');
  const [heroSubtitle, setHeroSubtitle] = useState('Bukan cuma bikin kaos. Kami bantu ubah ide, komunitas, dan karakter brand kamu jadi apparel yang punya identitas.');
  const [heroPrimaryCta, setHeroPrimaryCta] = useState('Explore collection');
  const [heroSecondaryCta, setHeroSecondaryCta] = useState('Scroll to discover');
  const [siteCopy, setSiteCopy] = useState<Record<string,string>>({});
  const copy = (key:string, fallback:string) => siteCopy[key] || fallback;
  const [brandTagline, setBrandTagline] = useState('DESIGN & PRODUCTION');
  const [instagramUrl, setInstagramUrl] = useState('https://instagram.com/_sandikale');
  const [instagramHandle, setInstagramHandle] = useState('@_sandikale');
  const [storeAddress, setStoreAddress] = useState('Dusun Penangke, Desa Sesaot, Narmada, Lombok Barat, NTB');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [estimateFabric, setEstimateFabric] = useState('');
  const [estimateSleeve, setEstimateSleeve] = useState('');
  const [estimateSize, setEstimateSize] = useState('');
  const [estimatePrint, setEstimatePrint] = useState('');
  const [estimateRib, setEstimateRib] = useState(false);
  const [estimateQuantity, setEstimateQuantity] = useState('');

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
      setHeroImageUrl(data.siteContent.heroImage || '');
      setBrandDetailImageUrl(data.siteContent.brandDetailImage || '');
      setSiteMedia((data.siteContent.mediaImages || {}) as Record<string,string>);
      setDtfPackages(Array.isArray(data.siteContent.dtfPackages) && data.siteContent.dtfPackages.length ? data.siteContent.dtfPackages as typeof dtfPackages : dtfOptions);
      setGarmentPricing(Array.isArray(data.siteContent.garmentPricelist) && data.siteContent.garmentPricelist.length ? data.siteContent.garmentPricelist as typeof garmentPricing : [{"material":"Combed 30s","short":50000,"long":60000,"description":"Ringan, adem, nyaman untuk pemakaian harian.","tag":"EVERYDAY COMFORT","number":"01"},{"material":"Combed 24s","short":55000,"long":65000,"description":"Lebih tebal dengan karakter kain yang mantap.","tag":"HEAVIER FEEL","number":"02"}]);
      setHeroEyebrow(data.siteContent.heroEyebrow || 'CUSTOM APPAREL — MADE TO REPRESENT YOU');
      setHeroTitle(data.siteContent.heroTitle || 'Wear your|identity.');
      setHeroSubtitle(data.siteContent.heroSubtitle || 'Bukan cuma bikin kaos. Kami bantu ubah ide, komunitas, dan karakter brand kamu jadi apparel yang punya identitas.');
      setHeroPrimaryCta(data.siteContent.primaryCta || 'Explore collection');
      setHeroSecondaryCta(data.siteContent.secondaryCta || 'Scroll to discover');
      setSiteCopy((data.siteContent.copy || {}) as Record<string,string>);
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

  const loadRef = useRef<() => Promise<void>>(async () => {});
  useEffect(() => { loadRef.current = load; });
  useEffect(() => { void loadRef.current(); }, []);
  useEffect(() => {
    let timer: number | undefined;
    const refresh = () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => { void loadRef.current(); }, 450);
    };
    const channel = supabase.channel('public-showroom-live-v1')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'showroom_settings' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'showroom_products' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'showroom_categories' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'showroom_product_images' }, refresh)
      .subscribe();
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      if (timer) window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      void supabase.removeChannel(channel);
    };
  }, []);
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

  const estimateQuantityNumber = Number(estimateQuantity);
  const estimateReady = Boolean(estimateFabric && estimateSleeve && estimateSize && estimatePrint && estimateQuantityNumber >= 1);
  const estimateBase = estimateFabric === '30s' ? (estimateSleeve === 'short' ? 50000 : 60000) : (estimateSleeve === 'short' ? 55000 : 65000);
  const estimatePrintPrice = estimatePrint === 'logo' ? 5000 : estimatePrint === 'a3' ? 40000 : 25000;
  const estimateSizePrice = ['XXL','XXXL'].includes(estimateSize) ? 10000 : 0;
  const estimateRibPrice = estimateRib ? 10000 : 0;
  const estimateUnit = estimateBase + estimatePrintPrice + estimateSizePrice + estimateRibPrice;
  const estimateTotal = estimateUnit * Math.max(1, estimateQuantityNumber || 1);
  const estimateMessage = `Halo SANDIKALE, saya ingin estimasi custom apparel dengan detail berikut:
Bahan: Combed ${estimateFabric}
Lengan: ${estimateSleeve === 'short' ? 'Pendek' : 'Panjang'}
Ukuran: ${estimateSize}
DTF: ${estimatePrint.toUpperCase()}
Karet lengan: ${estimateRib ? 'Ya' : 'Tidak'}
Jumlah: ${estimateQuantityNumber} pcs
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
        <nav aria-label="Navigasi cepat" className="showroom-mobile-nav md:hidden">
          <a href="#pricelist">Pricelist</a><a href="#estimator">Simulasi</a><a href="#dtf">DTF</a><a href="#catalog">Katalog</a>
        </nav>
      </header>

      <main id="top">
        <section className="relative min-h-[680px] overflow-hidden bg-[#0b0b0b] text-white md:min-h-[760px]">
          <img data-admin-edit-image="hero" src={heroImageUrl || heroImage} alt="Editorial streetwear SANDIKALE · klik untuk mengganti gambar dari admin" className="absolute inset-0 h-full w-full object-cover object-center opacity-65"/>
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/10"/>
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/15"/>
          <div className="hero-atmosphere" aria-hidden="true"><span className="hero-orbit hero-orbit-one"/><span className="hero-orbit hero-orbit-two"/><span className="hero-light-sweep"/></div>
          <div className="relative z-10 mx-auto flex min-h-[680px] max-w-[1440px] flex-col justify-between px-5 pb-12 pt-16 md:min-h-[760px] md:px-10 md:pb-16 md:pt-24">
            <div className="flex items-center gap-3 text-[9px] font-bold uppercase tracking-[.32em] text-white/65"><span className="h-px w-9 bg-[#F05260]"/>{brandTagline} <span className="text-[#F05260]">/</span> LOMBOK, INDONESIA</div>
            <div className="w-full max-w-[980px] md:max-w-[72%]">
              <motion.p data-admin-edit-key="hero_eyebrow" initial={{ opacity: 1, y: 0 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7 }} className="mb-5 text-[10px] font-bold uppercase tracking-[.32em] text-[#FF8A94]">{heroEyebrow}</motion.p>
              <motion.h1 data-admin-edit-key="hero_title" initial={{ opacity: 1, y: 0 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .8, delay: .1 }} className="w-fit max-w-full whitespace-pre-line font-display text-[clamp(2.7rem,7vw,6.5rem)] font-black uppercase leading-[.9] tracking-[-.055em]">{(heroTitle.includes("|")?heroTitle.split("|"):heroTitle.split("\n")).map((line,index)=><span key={index} className={index>0?"block text-[#E11D2E]":"block"}>{line}</span>)}</motion.h1>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .8, delay: .35 }} className="mt-8 flex max-w-xl flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                <p data-admin-edit-key="hero_subtitle" className="max-w-[330px] text-sm leading-7 text-white/65">{heroSubtitle}</p>
                <a data-admin-edit-key="primary_cta" href="#pricelist" className="group inline-flex w-[190px] shrink-0 items-center justify-between gap-3 whitespace-nowrap border-b border-white/40 pb-3 text-left text-[10px] font-extrabold uppercase leading-none tracking-[.12em] transition hover:border-[#F05260] sm:w-[220px]"><span className="min-w-0 whitespace-nowrap">{heroPrimaryCta}</span><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white text-black transition group-hover:bg-[#E11D2E] group-hover:text-white"><ArrowUpRight size={15}/></span></a>
              </motion.div>
            </div>
            <div className="flex items-end justify-between border-t border-white/20 pt-5 text-[9px] font-bold uppercase tracking-[.22em] text-white/50"><span>01 — Custom apparel studio</span><a data-admin-edit-key="secondary_cta" href="#pricelist" className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap">{heroSecondaryCta} <ArrowDown className="shrink-0" size={13}/></a><span className="hidden sm:block">Quality / Detail / Identity</span></div>
          </div>
        </section>

        <section className="bg-[#111] py-4 text-white">
          <div className="marquee-track gap-12 whitespace-nowrap py-1 text-[10px] font-bold uppercase tracking-[.28em] text-white/65">{Array.from({length:4}).map((_,i)=><div key={i} className="flex items-center gap-12"><span>Custom apparel</span><span className="text-[#E11D2E]">✳</span><span>DTF printing</span><span className="text-[#E11D2E]">✳</span><span>Made with purpose</span><span className="text-[#E11D2E]">✳</span><span>SANDIKALE studio</span><span className="text-[#E11D2E]">✳</span></div>)}</div>
        </section>

        <section id="pricelist" className="scroll-mt-20 py-16 md:py-24">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p data-admin-edit-key="fabric_eyebrow" className="mb-4 text-[10px] font-extrabold uppercase tracking-[.28em] text-[#8d303d]">{copy('fabric_eyebrow','01 / Pilih bahan')}</p><h2 data-admin-edit-key="fabric_title" className="font-display whitespace-pre-line text-5xl font-black uppercase leading-[.92] tracking-[-.035em] md:text-7xl">{copy('fabric_title','Pilihan bahan.')}</h2></div><p data-admin-edit-key="fabric_description" className="max-w-sm text-sm leading-7 text-neutral-500">{copy('fabric_description','Pilih karakter kain sesuai kebutuhan produksi. Harga dasar untuk ukuran XS–XL.')}</p></Reveal>
            <div className="grid gap-5 md:grid-cols-2">
              {garmentPricing.map((item,i)=><Reveal key={item.material} delay={i*.12}><article className="group relative overflow-hidden bg-[#171717] text-white"><div className="relative h-[340px] overflow-hidden sm:h-[410px]"><img data-admin-edit-image={i===0?"fabric_30s":"fabric_24s"} src={siteMedia['garment_'+i] || (i===0?acidWashImage:boxyImage)} alt={`Contoh visual kaos ${item.material}`} className="h-full w-full object-contain transition duration-700"/><div className="absolute inset-0 bg-gradient-to-t from-black via-black/5 to-black/10"/><div className="absolute left-6 top-6 flex items-center gap-3 text-[9px] font-bold uppercase tracking-[.2em]"><span className="text-[#FF8A94]">{item.number}</span><span className="h-px w-7 bg-white/50"/>{item.tag}</div><div className="absolute bottom-6 left-6 right-6"><h3 className="font-sans text-2xl font-semibold uppercase tracking-tight sm:text-3xl">{item.material}</h3><p className="mt-2 max-w-xs text-xs leading-5 text-white/65">{item.description}</p></div></div><div className="grid grid-cols-2 border-t border-white/15"><div className="p-5 sm:p-7"><p className="text-[9px] font-bold uppercase tracking-[.18em] text-white/45">Short sleeve</p><p className="mt-2 text-2xl font-black tabular-nums sm:text-3xl">Rp {money(item.short)}</p></div><div className="border-l border-white/15 p-5 sm:p-7"><p className="text-[9px] font-bold uppercase tracking-[.18em] text-white/45">Long sleeve</p><p className="mt-2 text-2xl font-black tabular-nums sm:text-3xl">Rp {money(item.long)}</p></div></div></article></Reveal>)}
            </div>
            <Reveal className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{addOns.map((item,i)=>{const Icon=item.icon;return <article key={item.title} className="group relative min-h-[210px] overflow-hidden bg-white p-5 transition hover:-translate-y-1 hover:shadow-xl"><img data-admin-edit-image={i===0?"addon_size":"addon_rib"} src={siteMedia[i===0?"addon_size":"addon_rib"] || item.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-[.13] grayscale transition duration-500 group-hover:scale-110 group-hover:opacity-[.2]"/><div className="relative flex h-full flex-col justify-between"><div className="flex items-start justify-between"><span className="grid h-11 w-11 place-items-center rounded-full bg-[#171717] text-white"><Icon size={19}/></span><span className="text-[8px] font-bold tracking-[.18em] text-neutral-400">{item.code}</span></div><div><h3 className="font-sans text-lg font-semibold uppercase tracking-tight">{item.title}</h3><p className="mt-1 text-[11px] text-neutral-500">{item.note}</p><p className="mt-4 text-lg font-black">+ Rp {money(item.price)}</p></div></div></article>})}</Reveal>
            <p className="mt-4 text-[10px] text-neutral-500">*Harga tambahan dihitung di luar harga dasar kaos.</p>
          </div>
        </section>


        <section id="estimator" className="scroll-mt-20 bg-[#e6e3de] py-16 md:py-24">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p data-admin-edit-key="estimate_eyebrow" className="mb-4 text-[10px] font-extrabold uppercase tracking-[.28em] text-[#8d303d]">{copy('estimate_eyebrow','02 / Simulasi pesanan')}</p><h2 data-admin-edit-key="estimate_title" className="font-display whitespace-pre-line text-5xl font-black uppercase leading-[.92] tracking-[-.035em] md:text-7xl">{copy('estimate_title','Hitung kebutuhanmu.')}</h2></div><p data-admin-edit-key="estimate_description" className="max-w-sm text-sm leading-7 text-neutral-600">{copy('estimate_description','Atur bahan, model lengan, ukuran, cetak DTF, dan jumlah pesanan. Estimasi harga dihitung otomatis.')}</p></Reveal>
            <div className="grid gap-8 lg:grid-cols-[1.15fr_.85fr]">
              <Reveal className="bg-white p-5 shadow-sm sm:p-8"><div className="grid gap-6 sm:grid-cols-2">
                <label className="block"><span className="mb-3 block text-[9px] font-extrabold uppercase tracking-[.18em] text-neutral-500">01 / Material</span><select value={estimateFabric} onChange={e=>setEstimateFabric(e.target.value)} className="h-12 w-full border border-black/15 bg-[#f7f6f3] px-3 text-sm font-semibold"><option value="">Pilih bahan</option><option value="30s">Combed 30s</option><option value="24s">Combed 24s</option></select></label>
                <label className="block"><span className="mb-3 block text-[9px] font-extrabold uppercase tracking-[.18em] text-neutral-500">02 / Sleeve</span><select value={estimateSleeve} onChange={e=>setEstimateSleeve(e.target.value)} className="h-12 w-full border border-black/15 bg-[#f7f6f3] px-3 text-sm font-semibold"><option value="">Pilih model lengan</option><option value="short">Lengan pendek</option><option value="long">Lengan panjang</option></select></label>
                <label className="block"><span className="mb-3 block text-[9px] font-extrabold uppercase tracking-[.18em] text-neutral-500">03 / Size</span><select value={estimateSize} onChange={e=>setEstimateSize(e.target.value)} className="h-12 w-full border border-black/15 bg-[#f7f6f3] px-3 text-sm font-semibold"><option value="">Pilih ukuran</option>{['S','M','L','XL','XXL','XXXL'].map(size=><option key={size} value={size}>{size}{['XXL','XXXL'].includes(size)?' (+Rp10.000)':''}</option>)}</select></label>
                <label className="block"><span className="mb-3 block text-[9px] font-extrabold uppercase tracking-[.18em] text-neutral-500">04 / DTF print</span><select value={estimatePrint} onChange={e=>setEstimatePrint(e.target.value)} className="h-12 w-full border border-black/15 bg-[#f7f6f3] px-3 text-sm font-semibold"><option value="">Pilih ukuran cetak</option><option value="logo">DTF Logo</option><option value="a4">DTF A4</option><option value="a3">DTF A3</option></select></label>
                <label className="block"><span className="mb-3 block text-[9px] font-extrabold uppercase tracking-[.18em] text-neutral-500">05 / Quantity (pcs)</span><input type="number" min="1" max="10000" value={estimateQuantity} onChange={e=>setEstimateQuantity(e.target.value.replace(/[^0-9]/g, '').slice(0,5))} className="h-12 w-full border border-black/15 bg-[#f7f6f3] px-3 text-sm font-semibold"/></label>
                <label className="flex min-h-12 cursor-pointer items-center gap-3 border border-black/15 bg-[#f7f6f3] px-3"><input type="checkbox" checked={estimateRib} onChange={e=>setEstimateRib(e.target.checked)} className="h-4 w-4 accent-[#8d303d]"/><span className="text-xs font-semibold">Tambah karet lengan (+Rp10.000)</span></label>
              </div><p className="mt-6 border-t border-black/10 pt-5 text-[10px] leading-5 text-neutral-500">Simulasi menggunakan harga satuan yang tercantum. Biaya desain khusus, posisi cetak tambahan, ongkos kirim, dan diskon kuantitas tidak dihitung. Harga final dikonfirmasi admin.</p></Reveal>
              <Reveal delay={.12} className="relative flex flex-col justify-between overflow-hidden bg-[#111] p-6 text-white sm:p-8"><div className="absolute -right-14 -top-14 h-48 w-48 rounded-full border-[28px] border-[#8d303d]/20"/>{estimateReady?<div className="relative"><p className="text-[9px] font-extrabold uppercase tracking-[.24em] text-[#FF8A94]">Your project estimate</p><h3 className="mt-4 font-sans text-xl font-semibold uppercase tracking-tight">Estimated<br/>investment.</h3><div className="mt-8 space-y-4 border-y border-white/15 py-6 text-xs"><div className="flex justify-between gap-4 text-white/60"><span>Harga dasar kaos</span><b className="text-white">Rp {money(estimateBase)}</b></div><div className="flex justify-between gap-4 text-white/60"><span>DTF {estimatePrint.toUpperCase()}</span><b className="text-white">Rp {money(estimatePrintPrice)}</b></div><div className="flex justify-between gap-4 text-white/60"><span>Tambahan ukuran</span><b className="text-white">Rp {money(estimateSizePrice)}</b></div><div className="flex justify-between gap-4 text-white/60"><span>Karet lengan</span><b className="text-white">Rp {money(estimateRibPrice)}</b></div><div className="flex justify-between gap-4 text-white/60"><span>Jumlah pesanan</span><b className="text-white">{estimateQuantityNumber} pcs</b></div></div><p className="mt-6 text-[9px] font-bold uppercase tracking-[.18em] text-white/45">Estimated price / piece</p><p className="mt-1 text-3xl font-bold">Rp {money(estimateUnit)}</p><p className="mt-6 text-[9px] font-bold uppercase tracking-[.18em] text-[#FF8A94]">Estimated total</p><p className="mt-1 text-4xl font-bold leading-none sm:text-5xl">Rp {money(estimateTotal)}</p></div>:<div className="relative flex min-h-[340px] flex-col justify-center"><p className="text-[9px] font-extrabold uppercase tracking-[.24em] text-[#FF8A94]">Your project estimate</p><h3 className="mt-5 font-sans text-2xl font-semibold uppercase leading-tight tracking-tight">Mulai dari detail pesanan.</h3><p className="mt-3 max-w-sm text-sm leading-7 text-white/60">Lengkapi pilihan bahan, model lengan, ukuran, cetak, dan jumlah pesanan. Estimasi harga akan muncul setelah semua data diisi.</p><div className="mt-8 h-px w-full bg-white/15"/><p className="mt-4 text-[9px] font-bold uppercase tracking-[.18em] text-white/40">Belum ada nominal ditampilkan</p></div>}{estimateReady&&<a href={waLink(estimateMessage)} target="_blank" rel="noreferrer" className="relative mt-9 flex items-center justify-between bg-[#8d303d] px-5 py-4 text-[9px] font-extrabold uppercase tracking-[.17em] transition hover:bg-[#aa4351]">Confirm via WhatsApp <ArrowUpRight size={17}/></a>}</Reveal>
            </div>
          </div>
        </section>
        <section id="dtf" className="scroll-mt-20 bg-[#111] py-20 text-white md:py-28">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p data-admin-edit-key="dtf_eyebrow" className="mb-4 text-[10px] font-extrabold uppercase tracking-[.28em] text-[#FF8A94]">{copy('dtf_eyebrow','03 / Cetak presisi')}</p><h2 data-admin-edit-key="dtf_title" className="font-display whitespace-pre-line text-5xl font-black uppercase leading-[.92] tracking-[-.035em] md:text-7xl">{copy('dtf_title','DTF printing.')}</h2></div><p data-admin-edit-key="dtf_description" className="max-w-sm text-sm leading-7 text-white/55">{copy('dtf_description','Pilih ukuran cetak sesuai kebutuhan artwork. Contoh visual dan harga ditampilkan dengan jelas.')}</p></Reveal>
            <div className="grid gap-4 md:grid-cols-3">
              {dtfPackages.map((item,i)=><Reveal key={`${item.title}-${i}`} delay={i*.1}><article className="group relative overflow-hidden border border-white/10 bg-[#1a1a1a]"><div className="relative h-[300px] overflow-hidden bg-[#242424]"><img data-admin-edit-image={`dtf_package_${i}`} src={siteMedia[`dtf_package_${i}`] || item.image || dtfOptions[i % dtfOptions.length].image} alt={`Contoh visual ${item.title} SANDIKALE`} className="h-full w-full object-contain opacity-85 transition duration-700"/><div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/10"/><span className="absolute left-5 top-5 border border-white/30 bg-black/30 px-3 py-2 text-[8px] font-bold uppercase tracking-[.2em]">{item.code || `PRINT / ${String(i+1).padStart(2,'0')}`}</span><span className="absolute bottom-5 left-5 font-sans text-3xl font-semibold uppercase tracking-tight">{item.size}</span></div><div className="p-6"><div className="flex items-start justify-between gap-3"><div><h3 className="font-sans text-lg font-semibold uppercase tracking-tight">{item.title}</h3><p className="mt-2 text-xs text-white/50">{item.note}</p></div><p className="whitespace-nowrap text-xl font-black tabular-nums">Rp {money(item.price)}</p></div><a href={waLink(`Halo SANDIKALE, saya ingin konsultasi DTF ${item.title} seharga Rp ${money(item.price)}.`)} target="_blank" rel="noreferrer" className="mt-6 flex items-center justify-between border-t border-white/10 pt-5 text-[9px] font-extrabold uppercase tracking-[.2em] text-white/70 transition hover:text-[#FF8A94]">{item.cta || 'Discuss this print'} <ArrowUpRight size={16}/></a></div></article></Reveal>)}
            </div>
          </div>
        </section>

        <section className="relative overflow-hidden bg-[#e6e3de] py-16 md:py-24">
          <div className="mx-auto grid max-w-[1440px] gap-10 px-5 md:grid-cols-[.78fr_1.22fr] md:items-center md:gap-14 md:px-10">
            <Reveal className="relative z-10">
              <p data-admin-edit-key="detail_eyebrow" className="mb-4 flex items-center gap-3 text-[10px] font-extrabold uppercase tracking-[.28em] text-[#8d303d]"><span className="h-px w-8 bg-[#8d303d]"/> {copy('detail_eyebrow','04 / Detail produksi')}</p>
              <h2 data-admin-edit-key="detail_title" className="font-display whitespace-pre-line text-5xl font-black uppercase leading-[.92] tracking-[-.045em] md:text-7xl">{copy('detail_title','Detail membuat perbedaan.')}</h2>
              <p data-admin-edit-key="detail_description" className="mt-7 max-w-sm text-sm leading-7 text-neutral-600">{copy('detail_description','Dari penempatan logo sampai ukuran artwork, setiap detail menentukan karakter apparel kamu.')}</p>
              <a href={waLink('Halo SANDIKALE, saya ingin konsultasi ukuran dan penempatan sablon DTF.')} target="_blank" rel="noreferrer" className="mt-8 inline-flex items-center gap-3 border-b border-[#171717]/40 pb-3 text-[9px] font-extrabold uppercase tracking-[.18em] text-[#171717] transition hover:border-[#8d303d] hover:text-[#8d303d]">Discuss your design <ArrowUpRight size={15}/></a>
              <p className="mt-12 hidden text-[9px] font-bold uppercase tracking-[.24em] text-neutral-400 md:block">QUALITY / TEXTURE / FINISH</p>
            </Reveal>
            <Reveal delay={.15} className="relative grid grid-cols-[1.12fr_.88fr] items-center gap-3 md:gap-4">
              <div className="group relative mt-0 overflow-hidden bg-[#171717]">
                <img data-admin-edit-image="detail_main" src={siteMedia.detail_main || brandDetailImageUrl || creamImage} alt="Close-up hasil sablon DTF pada kaos SANDIKALE" className="aspect-[4/5] w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"/>
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/5"/>
                <div className="absolute bottom-4 left-4 right-4 text-white md:bottom-6 md:left-6"><p className="text-[8px] font-bold uppercase tracking-[.22em] text-white/65">01 / Print detail</p><p className="mt-1 text-xs font-extrabold uppercase tracking-[.12em] md:text-sm">DTF / Front print</p></div>
              </div>
              <div className="group relative mt-12 overflow-hidden bg-[#171717] md:mt-20">
                <img data-admin-edit-image="detail_second" src={siteMedia.detail_second || boxyImage} alt="Close-up tekstur kain dan finishing kaos custom" className="aspect-[4/5] w-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"/>
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/5"/>
                <div className="absolute bottom-4 left-4 right-4 text-white md:bottom-6 md:left-5"><p className="text-[8px] font-bold uppercase tracking-[.22em] text-white/65">02 / Fabric & finish</p><p className="mt-1 text-xs font-extrabold uppercase tracking-[.12em] md:text-sm">Apparel / Detail</p></div>
              </div>
              <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-8 -z-0 hidden h-40 w-40 rounded-full border border-black/10 md:block"/>
            </Reveal>
          </div>
        </section>

        <section id="catalog" className="scroll-mt-20 bg-[#f0efec] py-16 md:py-24">
          <div className="mx-auto max-w-[1440px] px-5 md:px-10">
            <Reveal className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p data-admin-edit-key="catalog_eyebrow" className="mb-4 text-[10px] font-extrabold uppercase tracking-[.28em] text-[#8d303d]">{copy('catalog_eyebrow','05 / Katalog')}</p><h2 data-admin-edit-key="catalog_title" className="font-display whitespace-pre-line text-5xl font-black uppercase leading-[.92] tracking-[-.035em] md:text-7xl">{copy('catalog_title','Katalog SANDIKALE.')}</h2></div><div className="flex flex-col gap-3 sm:flex-row sm:items-center"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari produk..." aria-label="Cari produk katalog" className="h-11 min-w-0 border border-black/15 bg-white px-4 text-xs outline-none focus:border-[#8d303d] sm:w-56"/><button onClick={()=>{void load();}} disabled={refreshing} className="flex h-11 items-center justify-center gap-2 border border-black/20 px-4 text-[9px] font-extrabold uppercase tracking-wider hover:bg-black hover:text-white disabled:opacity-50"><RefreshCw size={13} className={refreshing?'animate-spin':''}/> Refresh</button></div></Reveal>
            <div className="mt-8 flex gap-2 overflow-x-auto pb-2">{[{id:'all',name:'All pieces'},...categories.map(c=>({id:c.slug,name:c.name}))].map(c=><button key={c.id} onClick={()=>setActiveCategory(c.id)} className={`whitespace-nowrap border px-4 py-3 text-[9px] font-extrabold uppercase tracking-[.16em] transition ${activeCategory===c.id?'border-[#171717] bg-[#171717] text-white':'border-black/15 bg-white hover:border-[#8d303d]'}`}>{c.name}</button>)}</div>
            {loading?<div className="py-20 text-center text-xs text-neutral-500">Memuat katalog...</div>:visibleProducts.length?<div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visibleProducts.map((product,i)=><Reveal key={product.id} delay={(i%3)*.08}><article className="group overflow-hidden bg-white"><div className="relative aspect-[4/4.7] overflow-hidden bg-[#dedbd6]">{product.images[0]?<img src={product.images[0]} alt={product.name} loading="lazy" className="h-full w-full object-contain transition duration-700"/>:<div className="grid h-full place-items-center"><img src={[acidWashImage,boxyImage,creamImage,hoodieImage][i%4]} alt="SANDIKALE apparel sample" className="h-full w-full object-cover"/></div>}<span className="absolute left-4 top-4 bg-[#f0efec] px-3 py-2 text-[8px] font-extrabold uppercase tracking-[.18em]">{product.categoryName}</span><a href={waLink(`Halo SANDIKALE, saya tertarik dengan produk ${product.name}.`)} target="_blank" rel="noreferrer" aria-label={`Tanya produk ${product.name}`} className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-white text-black transition hover:bg-[#8d303d] hover:text-white"><ArrowUpRight size={18}/></a></div><div className="p-5"><div className="flex items-start justify-between gap-3"><h3 className="font-sans text-base font-semibold uppercase tracking-tight">{product.name}</h3><p className="whitespace-nowrap text-sm font-black">Rp {money(product.price)}</p></div><p className="mt-2 line-clamp-2 text-[11px] leading-5 text-neutral-500">{product.description||product.fabricWeight||'Custom apparel by SANDIKALE.'}</p><p className="mt-4 text-[8px] font-bold uppercase tracking-[.17em] text-[#8d303d]">{product.madeToOrder?'Made to order':'Catalog piece'} · {product.fit}</p></div></article></Reveal>)}</div>:<div className="mt-8 border border-dashed border-black/20 py-16 text-center"><p className="text-lg font-semibold uppercase tracking-tight">New pieces coming soon</p><p className="mt-2 text-xs text-neutral-500">Produk yang dipublikasikan admin akan tampil di sini.</p></div>}
          </div>
        </section>
      </main>

      <footer id="contact" className="scroll-mt-20 bg-[#0b0b0b] text-white">
        <div className="mx-auto max-w-[1440px] px-5 pb-10 pt-20 md:px-10 md:pt-28"><Reveal className="flex flex-col justify-between gap-10 border-b border-white/15 pb-12 md:flex-row md:items-end"><div><p data-admin-edit-key="footer_eyebrow" className="text-[10px] font-bold uppercase tracking-[.28em] text-[#FF8A94]">{copy('footer_eyebrow','Punya ide? Mari wujudkan.')}</p><h2 data-admin-edit-key="footer_title" className="mt-5 font-display text-6xl font-black uppercase leading-[.9] tracking-[-.04em] md:text-[7rem]">{copy('footer_title','Buat jadi milikmu.')}</h2></div><a data-admin-edit-key="footer_cta" href={waLink('Halo SANDIKALE, saya ingin konsultasi custom apparel.')} target="_blank" rel="noreferrer" className="flex min-h-14 max-w-full items-center justify-center gap-3 whitespace-normal break-words bg-white px-6 py-4 text-center text-[10px] font-extrabold uppercase leading-relaxed tracking-[.12em] text-black transition hover:bg-[#E11D2E] hover:text-white">{copy('footer_cta','Mulai proyek')} <ArrowUpRight size={18}/></a></Reveal>
          <div className="grid gap-8 py-10 text-xs sm:grid-cols-2 lg:grid-cols-4"><div><p className="font-display text-3xl font-extrabold tracking-[.015em]">{brandName}</p><p className="mt-2 text-[9px] uppercase tracking-[.2em] text-white/40">{brandTagline}</p></div><div><p className="mb-3 text-[9px] font-bold uppercase tracking-[.2em] text-white/40">Visit us</p><p className="max-w-[230px] leading-6 text-white/70">{storeAddress}</p></div><div><p className="mb-3 text-[9px] font-bold uppercase tracking-[.2em] text-white/40">Contact</p><p className="text-white/70">+62 822-6641-2844</p><p className="mt-2 text-white/70">{instagramHandle}</p></div><div><p className="mb-3 text-[9px] font-bold uppercase tracking-[.2em] text-white/40">Follow the work</p><a href={instagramUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-white/70 hover:text-white"><Instagram size={15}/> Instagram <ArrowUpRight size={13}/></a></div></div>
          <div className="flex items-center justify-between border-t border-white/10 pt-5 text-[8px] uppercase tracking-[.16em] text-white/30"><span>© {new Date().getFullYear()} {brandName}. All rights reserved.</span><button onClick={openAdmin} aria-label="Admin login" title="Admin login" className="rounded p-1 hover:text-white"><Lock size={13}/></button></div>
        </div>
      </footer>
      {toast&&<div role="status" className="fixed bottom-5 right-5 z-[60] bg-[#171717] px-4 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </div>
  );
}
