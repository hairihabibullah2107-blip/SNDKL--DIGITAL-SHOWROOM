import { useEffect, useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { supabase, storagePublicUrl } from '../lib/supabase';
import type { DtfZonePrice } from '../types';

export interface ReadyDtfDesign {
  id: string;
  code: string;
  name: string;
  category: 'Typography' | 'Illustration' | 'Vintage';
  description: string;
  fileName: string;
  dataUrl: string;
  image_path?: string | null;
  is_active?: boolean;
  sort_order?: number;
  availableZoneIds?: string[];
}

const svgData = (markup: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;

export const READY_DTF_DESIGNS: ReadyDtfDesign[] = [
  {
    id: 'nocturnal-panther',
    code: 'RD-001',
    name: 'NOCTURNAL PANTHER',
    category: 'Illustration',
    description: 'Emblem panther bergaya gelap dengan aksen merah marun.',
    fileName: 'RD-001-nocturnal-panther.svg',
    dataUrl: svgData('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200"><g fill="none" stroke="#7A1F2B" stroke-width="22"><path d="M220 280L350 150 600 220 850 150 980 280 900 760 600 1030 300 760Z"/><path d="M340 410L470 340 600 410 730 340 860 410 790 680 600 830 410 680Z"/></g><path fill="#F2F2F2" d="M370 500L470 410 560 470 600 440 640 470 730 410 830 500 770 680 600 790 430 680Z"/><path fill="#080808" d="M455 535L555 505 585 550 600 590 615 550 645 505 745 535 700 635 600 690 500 635Z"/><path fill="#7A1F2B" d="M510 575L570 565 600 600 630 565 690 575 650 625 600 650 550 625Z"/><path fill="#F2F2F2" d="M545 735L600 760 655 735 600 820Z"/><text x="600" y="1100" fill="#F2F2F2" font-family="Arial,sans-serif" font-size="58" font-weight="900" letter-spacing="14" text-anchor="middle">NIGHT DIVISION</text></svg>'),
  },
  {
    id: 'own-your-path',
    code: 'RD-002',
    name: 'OWN YOUR PATH',
    category: 'Typography',
    description: 'Komposisi tipografi tegas untuk karakter streetwear.',
    fileName: 'RD-002-own-your-path.svg',
    dataUrl: svgData('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200"><path d="M120 260H1080M120 940H1080" stroke="#7A1F2B" stroke-width="18"/><text x="600" y="450" fill="#F2F2F2" font-family="Arial,sans-serif" font-size="150" font-weight="900" letter-spacing="-8" text-anchor="middle">OWN</text><text x="600" y="625" fill="#7A1F2B" font-family="Arial,sans-serif" font-size="150" font-weight="900" letter-spacing="-8" text-anchor="middle">YOUR</text><text x="600" y="800" fill="#F2F2F2" font-family="Arial,sans-serif" font-size="150" font-weight="900" letter-spacing="-8" text-anchor="middle">PATH.</text><text x="600" y="1030" fill="#F2F2F2" font-family="monospace" font-size="34" letter-spacing="9" text-anchor="middle">NO RULES / NO LIMITS</text></svg>'),
  },
  {
    id: 'sndkl-racing-club',
    code: 'RD-003',
    name: 'SNDKL RACING CLUB',
    category: 'Vintage',
    description: 'Lencana motorsport retro dengan garis kecepatan.',
    fileName: 'RD-003-sndkl-racing-club.svg',
    dataUrl: svgData('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200"><path d="M180 330H1020L930 430H270ZM180 770H1020L930 870H270Z" fill="#7A1F2B"/><circle cx="600" cy="600" r="300" fill="none" stroke="#F2F2F2" stroke-width="24"/><circle cx="600" cy="600" r="255" fill="none" stroke="#7A1F2B" stroke-width="14"/><text x="600" y="555" fill="#F2F2F2" font-family="Arial,sans-serif" font-size="110" font-weight="900" text-anchor="middle">SNDKL</text><text x="600" y="665" fill="#7A1F2B" font-family="Arial,sans-serif" font-size="82" font-weight="900" text-anchor="middle">RACING</text><text x="600" y="750" fill="#F2F2F2" font-family="monospace" font-size="38" letter-spacing="10" text-anchor="middle">CLUB 2026</text></svg>'),
  },
  {
    id: 'less-noise',
    code: 'RD-004',
    name: 'LESS NOISE MORE FOCUS',
    category: 'Typography',
    description: 'Tipografi minimalis dengan aksen geometris.',
    fileName: 'RD-004-less-noise-more-focus.svg',
    dataUrl: svgData('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200"><rect x="180" y="180" width="840" height="840" fill="none" stroke="#7A1F2B" stroke-width="16"/><path d="M250 300H950M250 900H950" stroke="#F2F2F2" stroke-width="8"/><text x="600" y="470" fill="#F2F2F2" font-family="Arial,sans-serif" font-size="104" font-weight="900" letter-spacing="-3" text-anchor="middle">LESS NOISE</text><text x="600" y="625" fill="#7A1F2B" font-family="Arial,sans-serif" font-size="126" font-weight="900" letter-spacing="-5" text-anchor="middle">MORE</text><text x="600" y="780" fill="#F2F2F2" font-family="Arial,sans-serif" font-size="116" font-weight="900" letter-spacing="-3" text-anchor="middle">FOCUS.</text></svg>'),
  },
];

interface DtfReadyCollectionProps {
  selectedId?: string | null;
  onSelect: (design: ReadyDtfDesign) => void;
  dtfZones: DtfZonePrice[];
}

export function DtfReadyCollection({ selectedId, onSelect, dtfZones }: DtfReadyCollectionProps) {
  const [designs, setDesigns] = useState<ReadyDtfDesign[]>(READY_DTF_DESIGNS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data, error } = await supabase.from('showroom_settings').select('value').eq('key', 'dtf_ready').maybeSingle();
      if (!active || error) return;
      const rows = Array.isArray(data?.value?.items) ? data.value.items as ReadyDtfDesign[] : null;
      if (rows) {
        setDesigns(rows
          .filter(item => item.is_active !== false)
          .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0))
          .map(item => ({
            ...item,
            dataUrl: item.image_path ? storagePublicUrl(item.image_path) : item.dataUrl || '',
          })));
      }
      setLoaded(true);
    };
    void load();
    const channel = supabase.channel('public-dtf-ready-collection')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'showroom_settings', filter: 'key=eq.dtf_ready' }, () => { void load(); })
      .subscribe();
    return () => { active = false; void supabase.removeChannel(channel); };
  }, []);

  return (
    <section id="dtf-ready" className="py-14 md:py-20 border-b border-black/10 dark:border-white/10 bg-[#F1F0ED] dark:bg-[#101010]">
      <div className="max-w-[1360px] mx-auto px-4 md:px-6 space-y-7">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-[#7A1F2B]">SANDIKALE / READY TO PRESS</p>
            <h2 className="font-display text-3xl md:text-5xl font-extrabold uppercase tracking-tight mt-2">DTF Ready Collection</h2>
            <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-3 max-w-2xl">Pilih artwork siap cetak, lalu lanjutkan ke studio untuk menentukan ukuran cetak dan penempatannya pada mockup kaos.</p>
          </div>
          <div className="text-[11px] uppercase tracking-widest text-neutral-500">{designs.length} desain tersedia</div>
        </div>
        {designs.length ? <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {designs.map((design) => {
            const active = selectedId === design.id;
            return (
              <article key={design.id} className={`rounded-xl overflow-hidden border bg-white dark:bg-[#171717] transition-all ${active ? 'border-[#7A1F2B] ring-1 ring-[#7A1F2B]' : 'border-black/10 dark:border-white/10'}`}>
                <div className="aspect-square bg-[#080808] p-5 flex items-center justify-center">
                  <img src={design.dataUrl} alt={design.name + ' artwork preview'} className="w-full h-full object-contain" loading="lazy" />
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-widest text-neutral-500"><span>{design.code}</span><span>{design.category}</span></div>
                  <div><h3 className="font-bold text-sm tracking-wide">{design.name}</h3><p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 min-h-9">{design.description}</p></div>
                  <div className="rounded-lg border border-black/10 dark:border-white/10 bg-black/[.025] dark:bg-white/[.03] p-3 space-y-1.5"><p className="text-[10px] font-bold uppercase tracking-wider text-[#7A1F2B]">Ukuran & Harga DTF</p>{dtfZones.filter(zone => design.availableZoneIds === undefined || design.availableZoneIds.some(allowed => String(allowed).toLowerCase() === String(zone.id).toLowerCase() || String(allowed).toLowerCase() === String((zone as DtfZonePrice & { size_code?: string }).size_code || '').toLowerCase())).length ? dtfZones.filter(zone => design.availableZoneIds === undefined || design.availableZoneIds.some(allowed => String(allowed).toLowerCase() === String(zone.id).toLowerCase() || String(allowed).toLowerCase() === String((zone as DtfZonePrice & { size_code?: string }).size_code || '').toLowerCase())).map(zone => <div key={zone.id} className="flex justify-between gap-2 text-[11px]"><span className="text-neutral-500 dark:text-neutral-400">{zone.label} · {zone.dimensionsCm}</span><b className="shrink-0">Rp {Number(zone.price || 0).toLocaleString('id-ID')}</b></div>) : <p className="text-[11px] text-neutral-500">Ukuran DTF belum tersedia.</p>}</div>
                  <button type="button" onClick={() => onSelect(design)} className={`w-full h-10 rounded-md flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider transition-colors ${active ? 'bg-[#7A1F2B] text-white' : 'bg-[#080808] text-white hover:bg-[#7A1F2B]'}`}>
                    {active ? <><Check className="w-4 h-4" /> Terpilih</> : <>Gunakan Desain <ArrowUpRight className="w-4 h-4" /></>}
                  </button>
                </div>
              </article>
            );
          })}
        </div> : <p className="rounded-xl border border-black/10 dark:border-white/10 p-6 text-sm text-neutral-500">{loaded ? 'Belum ada desain DTF READY yang diterbitkan.' : 'Memuat koleksi desain…'}</p>}
        <p className="text-[11px] text-neutral-500 dark:text-neutral-500">Pilih desain untuk memuat artwork ke Custom DTF Studio.</p>
      </div>
    </section>
  );
}
