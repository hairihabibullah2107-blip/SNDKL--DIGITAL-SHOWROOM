import { useCallback, useEffect, useState } from 'react';
import { Check, ChevronDown, ChevronUp, ImagePlus, Plus, Save, Trash2, UploadCloud } from 'lucide-react';
import { supabase, storagePublicUrl } from '../lib/supabase';
import { READY_DTF_DESIGNS, type ReadyDtfDesign } from './DtfReadyCollection';

type DtfReadyAdminItem = ReadyDtfDesign & {
  image_path?: string | null;
  is_active: boolean;
  sort_order: number;
};
type ItemDraft = DtfReadyAdminItem & { file?: File | null; previewUrl?: string };

const defaults: ItemDraft[] = READY_DTF_DESIGNS.map((item, index) => ({
  ...item,
  image_path: null,
  is_active: true,
  sort_order: index,
}));

const imageUrl = (item: ItemDraft) => item.previewUrl || (item.image_path ? storagePublicUrl(item.image_path) : item.dataUrl);

export function DtfReadyAdminManager({ onToast }: { onToast: (message: string) => void }) {
  const [items, setItems] = useState<ItemDraft[]>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('showroom_settings').select('value').eq('key', 'dtf_ready').maybeSingle();
      if (error) throw error;
      const saved = Array.isArray(data?.value?.items) ? data.value.items as DtfReadyAdminItem[] : null;
      if (saved) {
        setItems(saved.map((item, index) => ({ ...item, file: null, is_active: item.is_active !== false, sort_order: Number(item.sort_order ?? index) })));
      } else {
        setItems(defaults);
      }
      setLoaded(true);
    } catch (error) {
      onToast(error instanceof Error ? error.message : 'Gagal memuat koleksi DTF READY.');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => { void load(); }, [load]);

  const update = (id: string, patch: Partial<ItemDraft>) => {
    setItems(current => current.map(item => item.id === id ? { ...item, ...patch } : item));
  };

  const add = () => {
    const id = crypto.randomUUID();
    setItems(current => [...current, {
      id, code: 'RD-' + String(current.length + 1).padStart(3, '0'),
      name: 'DESAIN BARU', category: 'Typography', description: '',
      fileName: '', dataUrl: '', image_path: null, is_active: true,
      sort_order: current.length, file: null,
    }]);
  };

  const remove = (id: string) => {
    if (!confirm('Hapus desain ini dari koleksi DTF READY?')) return;
    setItems(current => current.filter(item => item.id !== id).map((item, index) => ({ ...item, sort_order: index })));
  };

  const save = async () => {
    setSaving(true);
    const uploadedPaths: string[] = [];
    try {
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
          const { error } = await supabase.storage.from('showroom-product-images').upload(path, item.file, { upsert: false, contentType: item.file.type, cacheControl: '3600' });
          if (error) throw error;
          uploadedPaths.push(path);
          image_path = path;
          dataUrl = '';
          fileName = item.file.name;
        }
        if (!image_path && !dataUrl) throw new Error('Pilih gambar untuk desain ' + (item.name || item.code) + '.');
        if (!item.name.trim() || !item.code.trim()) throw new Error('Kode dan nama setiap desain wajib diisi.');
        next.push({
          id: item.id, code: item.code.trim(), name: item.name.trim(),
          category: item.category, description: item.description.trim(),
          fileName, dataUrl, image_path, is_active: item.is_active,
          sort_order: index,
        });
      }
      const { error } = await supabase.from('showroom_settings').upsert({
        key: 'dtf_ready',
        value: { items: next },
        updated_at: new Date().toISOString(),
      }, { onConflict: 'key' });
      if (error) throw error;

      const oldPaths = items.map(item => item.image_path).filter((path): path is string => Boolean(path && path.startsWith('dtf-ready/')));
      const retained = new Set(next.map(item => item.image_path).filter(Boolean));
      const obsolete = oldPaths.filter(path => !retained.has(path));
      if (obsolete.length) {
        const { error: removeError } = await supabase.storage.from('showroom-product-images').remove(obsolete);
        if (removeError) onToast('Data berhasil disimpan, tetapi beberapa file lama belum terhapus: ' + removeError.message);
      }
      onToast('Koleksi DTF READY berhasil disimpan dan diterbitkan.');
      await load();
    } catch (error) {
      if (uploadedPaths.length) {
        await supabase.storage.from('showroom-product-images').remove(uploadedPaths);
      }
      onToast(error instanceof Error ? error.message : 'Gagal menyimpan koleksi DTF READY.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="space-y-5 text-white">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[.25em] font-bold text-[#7A1F2B]">SANDIKALE / READY TO PRESS</p>
          <h2 className="text-xl md:text-2xl font-bold mt-1">Kelola DTF READY Collection</h2>
          <p className="text-xs text-white/50 mt-2 max-w-2xl">Ganti artwork contoh dengan file desain milik toko. Upload PNG transparan direkomendasikan untuk preview artwork; JPG dan WEBP juga didukung. Perubahan akan tampil pada halaman publik setelah disimpan.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={add} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm"><Plus size={16}/> Tambah desain</button>
          <button type="button" onClick={() => void save()} disabled={saving || loading || !loaded} className="inline-flex items-center gap-2 rounded-xl bg-[#7A1F2B] px-4 py-3 text-sm font-bold disabled:opacity-50"><Save size={16}/>{saving ? 'Menyimpan…' : 'Simpan & Terbitkan'}</button>
        </div>
      </div>
      {loading ? <p className="rounded-xl border border-white/10 p-5 text-sm text-white/50">Memuat koleksi…</p> : (
        <div className="grid lg:grid-cols-2 gap-4">
          {items.map((item, index) => (
            <article key={item.id} className="rounded-2xl border border-white/10 bg-[#121212] p-4 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-[10px] tracking-widest text-white/40">{item.code || 'KODE DESAIN'}</p><h3 className="font-bold mt-1">{item.name || 'Desain tanpa nama'}</h3></div>
                <button type="button" onClick={() => remove(item.id)} className="p-2 rounded-lg text-red-300 hover:bg-red-500/10" aria-label="Hapus desain"><Trash2 size={17}/></button>
              </div>
              <div className="grid sm:grid-cols-[150px_1fr] gap-4">
                <div className="aspect-square rounded-xl bg-[#080808] border border-white/10 p-3 flex items-center justify-center overflow-hidden">
                  {(item.file || item.image_path || item.dataUrl) ? <img src={imageUrl(item)} alt={item.name} className="max-w-full max-h-full object-contain"/> : <div className="text-center text-white/35 text-xs"><ImagePlus className="mx-auto mb-2"/>Belum ada gambar</div>}
                </div>
                <div className="space-y-3">
                  <label className="block text-xs space-y-1"><span className="text-white/60">Kode desain</span><input value={item.code} onChange={e => update(item.id, { code: e.target.value })} className="w-full rounded-lg bg-black border border-white/10 px-3 py-2.5"/></label>
                  <label className="block text-xs space-y-1"><span className="text-white/60">Nama desain</span><input value={item.name} onChange={e => update(item.id, { name: e.target.value })} className="w-full rounded-lg bg-black border border-white/10 px-3 py-2.5"/></label>
                  <label className="block text-xs space-y-1"><span className="text-white/60">Kategori</span><select value={item.category} onChange={e => update(item.id, { category: e.target.value as ReadyDtfDesign['category'] })} className="w-full rounded-lg bg-black border border-white/10 px-3 py-2.5"><option value="Typography">Typography</option><option value="Illustration">Illustration</option><option value="Vintage">Vintage</option></select></label>
                </div>
              </div>
              <label className="block text-xs space-y-1"><span className="text-white/60">Deskripsi singkat</span><textarea rows={2} value={item.description} onChange={e => update(item.id, { description: e.target.value })} className="w-full rounded-lg bg-black border border-white/10 px-3 py-2.5"/></label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 px-3 py-2.5 text-xs"><UploadCloud size={15}/> {item.file ? 'Ganti file' : item.image_path ? 'Ganti gambar' : 'Pilih file gambar'}<input type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" hidden onChange={e => { const file = e.target.files?.[0]; if (file) update(item.id, { file, previewUrl: URL.createObjectURL(file) }); e.currentTarget.value = ''; }}/></label>
                <span className="text-[11px] text-white/40 truncate max-w-[220px]">{item.file?.name || item.fileName || (item.image_path ? 'File tersimpan' : 'Artwork contoh')}</span>
                <label className="inline-flex items-center gap-2 text-xs ml-auto"><input type="checkbox" checked={item.is_active} onChange={e => update(item.id, { is_active: e.target.checked })}/> Tampilkan ke publik</label>
              </div>
              <div className="flex gap-3">
                {index > 0 && <button type="button" onClick={() => setItems(current => { const next=[...current]; [next[index-1],next[index]]=[next[index],next[index-1]]; return next.map((x,i)=>({...x,sort_order:i})); })} className="inline-flex items-center gap-1 text-[11px] text-white/45 hover:text-white"><ChevronUp size={13}/> Pindah ke atas</button>}
                {index < items.length - 1 && <button type="button" onClick={() => setItems(current => { const next=[...current]; [next[index+1],next[index]]=[next[index],next[index+1]]; return next.map((x,i)=>({...x,sort_order:i})); })} className="inline-flex items-center gap-1 text-[11px] text-white/45 hover:text-white"><ChevronDown size={13}/> Pindah ke bawah</button>}
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="rounded-xl border border-white/10 bg-white/[.03] p-4 text-xs text-white/50 flex items-start gap-2"><Check size={15} className="text-green-400 shrink-0"/> Koleksi menggunakan penyimpanan gambar Showroom yang sudah ada. Tidak membuat bucket baru dan tidak mengubah database Kasir.</div>
    </section>
  );
}
