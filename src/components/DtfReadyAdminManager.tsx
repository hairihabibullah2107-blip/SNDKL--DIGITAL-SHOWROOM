import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Eye, EyeOff, ImagePlus, Pencil, Plus, Save, Search, Trash2, UploadCloud, X } from 'lucide-react';
import { supabase, storagePublicUrl } from '../lib/supabase';
import { READY_DTF_DESIGNS, type ReadyDtfDesign } from './DtfReadyCollection';

type DtfReadyAdminItem = ReadyDtfDesign & {
  image_path?: string | null;
  is_active: boolean;
  sort_order: number;
  availableZoneIds?: string[];
};
type DtfPriceOption = { id: string; label: string; size_code: string; width_cm: number | null; height_cm: number | null; placement_view: string; price: number; is_active: boolean; sort_order: number };
type ItemDraft = DtfReadyAdminItem & { file?: File | null; previewUrl?: string };

const defaults: ItemDraft[] = READY_DTF_DESIGNS.map((item, index) => ({
  ...item, image_path: null, is_active: true, sort_order: index,
}));
const imageUrl = (item: ItemDraft) =>
  item.previewUrl || (item.image_path ? storagePublicUrl(item.image_path) : item.dataUrl);

const blankItem = (index: number): ItemDraft => ({
  id: crypto.randomUUID(),
  code: 'RD-' + String(index + 1).padStart(3, '0'),
  name: 'DESAIN BARU',
  category: 'Typography',
  description: '',
  fileName: '',
  dataUrl: '',
  image_path: null,
  is_active: true,
  sort_order: index,
  file: null,
});

export function DtfReadyAdminManager({ onToast }: { onToast: (message: string) => void }) {
  const [items, setItems] = useState<ItemDraft[]>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [originalPaths, setOriginalPaths] = useState<string[]>([]);
  const [dtfOptions, setDtfOptions] = useState<DtfPriceOption[]>([]);
  const [editor, setEditor] = useState<ItemDraft | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'hidden'>('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data, error }, { data: priceRows, error: priceError }] = await Promise.all([
        supabase.from('showroom_settings').select('value').eq('key', 'dtf_ready').maybeSingle(),
        supabase.from('showroom_dtf_prices').select('id,label,size_code,width_cm,height_cm,placement_view,price,is_active,sort_order').eq('is_active', true).order('sort_order', { ascending: true }),
      ]);
      if (error) throw error;
      if (priceError) throw priceError;
      setDtfOptions((priceRows || []) as DtfPriceOption[]);
      const saved = Array.isArray(data?.value?.items) ? data.value.items as DtfReadyAdminItem[] : null;
      const zoneCodeById = new Map((priceRows || []).map((row: DtfPriceOption) => [row.id, row.size_code]));
      setItems(saved
        ? saved.map((item, index) => ({ ...item, file: null, previewUrl: undefined, is_active: item.is_active !== false, sort_order: Number(item.sort_order ?? index), availableZoneIds: item.availableZoneIds?.map(zoneId => zoneCodeById.get(zoneId) || zoneId) }))
        : defaults.map(item => ({ ...item })));
      setOriginalPaths((saved || []).map(item => item.image_path).filter((value): value is string => Boolean(value && value.startsWith('dtf-ready/'))));
      setLoaded(true);
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Gagal memuat koleksi DTF READY.');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => { void load(); }, [load]);

  const visibleItems = useMemo(() => items.filter(item => {
    const matchesFilter = filter === 'all' || (filter === 'active' ? item.is_active : !item.is_active);
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [item.code, item.name, item.category, item.description].some(value => String(value || '').toLowerCase().includes(query));
    return matchesFilter && matchesSearch;
  }), [items, filter, search]);

  const addManyImages = (fileList: FileList | null) => {
    if (!fileList?.length) return;
    const files = Array.from(fileList);
    const invalid = files.find(file => !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024);
    if (invalid) {
      onToast(!['image/png', 'image/jpeg', 'image/webp'].includes(invalid.type)
        ? 'Semua file harus berformat PNG, JPG, atau WEBP.'
        : 'Setiap gambar maksimal 10 MB. File bermasalah: ' + invalid.name);
      return;
    }
    const existingCodes = new Set(items.map(item => item.code.trim().toLowerCase()));
    let sequence = 1;
    const nextItems = files.map(file => {
      let code = '';
      do {
        code = 'RD-' + String(items.length + sequence).padStart(3, '0');
        sequence += 1;
      } while (existingCodes.has(code.toLowerCase()));
      existingCodes.add(code.toLowerCase());
      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
      return {
        ...blankItem(items.length + sequence - 2),
        code,
        name: cleanName.slice(0, 80) || 'DESAIN BARU',
        fileName: file.name,
        file,
        previewUrl: URL.createObjectURL(file),
      };
    });
    setItems(current => [...current, ...nextItems].map((item, index) => ({ ...item, sort_order: index })));
    onToast(files.length + ' gambar ditambahkan sebagai item baru. Periksa nama/kode tiap item, lalu klik “Simpan & Terbitkan”.');
  };

  const openNew = () => setEditor({ ...blankItem(items.length), availableZoneIds: dtfOptions.map(option => option.size_code) });
  const openEdit = (item: ItemDraft) => setEditor({ ...item, availableZoneIds: item.availableZoneIds ?? dtfOptions.map(option => option.size_code) });
  const commitEditor = () => {
    if (!editor) return;
    if (!editor.code.trim() || !editor.name.trim()) {
      onToast('Kode dan nama desain wajib diisi.');
      return;
    }
    if (!editor.file && !editor.image_path && !editor.dataUrl) {
      onToast('Pilih artwork untuk item ini sebelum menyimpan.');
      return;
    }
    const duplicate = items.some(item => item.id !== editor.id && item.code.trim().toLowerCase() === editor.code.trim().toLowerCase());
    if (duplicate) {
      onToast('Kode desain sudah digunakan. Gunakan kode yang berbeda.');
      return;
    }
    setItems(current => {
      const exists = current.some(item => item.id === editor.id);
      const next = exists ? current.map(item => item.id === editor.id ? { ...editor } : item) : [...current, { ...editor, sort_order: current.length }];
      return next.map((item, index) => ({ ...item, sort_order: index }));
    });
    setEditor(null);
    onToast('Perubahan item disimpan sementara. Klik “Simpan & Terbitkan” untuk memperbarui halaman publik.');
  };

  const remove = (id: string) => {
    const item = items.find(entry => entry.id === id);
    if (!item || !confirm('Hapus “' + item.name + '” dari koleksi DTF READY? Perubahan berlaku setelah diterbitkan.')) return;
    setItems(current => current.filter(entry => entry.id !== id).map((entry, index) => ({ ...entry, sort_order: index })));
  };

  const move = (id: string, direction: -1 | 1) => {
    setItems(current => {
      const from = current.findIndex(item => item.id === id);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= current.length) return current;
      const next = [...current];
      [next[from], next[to]] = [next[to], next[from]];
      return next.map((item, index) => ({ ...item, sort_order: index }));
    });
  };

  const save = async () => {
    if (!loaded || saving) return;
    setSaving(true);
    const uploadedPaths: string[] = [];
    try {
      if (!items.length) {
        const confirmed = confirm('Koleksi DTF READY akan menjadi kosong dan semua kartu publik dihapus. Lanjutkan?');
        if (!confirmed) return;
      }
      const codes = items.map(item => item.code.trim().toLowerCase());
      if (codes.some((code, index) => !code || codes.indexOf(code) !== index)) {
        throw new Error('Setiap desain wajib memiliki kode unik.');
      }
      const next: DtfReadyAdminItem[] = [];
      for (let index = 0; index < items.length; index++) {
        const item = items[index];
        let image_path = item.image_path || null;
        let dataUrl = item.dataUrl || '';
        let fileName = item.fileName || '';
        if (item.file) {
          if (!['image/png', 'image/jpeg', 'image/webp'].includes(item.file.type)) throw new Error('Gunakan file PNG, JPG, atau WEBP.');
          if (item.file.size > 10 * 1024 * 1024) throw new Error('Ukuran setiap gambar maksimal 10 MB.');
          const ext = item.file.name.split('.').pop()?.toLowerCase() || 'png';
          const path = 'dtf-ready/' + crypto.randomUUID() + '.' + ext;
          const { error } = await supabase.storage.from('showroom-product-images').upload(path, item.file, {
            upsert: false, contentType: item.file.type, cacheControl: '3600',
          });
          if (error) throw error;
          uploadedPaths.push(path);
          image_path = path;
          dataUrl = '';
          fileName = item.file.name;
        }
        if (!image_path && !dataUrl) throw new Error('Artwork belum tersedia untuk desain ' + (item.name || item.code) + '.');
        if (!item.name.trim() || !item.code.trim()) throw new Error('Kode dan nama setiap desain wajib diisi.');
        next.push({
          id: item.id, code: item.code.trim(), name: item.name.trim(),
          category: item.category, description: item.description.trim(),
          fileName, dataUrl, image_path, is_active: item.is_active, sort_order: index,
          availableZoneIds: item.availableZoneIds ?? dtfOptions.map(option => option.size_code),
        });
      }

      const { error } = await supabase.from('showroom_settings').upsert({
        key: 'dtf_ready', value: { items: next }, updated_at: new Date().toISOString(),
      }, { onConflict: 'key' });
      if (error) throw error;

      const oldPaths = originalPaths;
      const retained = new Set(next.map(item => item.image_path).filter((path): path is string => Boolean(path)));
      const obsolete = [...new Set(oldPaths)].filter(path => !retained.has(path));
      if (obsolete.length) {
        const { error: removeError } = await supabase.storage.from('showroom-product-images').remove(obsolete);
        if (removeError) onToast('Data sudah terbit, tetapi file lama belum terhapus: ' + removeError.message);
      }
      onToast('Koleksi DTF READY berhasil disimpan dan diterbitkan.');
      await load();
    } catch (error) {
      if (uploadedPaths.length) await supabase.storage.from('showroom-product-images').remove(uploadedPaths);
      onToast(error instanceof Error ? error.message : 'Gagal menyimpan koleksi DTF READY.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-5 text-white">
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <p className="text-[10px] uppercase tracking-[.25em] font-bold text-[#7A1F2B]">SANDIKALE / READY TO PRESS</p>
          <h2 className="text-xl md:text-2xl font-bold mt-1">Kelola DTF READY Collection</h2>
          <p className="text-xs text-white/50 mt-2 max-w-2xl">Kelola kartu yang tampil di halaman publik. Edit artwork dan informasi desain, sembunyikan item sementara, atau atur urutannya tanpa mengubah kode website.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={openNew} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm hover:bg-white/5"><Plus size={16}/> Tambah item</button>
          <button type="button" onClick={() => void save()} disabled={saving || loading || !loaded} className="inline-flex items-center gap-2 rounded-xl bg-[#7A1F2B] px-4 py-3 text-sm font-bold disabled:opacity-50"><Save size={16}/>{saving ? 'Menyimpan…' : 'Simpan & Terbitkan'}</button>
        </div>
      </div>

      <div className="rounded-2xl border border-[#7A1F2B]/40 bg-[#7A1F2B]/[.07] p-4 sm:p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#7A1F2B]/20 p-3 text-[#D58A94]"><ImagePlus size={20}/></div>
            <div>
              <h3 className="font-bold text-sm">Upload Banyak Artwork Sekaligus</h3>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-white/50">Pilih beberapa file gambar dalam satu kali upload. Setiap gambar otomatis dibuat menjadi satu kartu desain terpisah, lalu Anda bisa mengedit nama, kode, kategori, dan deskripsinya satu per satu.</p>
            </div>
          </div>
          <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#7A1F2B] px-4 py-3 text-xs font-bold hover:bg-[#922b39]">
            <UploadCloud size={16}/> Pilih Banyak Gambar
            <input type="file" multiple accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" hidden disabled={loading || saving} onChange={event => { addManyImages(event.currentTarget.files); event.currentTarget.value = ''; }}/>
          </label>
        </div>
        <p className="mt-3 text-[10px] text-white/35">Format PNG, JPG, WEBP · Maksimal 10 MB per gambar · Upload ke penyimpanan saat tombol Simpan & Terbitkan ditekan.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between rounded-xl border border-white/10 bg-white/[.025] p-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-3 text-white/35"/>
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Cari kode, nama, kategori, atau deskripsi…" className="w-full rounded-lg bg-black border border-white/10 pl-9 pr-3 py-2.5 text-sm outline-none focus:border-[#7A1F2B]"/>
        </div>
        <div className="flex gap-1 rounded-lg bg-black p-1">
          {([{id:'all',label:'Semua'},{id:'active',label:'Tampil'},{id:'hidden',label:'Disembunyikan'}] as const).map(option => (
            <button key={option.size_code} type="button" onClick={() => setFilter(option.size_code)} className={`rounded-md px-3 py-2 text-[11px] font-semibold ${filter === option.size_code ? 'bg-[#7A1F2B] text-white' : 'text-white/45 hover:text-white'}`}>{option.label}</button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-white/45">
        <span>{items.length} item tersimpan di editor · {items.filter(item => item.is_active).length} ditampilkan ke publik</span>
        <span>Perubahan belum terbit sampai tombol simpan ditekan</span>
      </div>

      {loading ? <p className="rounded-xl border border-white/10 p-5 text-sm text-white/50">Memuat koleksi…</p> : visibleItems.length ? (
        <div className="grid lg:grid-cols-2 gap-4">
          {visibleItems.map(item => {
            const index = items.findIndex(entry => entry.id === item.id);
            return (
              <article key={item.id} className="rounded-2xl border border-white/10 bg-[#121212] overflow-hidden">
                <div className="grid grid-cols-[112px_1fr] sm:grid-cols-[150px_1fr] gap-4 p-4">
                  <div className="aspect-square rounded-xl bg-[#080808] border border-white/10 p-2 flex items-center justify-center overflow-hidden">
                    <img src={imageUrl(item)} alt={item.name} className="max-w-full max-h-full object-contain"/>
                  </div>
                  <div className="min-w-0 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] tracking-widest text-white/40">{item.code}</p>
                        <h3 className="font-bold mt-1 truncate">{item.name}</h3>
                        <p className="text-[11px] text-white/45 mt-1">{item.category}</p>
                        <p className="text-[10px] text-white/50 mt-2">{(item.availableZoneIds === undefined ? dtfOptions : dtfOptions.filter(option => item.availableZoneIds?.includes(option.size_code))).map(option => `${option.label}: Rp ${Number(option.price || 0).toLocaleString('id-ID')}`).join(' · ') || 'Ukuran/harga DTF belum diatur'}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-1 text-[9px] uppercase tracking-wider ${item.is_active ? 'bg-emerald-500/10 text-emerald-300' : 'bg-white/10 text-white/40'}`}>{item.is_active ? 'Tampil' : 'Disembunyikan'}</span>
                    </div>
                    <p className="text-xs text-white/55 mt-3 line-clamp-2">{item.description || 'Belum ada deskripsi.'}</p>
                    <div className="mt-auto pt-3 flex flex-wrap items-center gap-2">
                      <button type="button" onClick={() => openEdit(item)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#7A1F2B] px-3 py-2 text-xs font-bold hover:bg-[#922b39]"><Pencil size={13}/> Edit Item</button>
                      <button type="button" onClick={() => setItems(current => current.map(entry => entry.id === item.id ? { ...entry, is_active: !entry.is_active } : entry))} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs text-white/65 hover:bg-white/5">{item.is_active ? <EyeOff size={13}/> : <Eye size={13}/>} {item.is_active ? 'Sembunyikan' : 'Tampilkan'}</button>
                      <button type="button" onClick={() => remove(item.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/20 px-3 py-2 text-xs text-red-300 hover:bg-red-500/10"><Trash2 size={13}/> Hapus</button>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-white/5 px-4 py-2.5">
                  <span className="text-[10px] text-white/35">Urutan tampil: {index + 1}</span>
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(item.id, -1)} disabled={index === 0} className="rounded-md p-1.5 text-white/55 hover:bg-white/10 disabled:opacity-20" aria-label="Pindah ke atas"><ChevronUp size={15}/></button>
                    <button type="button" onClick={() => move(item.id, 1)} disabled={index === items.length - 1} className="rounded-md p-1.5 text-white/55 hover:bg-white/10 disabled:opacity-20" aria-label="Pindah ke bawah"><ChevronDown size={15}/></button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : <div className="rounded-xl border border-white/10 p-10 text-center text-sm text-white/40">{search || filter !== 'all' ? 'Tidak ada item yang cocok dengan pencarian atau filter.' : 'Belum ada item. Tambahkan desain pertama untuk memulai.'}</div>}

      <div className="rounded-xl border border-white/10 bg-white/[.03] p-4 text-xs text-white/50 flex items-start gap-2"><Check size={15} className="text-green-400 shrink-0"/> Data disimpan ke showroom_settings dan gambar ke bucket showroom-product-images. Halaman publik membaca perubahan ini secara realtime. Database Kasir tidak disentuh.</div>

      {editor && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-3 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="dtf-ready-editor-title">
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#151515] shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-[#151515] px-5 py-4">
              <div><p className="text-[10px] uppercase tracking-[.2em] text-[#C47B85]">DTF READY / ITEM EDITOR</p><h3 id="dtf-ready-editor-title" className="font-bold text-lg mt-1">{items.some(item => item.id === editor.id) ? 'Edit Item' : 'Tambah Item'}</h3></div>
              <button type="button" onClick={() => setEditor(null)} className="rounded-lg p-2 text-white/55 hover:bg-white/10" aria-label="Tutup editor"><X size={18}/></button>
            </div>
            <div className="grid md:grid-cols-[220px_1fr] gap-5 p-5">
              <div className="space-y-3">
                <div className="aspect-square rounded-xl border border-white/10 bg-[#080808] p-3 flex items-center justify-center overflow-hidden">
                  {imageUrl(editor) ? <img src={imageUrl(editor)} alt="Preview artwork" className="max-w-full max-h-full object-contain"/> : <div className="text-center text-white/35 text-xs"><ImagePlus className="mx-auto mb-2"/>Preview artwork</div>}
                </div>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-3 text-xs font-semibold hover:bg-white/5"><UploadCloud size={15}/> {editor.file ? 'Ganti artwork' : 'Upload artwork'}<input type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" hidden onChange={event => { const file = event.target.files?.[0]; if (!file) return; if (!['image/png','image/jpeg','image/webp'].includes(file.type)) { onToast('Format file harus PNG, JPG, atau WEBP.'); event.currentTarget.value = ''; return; } if (file.size > 10 * 1024 * 1024) { onToast('Ukuran gambar maksimal 10 MB.'); event.currentTarget.value = ''; return; } setEditor(current => current ? { ...current, file, previewUrl: URL.createObjectURL(file), fileName: file.name } : current); event.currentTarget.value = ''; }}/></label>
                <p className="text-[10px] leading-relaxed text-white/35">PNG transparan direkomendasikan untuk artwork DTF. JPG dan WEBP juga didukung. Maksimal 10 MB.</p>
                {editor.fileName && <p className="break-all text-[10px] text-white/45">{editor.fileName}</p>}
              </div>
              <div className="space-y-4">
                <label className="block space-y-1.5 text-xs"><span className="text-white/60">Kode desain <b className="text-red-300">*</b></span><input value={editor.code} onChange={event => setEditor(current => current ? { ...current, code: event.target.value.toUpperCase() } : current)} maxLength={24} placeholder="RD-005" className="w-full rounded-lg bg-black border border-white/10 px-3 py-3 text-sm outline-none focus:border-[#7A1F2B]"/></label>
                <label className="block space-y-1.5 text-xs"><span className="text-white/60">Nama desain <b className="text-red-300">*</b></span><input value={editor.name} onChange={event => setEditor(current => current ? { ...current, name: event.target.value } : current)} maxLength={80} placeholder="Nama artwork" className="w-full rounded-lg bg-black border border-white/10 px-3 py-3 text-sm outline-none focus:border-[#7A1F2B]"/></label>
                <label className="block space-y-1.5 text-xs"><span className="text-white/60">Kategori</span><select value={editor.category} onChange={event => setEditor(current => current ? { ...current, category: event.target.value as ReadyDtfDesign['category'] } : current)} className="w-full rounded-lg bg-black border border-white/10 px-3 py-3 text-sm"><option value="Typography">Typography</option><option value="Illustration">Illustration</option><option value="Vintage">Vintage</option></select></label>
                <div className="space-y-2 rounded-lg border border-white/10 bg-black/30 p-3"><div><p className="text-xs font-semibold text-white/75">Ukuran & harga DTF yang tersedia</p><p className="mt-1 text-[10px] text-white/40">Harga mengikuti master Harga DTF di menu Produksi & Harga. Pilih ukuran yang dapat dipakai untuk artwork ini.</p></div>{dtfOptions.length ? <div className="grid sm:grid-cols-2 gap-2">{dtfOptions.map(option => { const checked = (editor.availableZoneIds ?? dtfOptions.map(row => row.id)).includes(option.size_code); return <label key={option.size_code} className="flex items-start gap-2 rounded-lg border border-white/10 p-2.5 text-xs"><input type="checkbox" checked={checked} onChange={event => setEditor(current => current ? { ...current, availableZoneIds: event.target.checked ? [...(current.availableZoneIds ?? dtfOptions.map(row => row.id)), option.size_code] : (current.availableZoneIds ?? dtfOptions.map(row => row.id)).filter(id => id !== option.size_code) } : current)} className="mt-0.5 accent-[#7A1F2B]"/><span className="min-w-0 flex-1"><b className="block">{option.label} · {option.width_cm ?? '—'} × {option.height_cm ?? '—'} cm</b><span className="text-white/45">{option.placement_view === 'sleeve' ? 'Lengan' : option.placement_view === 'back' ? 'Belakang' : 'Depan'} · Rp {Number(option.price || 0).toLocaleString('id-ID')}</span></span></label>; })}</div> : <p className="text-xs text-amber-300">Belum ada ukuran/harga DTF aktif. Atur dahulu pada menu Produksi & Harga → Harga DTF.</p>}</div>
                <label className="block space-y-1.5 text-xs"><span className="text-white/60">Deskripsi singkat</span><textarea rows={4} value={editor.description} onChange={event => setEditor(current => current ? { ...current, description: event.target.value } : current)} maxLength={240} placeholder="Jelaskan karakter artwork untuk pelanggan…" className="w-full resize-y rounded-lg bg-black border border-white/10 px-3 py-3 text-sm outline-none focus:border-[#7A1F2B]"/></label>
                <label className="flex items-center gap-3 rounded-lg border border-white/10 bg-black/30 p-3 text-xs"><input type="checkbox" checked={editor.is_active} onChange={event => setEditor(current => current ? { ...current, is_active: event.target.checked } : current)} className="accent-[#7A1F2B]"/> <span><b className="block">Tampilkan di halaman publik</b><span className="text-white/40">Nonaktifkan untuk menyembunyikan item tanpa menghapus datanya.</span></span></label>
              </div>
            </div>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 border-t border-white/10 px-5 py-4">
              <button type="button" onClick={() => setEditor(null)} className="rounded-lg border border-white/15 px-4 py-3 text-xs font-semibold">Batal</button>
              <button type="button" onClick={commitEditor} className="rounded-lg bg-[#7A1F2B] px-5 py-3 text-xs font-bold">Simpan Perubahan Item</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
