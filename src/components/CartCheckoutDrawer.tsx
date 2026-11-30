import { AlertCircle, CheckCircle2, CreditCard, MessageCircle, ShieldCheck, ShoppingBag, ShoppingCart, Trash2, Truck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import instagramIconSvg from '../assets/icons/instagram-uploaded.svg?raw';
import whatsappIconSvg from '../assets/icons/whatsapp-uploaded.svg?raw';
import type {
  CartItem,
  Order,
  PaymentMethodConfig,
  PaymentMethodId,
  UserProfile,
} from '../types';
import { formatRupiah } from '../utils/format';
import { removeImageBackground } from '../utils/removeBackground';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  paymentMethods: PaymentMethodConfig[];
  adminWhatsapp: string;
  user: UserProfile | null;
  isOnline: boolean;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onCreateOrder: (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    shippingAddress: string;
    shippingCity: string;
    shippingCourier: string;
    items: CartItem[];
    paymentMethod: PaymentMethodId;
    paymentLabel: string;
  }) => Promise<Order | null>;
  onTrackNewOrder: (orderId: string) => void;
}


async function dataUrlToFile(dataUrl: string, fileName: string): Promise<File> {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  return new File([blob], fileName, { type: blob.type || 'application/octet-stream' });
}
function safeFileName(value: string): string {
  return value.replace(/[^a-z0-9._-]+/gi, '-').replace(/^-+|-+$/g, '') || 'desain';
}
function normalizeWhatsAppNumber(value: string): string {
  const digits = String(value || '').replace(new RegExp('[^0-9]', 'g'), '');
  if (!digits) return '6282266412844';
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('8')) return '62' + digits;
  return digits;
}
async function svgIconToPngDataUrl(svg: string): Promise<string | null> {
  try {
    // The uploaded Instagram asset has a wide viewBox although its glyph itself is square.
    const normalizedSvg = svg.replace(/viewBox="0 0 735 409"/, 'viewBox="150 0 435 409"');
    const image = new Image();
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(normalizedSvg);
    await image.decode();
    const canvas = document.createElement('canvas'); canvas.width = 128; canvas.height = 128;
    const context = canvas.getContext('2d'); if (!context) return null;
    context.clearRect(0, 0, 128, 128);
    const scale = Math.min(112 / image.naturalWidth, 112 / image.naturalHeight);
    const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
    context.drawImage(image, (128 - width) / 2, (128 - height) / 2, width, height);
    return canvas.toDataURL('image/png');
  } catch { return null; }
}
type SpkView = 'front' | 'back' | 'sleeve';
const SPK_GARMENT_WIDTH_CM: Record<string, number> = { S: 48, M: 50, L: 52, XL: 54, XXL: 56 };

function getPlacementView(placement: NonNullable<CartItem['customPlacements']>[number]): SpkView {
  const key = (String(placement.zoneId || '') + ' ' + String(placement.zoneLabel || '')).toLowerCase();
  if (/sleeve|lengan|cuff|manset/.test(key)) return 'sleeve';
  if (/back|belakang|punggung|a3/.test(key)) return 'back';
  return 'front';
}

function placementWidthCm(placement: NonNullable<CartItem['customPlacements']>[number]): number {
  const key = (String(placement.zoneId || '') + ' ' + String(placement.zoneLabel || '')).toLowerCase();
  const dimensions = key.match(/(\\d+(?:[.,]\\d+)?)\\s*[x×]\\s*(\\d+(?:[.,]\\d+)?)/);
  if (dimensions) return Number(dimensions[1].replace(',', '.'));
  if (/a3/.test(key)) return 28;
  if (/a4/.test(key)) return 21;
  if (/logo/.test(key)) return 12;
  return 10;
}

async function loadIsolatedMockup(source: string): Promise<HTMLImageElement> {
  const load = async (src: string) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = src;
    await image.decode();
    return image;
  };
  let image = await load(source);
  const probe = document.createElement('canvas');
  probe.width = Math.min(96, image.naturalWidth || 96);
  probe.height = Math.min(96, image.naturalHeight || 96);
  const probeCtx = probe.getContext('2d', { willReadFrequently: true });
  if (!probeCtx) throw new Error('Canvas preview unavailable');
  probeCtx.drawImage(image, 0, 0, probe.width, probe.height);
  const pixels = probeCtx.getImageData(0, 0, probe.width, probe.height).data;
  let transparent = 0;
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i] < 245) transparent++;
  if (transparent <= pixels.length / 4 * 0.015) {
    const isolated = await removeImageBackground(source, { tolerance: 28, feather: 20 });
    image = await load(isolated);
  }
  return image;
}

function colorizeGarment(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement, hex: string) {
  const normalized = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex) ? hex : '#777777';
  const expanded = normalized.length === 4 ? '#' + [...normalized.slice(1)].map((v) => v + v).join('') : normalized;
  const red = parseInt(expanded.slice(1, 3), 16), green = parseInt(expanded.slice(3, 5), 16), blue = parseInt(expanded.slice(5, 7), 16);
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = frame.data;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 8) continue;
    const luminance = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    const shade = 0.16 + 0.84 * luminance;
    data[i] = Math.round(red * shade);
    data[i + 1] = Math.round(green * shade);
    data[i + 2] = Math.round(blue * shade);
  }
  ctx.putImageData(frame, 0, 0);
}

async function makeSpkMockup(item: CartItem, side: SpkView): Promise<string | null> {
  const exactPreview = item.previewSnapshots?.[side];
  if (exactPreview) return exactPreview;
  const source = side === 'front' ? item.image : side === 'back' ? (item.backImage || item.image) : (item.sleeveImage || '');
  if (!source) return null;
  try {
    const image = await loadIsolatedMockup(source);
    const canvas = document.createElement('canvas');
    canvas.width = 1000; canvas.height = 1050;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Match the 4:4.2 studio canvas, including the 12px inset used by object-contain p-3.
    const insetX = 30, insetY = 30, availableW = canvas.width - insetX * 2, availableH = canvas.height - insetY * 2;
    const fit = Math.min(availableW / image.naturalWidth, availableH / image.naturalHeight);
    const drawW = image.naturalWidth * fit, drawH = image.naturalHeight * fit;
    const drawX = (canvas.width - drawW) / 2, drawY = (canvas.height - drawH) / 2;
    ctx.drawImage(image, drawX, drawY, drawW, drawH);

    // Apply the selected garment color only inside the isolated garment alpha, preserving fabric shading.
    colorizeGarment(ctx, canvas, item.colorHex || '#777777');

    const boundsProbe = document.createElement('canvas');
    boundsProbe.width = 128; boundsProbe.height = 128;
    const bctx = boundsProbe.getContext('2d', { willReadFrequently: true });
    if (!bctx) return canvas.toDataURL('image/png');
    bctx.drawImage(canvas, 0, 0, 128, 128);
    const data = bctx.getImageData(0, 0, 128, 128).data;
    let minX = 128, minY = 128, maxX = -1, maxY = -1;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      if (data[(y * 128 + x) * 4 + 3] > 28) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
    }
    if (maxX < minX || maxY < minY) return canvas.toDataURL('image/png');
    const containerAspect = 4 / 4.2, imageAspect = image.naturalWidth / image.naturalHeight;
    const fitWidthPct = Math.min(1, imageAspect / containerAspect) * 100;
    const fitHeightPct = Math.min(1, containerAspect / imageAspect) * 100;
    const leftOffset = (100 - fitWidthPct) / 2, topOffset = (100 - fitHeightPct) / 2;
    const left = leftOffset + (minX / 128) * fitWidthPct, right = leftOffset + ((maxX + 1) / 128) * fitWidthPct;
    const top = topOffset + (minY / 128) * fitHeightPct, bottom = topOffset + ((maxY + 1) / 128) * fitHeightPct;
    const garmentBounds = { centerX: (left + right) / 2, centerY: (top + bottom) / 2, widthPct: right - left };
    const referenceWidth = SPK_GARMENT_WIDTH_CM[item.size] || 50;

    for (const placement of item.customPlacements || []) {
      if (getPlacementView(placement) !== side) continue;
      try {
        const art = new Image(); art.src = placement.artworkDataUrl; await art.decode();
        const baseWidth = Math.min(garmentBounds.widthPct * 0.96, Math.max(2, garmentBounds.widthPct * (placementWidthCm(placement) / referenceWidth)));
        const width = (baseWidth * (placement.scale || 1) / 100) * canvas.width;
        const height = width * art.naturalHeight / art.naturalWidth;
        const centerX = ((garmentBounds.centerX + (placement.xOffset || 0)) / 100) * canvas.width;
        const centerY = ((garmentBounds.centerY + (placement.yOffset || 0)) / 100) * canvas.height;
        ctx.save(); ctx.translate(centerX, centerY); ctx.rotate((placement.rotation || 0) * Math.PI / 180);
        ctx.drawImage(art, -width / 2, -height / 2, width, height); ctx.restore();
      } catch (error) { console.warn('SPK artwork layer could not be rendered:', placement.artworkName, error); }
    }
    return canvas.toDataURL('image/png');
  } catch (error) {
    console.error('SPK mockup generation failed:', side, error);
    return null;
  }
}
async function normalizeReferenceImageToPng(dataUrl: string): Promise<string> {
  const image = new Image();
  image.src = dataUrl;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Tidak dapat menyiapkan gambar referensi jersey untuk SPK.');
  ctx.drawImage(image, 0, 0);
  return canvas.toDataURL('image/png');
}
function downloadGeneratedFile(file: File) {
  const url = URL.createObjectURL(file), link = document.createElement('a');
  link.href = url; link.download = file.name; link.style.display = 'none';
  document.body.appendChild(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
async function renderPanchangTitlePng(text: string, color = '#0a0a0a'): Promise<string | null> {
  try {
    await document.fonts.load('800 120px "Panchang"');
    const canvas = document.createElement('canvas');
    const measure = canvas.getContext('2d');
    if (!measure) return null;
    measure.font = '800 120px "Panchang"';
    const width = Math.ceil(measure.measureText(text).width + 32);
    canvas.width = Math.max(320, width);
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '800 120px "Panchang"';
    ctx.fillStyle = color;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, 12, 124);
    return canvas.toDataURL('image/png');
  } catch (error) {
    console.warn('Panchang font unavailable while generating SPK title:', error);
    return null;
  }
}

async function buildCustomerSpkPdf(order: Order): Promise<File> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const W = 210, m = 10, R = 200, items = order.items || [];
  const first = items[0], qty = items.reduce((sum, item) => sum + item.quantity, 0);
  const sizes = items.map((item) => item.size + ':' + item.quantity).join(', ');
  const colors = Array.from(new Set(items.map((item) => item.jerseyReferenceName ? 'Sesuai referensi jersey' : item.colorName))).join(', ');
  const materials = Array.from(new Set(items.map((item) => item.fabricName || '-'))).join(', ');
  const models = Array.from(new Set(items.map((item) => item.customModel || item.name))).join(', ');
  const date = new Date(order.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
  const money = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);
  doc.setDrawColor(20,20,20); doc.setLineWidth(1.1); doc.rect(1.5,1.5,207,294);
  doc.setTextColor(10,10,10);
  const projectTitle = await renderPanchangTitlePng('SNDKL PROJECT');
  if (projectTitle) doc.addImage(projectTitle,'PNG',55,7,100,12.5);
  else { doc.setFont('helvetica','bold'); doc.setFontSize(22); doc.text('SNDKL PROJECT',W/2,17,{align:'center'}); }
  doc.setFont('helvetica','normal'); doc.setFontSize(8.2);
  doc.text('DESIGN & PRODUCTIONS',W/2,23,{align:'center'});
  doc.setLineWidth(0.45); doc.rect(m,29,190,34);
  const colW=190/3,rowH=34/3;
  for(let i=1;i<3;i++) doc.line(m+colW*i,29,m+colW*i,63);
  for(let i=1;i<3;i++) doc.line(m,29+rowH*i,R,29+rowH*i);
  const cells=[
    [['NAMA',order.customerName||'CUSTOMER'],['COLOR',colors||'-'],['SIZE',sizes||'-']],
    [['MODEL',models],['DESIGNER','SANDIKALE'],['SABLON',items.some((item) => item.jerseyReferenceImage) ? 'JERSEY CUSTOM' : 'DTF']],
    [['MATERIAL',materials],['DATE',date],['QTY',qty+' PCS']]
  ];
  cells.forEach((row,ri)=>row.forEach((cell,ci)=>{
    const x=m+ci*colW+2,y=29+ri*rowH+4;
    doc.setFont('helvetica','bold');doc.setFontSize(7.8);doc.text(cell[0],x,y);
    doc.setFont('helvetica','normal');doc.setFontSize(7.3);
    doc.text(doc.splitTextToSize(String(cell[1]||'-'),colW-17).slice(0,2),x+17,y);
  }));
  const imgY=67,imgH=118,imgW=87;
  const firstHasJerseyReference=Boolean(first?.jerseyReferenceImage);
  // For Jersey, the customer-uploaded reference is the actual design source.
  // Never substitute the catalog garment mockup in the SPK design panel.
  const jerseyReferencePng=firstHasJerseyReference
    ? await normalizeReferenceImageToPng(first!.jerseyReferenceImage!)
    : null;
  const front=first && !firstHasJerseyReference ? await makeSpkMockup(first,'front') : null;
  const back=first && !firstHasJerseyReference ? await makeSpkMockup(first,'back') : null;
  // Sleeve detail is only relevant when the customer actually added a sleeve print.
  // Find the item carrying that placement so its own sleeve mockup/artwork is used.
  const sleeveItem=items.find(item=>(item.customPlacements||[]).some(placement=>getPlacementView(placement)==='sleeve'));
  const hasSleeveDesign=Boolean(sleeveItem);
  const sleeve=sleeveItem?await makeSpkMockup(sleeveItem,'sleeve'):null;
  doc.setDrawColor(225,225,225);doc.setLineWidth(0.2);
  const renderView=(data:string|null,x:number,y:number,w:number,h:number,label:string)=>{
    doc.rect(x,y,w,h);
    doc.setFont('helvetica','bold');doc.setFontSize(7.5);doc.setTextColor(65,65,65);
    doc.text(label,x+w/2,y+4,{align:'center'});
    if(data){
      const ratio=1000/1050,fitW=Math.min(w-4,(h-8)*ratio),fitH=fitW/ratio;
      doc.addImage(data,'PNG',x+(w-fitW)/2,y+6+(h-8-fitH)/2,fitW,fitH,undefined,'FAST');
    } else {
      doc.setFont('helvetica','normal');doc.setFontSize(6);
      doc.text(label==='DETAIL LENGAN'?'Foto lengan belum tersedia':'Mockup tidak tersedia',x+w/2,y+h/2,{align:'center'});
    }
  };
  if (jerseyReferencePng) {
    const x=14, y=imgY, w=182, h=imgH;
    doc.rect(x,y,w,h);
    doc.setFont('helvetica','bold');doc.setFontSize(7.5);doc.setTextColor(65,65,65);
    doc.text('REFERENSI DESAIN JERSEY CUSTOMER',x+w/2,y+4,{align:'center'});
    const props=doc.getImageProperties(jerseyReferencePng);
    const ratio=props.width/props.height;
    const fitW=Math.min(w-8,(h-10)*ratio),fitH=fitW/ratio;
    doc.addImage(jerseyReferencePng,'PNG',x+(w-fitW)/2,y+6+(h-8-fitH)/2,fitW,fitH,undefined,'FAST');
  } else {
    renderView(front,14,imgY,imgW,imgH,'TAMPAK DEPAN');
    renderView(back,109,imgY,imgW,imgH,'TAMPAK BELAKANG');
  }
  if(hasSleeveDesign) renderView(sleeve,61,191,87,61,'DETAIL LENGAN');

  // Move the production notes upward when no sleeve-print panel is needed.
  const notesY=hasSleeveDesign?258:205;
  doc.setDrawColor(20,20,20);doc.setLineWidth(0.35);doc.line(m,notesY,R,notesY);
  const hasJerseyReference=items.some((item)=>Boolean(item.jerseyReferenceImage));
  doc.setFont('helvetica','bold');doc.setFontSize(8.2);
  doc.text(hasJerseyReference?'KETERANGAN DESAIN JERSEY':'KETERANGAN SABLON',m,notesY+5);
  doc.text('CATATAN PRODUKSI',105,notesY+5);

  // Keep every instruction as its own paragraph/line so the SPK is easy to scan.
  const wrapSpkNotes=(paragraphs:string[],width:number)=>{
    const result:string[]=[];
    paragraphs.filter(Boolean).forEach((paragraph)=>{
      const wrapped=doc.splitTextToSize(paragraph,width) as string[];
      result.push(...wrapped);
    });
    return result;
  };
  const printLines=items.flatMap((item,index)=>(item.customPlacements||[]).map((placement,pi)=>
    (index+1)+'.'+(pi+1)+' '+placement.zoneLabel+' — '+placementWidthCm(placement)+' cm — '+placement.artworkName
  ));
  const designParagraphs=hasJerseyReference
    ? [
        'File referensi: '+items.filter((item)=>item.jerseyReferenceImage).map((item)=>item.jerseyReferenceName||'terlampir').join(', '),
        'Warna: mengikuti gambar referensi customer.',
        'Motif, panel, dan detail: mengikuti gambar referensi customer.'
      ]
    : (printLines.length?printLines:['Desain DTF mengikuti file lampiran customer.']);
  const productionParagraphs=hasJerseyReference
    ? [
        '1. Produksi mengikuti gambar referensi yang dilampirkan.',
        '2. Konfirmasi bahan dan detail akhir kepada customer.',
        '3. Nomor SPK: '+(order.spkNumber||order.id),
        '4. Penerima: Admin SANDIKALE.',
        '5. Estimasi: konfirmasi admin melalui WhatsApp.'
      ]
    : [
        '1. Press: 160°C selama 15 detik.',
        '2. Kupas: kondisi dingin (Cold Peel).',
        '3. Finishing: packing plastik klip.',
        '4. Nomor SPK: '+(order.spkNumber||order.id),
        '5. Penerima: Admin SANDIKALE.',
        '6. Estimasi: konfirmasi admin melalui WhatsApp.'
      ];
  doc.setFont('helvetica','normal');doc.setFontSize(7.0);
  const designText=wrapSpkNotes(designParagraphs,88);
  const productionText=wrapSpkNotes(productionParagraphs,88);
  doc.text(designText,m,notesY+10,{lineHeightFactor:1.3});
  doc.text(productionText,105,notesY+10,{lineHeightFactor:1.3});
  doc.setDrawColor(170,170,170);doc.setLineWidth(0.25);doc.line(m,283,R,283);
  doc.setFont('helvetica','normal');doc.setFontSize(8);
  const instagramIcon=await svgIconToPngDataUrl(instagramIconSvg),whatsappIcon=await svgIconToPngDataUrl(whatsappIconSvg);
  if(instagramIcon)doc.addImage(instagramIcon,'PNG',65,285,4.5,4.5);doc.text('@_sandikale',71,288.5);
  if(whatsappIcon)doc.addImage(whatsappIcon,'PNG',119,285,4.5,4.5);doc.text('+62 822-6641-2844',125,288.5);
  doc.link(65,285,34,5,{url:'https://instagram.com/_sandikale'});
  doc.link(119,285,76,5,{url:'https://wa.me/6282266412844'});
  return new File([doc.output('blob')],safeFileName((order.spkNumber||order.id)+'-SPK.pdf'),{type:'application/pdf'});
}
export function CartCheckoutDrawer({
  open,
  onClose,
  items,
  paymentMethods,
  adminWhatsapp,
  user,
  isOnline,
  onUpdateQty,
  onRemoveItem,
  onCreateOrder,
  onTrackNewOrder,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'payment'>('cart');
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingCourier, setShippingCourier] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId | ''>('');
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [paymentProofFile, setPaymentProofFile] = useState<File | null>(null);

  useEffect(() => {
    if (paymentMethod && !paymentMethods.some((p) => p.id === paymentMethod)) {
      setPaymentMethod('');
    }
  }, [paymentMethods, paymentMethod]);

  if (!open) return null;

  const selectedPayment = paymentMethod
    ? paymentMethods.find((p) => p.id === paymentMethod) || null
    : null;

  const subtotal = items.reduce((acc, i) => acc + i.unitPrice * i.quantity, 0);
  const shippingCost = 0;
  const total = subtotal + shippingCost;
  const isPickup = shippingCourier === 'Ambil Sendiri di Store';
  const canSubmitCheckout = Boolean(shippingCourier && selectedPayment && (isPickup || (shippingCity.trim() && shippingAddress.trim())));

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!isOnline) {
      setErrorMsg('Anda sedang offline. Keranjang tetap tersimpan aman dan siap checkout saat terhubung internet.');
      return;
    }
    if (!selectedPayment || !shippingCourier) {
      setErrorMsg('Pilih metode pengambilan/pengiriman dan metode pembayaran terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    try {
      const order = await onCreateOrder({
        customerName: customerName || user?.name || 'Pelanggan',
        customerEmail: customerEmail || user?.email || 'pelanggan@sandikale.id',
        customerPhone: customerPhone || user?.phone || '081200000000',
        shippingAddress: isPickup ? 'Ambil sendiri di Store SANDIKALE' : shippingAddress,
        shippingCity: isPickup ? 'Ambil di Store' : shippingCity,
        shippingCourier,
        items,
        paymentMethod: selectedPayment.id,
        paymentLabel: selectedPayment.label,
      });
      if (order) {
        setCreatedOrder(order);
        // Mobile browsers often block delayed automatic downloads after async checkout.
        // Keep the generated SPK available through the explicit user-gesture button below.
        const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        if (!isMobileDevice) {
          try {
            const spkFile = await buildCustomerSpkPdf(order);
            downloadGeneratedFile(spkFile);
          } catch (pdfError) {
            console.error('Automatic SPK download failed:', pdfError);
            setErrorMsg('Pesanan berhasil dibuat. Gunakan tombol Buka / Unduh SPK PDF di halaman konfirmasi.');
          }
        }
        setStep('payment');
      } else {
        setErrorMsg('Pesanan ditolak. Pastikan metode pembayaran dan pengiriman masih aktif.');
      }
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Gagal memproses pesanan. Periksa koneksi Anda.');
    } finally {
      setSubmitting(false);
    }
  };


  const resetAndClose = () => {
    if (createdOrder) {
      setStep('cart');
      setCreatedOrder(null);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-end" role="dialog" aria-modal="true" aria-label="Tas Belanja">
      <div className="w-full max-w-md h-full bg-white dark:bg-[#121212] text-[#080808] dark:text-white border-l border-black/10 dark:border-white/10 flex flex-col">
        <div className="h-14 px-5 border-b border-black/10 dark:border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 font-display text-xl font-bold uppercase tracking-wide">
            <ShoppingCart className="w-4 h-4 text-[#7A1F2B]" />
            <span>
              {step === 'cart' ? `Tas Belanja (${items.length})` : step === 'checkout' ? 'Pengiriman & Checkout' : 'Kirim Desain & Konfirmasi'}
            </span>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Tutup tas belanja"
            className="w-9 h-9 rounded-md flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="py-20 text-center space-y-2 text-neutral-500">
                  <ShoppingBag className="w-8 h-8 mx-auto opacity-40" />
                  <p className="text-sm font-medium">Tas belanja Anda masih kosong.</p>
                  <p className="text-xs">Pilih produk streetwear atau buat desain sablon DTF kustom Anda.</p>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-lg bg-neutral-50 dark:bg-[#181818] border border-black/10 dark:border-white/10 flex gap-3"
                  >
                    <img
                      src={item.jerseyReferenceImage || item.customPlacements?.[0]?.artworkDataUrl || item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-md object-cover bg-neutral-900 shrink-0"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-bold truncate">{item.name}</h4>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label="Hapus item"
                          className="text-neutral-400 hover:text-red-500 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {item.jerseyReferenceImage ? 'Sesuai referensi jersey' : item.colorName} · Size {item.size}
                        {item.fabricName ? ` · ${item.fabricName}` : ''}
                      </div>
                      {item.jerseyReferenceImage ? (
                        <div className="text-[11px] text-[#7A1F2B]">Referensi jersey: {item.jerseyReferenceName || 'File terlampir'}</div>
                      ) : (item.customPlacements?.length || 0) > 0 ? (
                        <div className="text-[11px] text-[#7A1F2B]">DTF {item.customPlacements!.length} posisi ({item.customPlacements!.map((p) => p.zoneLabel).join(', ')})</div>
                      ) : null}
                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center border border-black/15 dark:border-white/15 rounded h-7">
                          <button type="button" onClick={() => onUpdateQty(item.id, -1)} className="w-6 h-full text-xs cursor-pointer">
                            -
                          </button>
                          <span className="w-7 text-center text-xs font-mono-tabular">{item.quantity}</span>
                          <button type="button" onClick={() => onUpdateQty(item.id, 1)} className="w-6 h-full text-xs cursor-pointer">
                            +
                          </button>
                        </div>
                        <span className="text-xs font-mono-tabular font-bold">
                          {formatRupiah(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              <p className="text-[11px] text-neutral-500">Isi data singkat, pilih pengambilan, lalu buat pesanan.</p>
              {errorMsg && (
                <div className="p-3 rounded-md bg-red-500/10 border border-red-500/30 text-xs text-red-500">
                  {errorMsg}
                </div>
              )}
              <div className="space-y-2.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Data Penerima</div>
                <input
                  type="text"
                  required
                  placeholder="Nama Lengkap"
                  value={customerName || user?.name || ''}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full h-10 px-3 rounded-md text-xs bg-neutral-50 dark:bg-[#181818] border border-black/15 dark:border-white/15"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="email"
                    required
                    placeholder="Email (notifikasi)"
                    value={customerEmail || user?.email || ''}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="h-10 px-3 rounded-md text-xs bg-neutral-50 dark:bg-[#181818] border border-black/15 dark:border-white/15"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="No. WhatsApp / HP"
                    value={customerPhone || user?.phone || ''}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="h-10 px-3 rounded-md text-xs bg-neutral-50 dark:bg-[#181818] border border-black/15 dark:border-white/15"
                  />
                </div>
                {shippingCourier === 'Diantar Kurir' && <>
                  <textarea required rows={2} placeholder="Alamat lengkap tujuan pengantaran" value={shippingAddress} onChange={(e) => setShippingAddress(e.target.value)} className="w-full p-3 rounded-md text-xs bg-neutral-50 dark:bg-[#181818] border border-black/15 dark:border-white/15" />
                  <input type="text" required placeholder="Kecamatan / Kota / Kabupaten" value={shippingCity} onChange={(e) => setShippingCity(e.target.value)} className="w-full h-10 px-3 rounded-md text-xs bg-neutral-50 dark:bg-[#181818] border border-black/15 dark:border-white/15" />
                </>}
              </div>

              <div className="space-y-2 pt-2 border-t border-black/10 dark:border-white/10">
                <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5"><Truck className="w-3.5 h-3.5 text-[#7A1F2B]" /><span>Metode Pengambilan / Pengiriman</span></div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[{value:'Ambil Sendiri di Store',detail:'Pesanan diambil langsung di SANDIKALE.'},{value:'Diantar Kurir',detail:'Biaya dan waktu antar dibahas melalui WhatsApp.'}].map((option) => <label key={option.value} className={`p-3 rounded-lg border cursor-pointer ${shippingCourier===option.value?'border-[#7A1F2B] bg-[#7A1F2B]/10':'border-black/10 dark:border-white/10'}`}>
                    <span className="flex items-center gap-2 text-xs font-semibold"><input type="radio" name="shippingMethod" checked={shippingCourier===option.value} onChange={()=>setShippingCourier(option.value)} className="accent-[#7A1F2B]" />{option.value}</span>
                    <span className="block pl-5 pt-1 text-[11px] text-neutral-500">{option.detail}</span>
                  </label>)}
                </div>
                {isPickup && <p className="text-[11px] text-neutral-500">Lokasi dan waktu pengambilan akan dikonfirmasi admin melalui WhatsApp.</p>}
              </div>

              {/* Admin-permitted Payment Methods ONLY */}
              <div className="space-y-2 pt-2 border-t border-black/10 dark:border-white/10">
                <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                  <CreditCard className="w-3.5 h-3.5 text-[#7A1F2B]" />
                  <span>Metode Pembayaran (Diizinkan Admin)</span>
                </div>
                {paymentMethods.length === 0 ? (
                  <div className="p-3 rounded-md border border-dashed border-amber-500/40 bg-amber-500/5 text-xs flex items-start gap-2 text-amber-700 dark:text-amber-300">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>Belum ada metode pembayaran yang diaktifkan oleh Admin.</span>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {paymentMethods.map((opt) => (
                      <label
                        key={opt.id}
                        className={`flex items-center justify-between p-2.5 rounded-md border text-xs cursor-pointer ${
                          paymentMethod === opt.id
                            ? 'border-[#7A1F2B] bg-[#7A1F2B]/10 font-semibold'
                            : 'border-black/10 dark:border-white/10'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="paymentMethod"
                            checked={paymentMethod === opt.id}
                            onChange={() => setPaymentMethod(opt.id)}
                            className="accent-[#7A1F2B]"
                          />
                          {opt.label}
                        </span>
                        <span className="text-[10px] text-neutral-400">{opt.group}</span>
                      </label>
                    ))}
                    {selectedPayment && (selectedPayment.accountName || selectedPayment.accountNumber || selectedPayment.instructions || selectedPayment.qrImageUrl) && (
                      <div className="rounded-lg border border-[#7A1F2B]/25 bg-[#7A1F2B]/5 p-3 text-xs space-y-1.5">
                        <div className="font-semibold">{selectedPayment.label}</div>
                        {selectedPayment.accountName && <div>Atas nama: <b>{selectedPayment.accountName}</b></div>}
                        {selectedPayment.accountNumber && <div>Nomor rekening / tujuan: <b className="select-all">{selectedPayment.accountNumber}</b></div>}
                        {selectedPayment.instructions && <p className="text-neutral-500 whitespace-pre-line">{selectedPayment.instructions}</p>}{selectedPayment.qrImageUrl && <div className="pt-2"><p className="font-semibold mb-2">Scan QRIS untuk membayar</p><img src={selectedPayment.qrImageUrl} alt={'Kode QRIS '+selectedPayment.label} loading="lazy" decoding="async" className="w-56 max-w-full rounded-lg bg-white p-2 object-contain"/></div>}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </form>
          )}

          {step === 'payment' && createdOrder && (() => {
            const cleanWa=normalizeWhatsAppNumber(adminWhatsapp);
            const isManualPayment=/manual|konfirmasi admin/i.test(createdOrder.paymentLabel);
            const needsPaymentProof=!isManualPayment&&/(qris|bank|transfer|va|virtual account)/i.test(createdOrder.paymentLabel+' '+createdOrder.paymentMethod);
            const waMessage = [
              'Nama: '+(createdOrder.customerName||'Pelanggan'),
              'Nomor SPK: '+(createdOrder.spkNumber||createdOrder.id),
              'No Order: '+createdOrder.id,
              'Metode Pembayaran: '+(createdOrder.paymentLabel||createdOrder.paymentMethod)
            ].join('\n');
            const whatsappUrl='https://wa.me/'+cleanWa+'?text='+encodeURIComponent(waMessage);
            const shareOrderFiles=async()=>{
              // Open WhatsApp synchronously inside the click gesture; browsers may block
              // popups opened only after asynchronous PDF generation has completed.
              const chatWindow=window.open(whatsappUrl,'_blank','noopener,noreferrer');
              if(!chatWindow){
                setErrorMsg('Pop-up WhatsApp diblokir browser. Izinkan pop-up untuk website ini, lalu tekan tombol WhatsApp Admin lagi.');
                return;
              }
              try{
                const spk=await buildCustomerSpkPdf(createdOrder),designFiles:File[]=[];
                const placements=createdOrder.items.flatMap(item=>(item.customPlacements||[]).map(placement=>({placement})));
                for(const [index,entry] of placements.entries()){
                  const source=entry.placement.originalDataUrl||entry.placement.artworkDataUrl;
                  if(source)designFiles.push(await dataUrlToFile(source,safeFileName(entry.placement.artworkName||('desain-'+(index+1)+'.png'))));
                }
                const jerseyReferenceFiles: File[]=[];
                for (const [index,item] of createdOrder.items.entries()) if(item.jerseyReferenceImage) jerseyReferenceFiles.push(await dataUrlToFile(item.jerseyReferenceImage,safeFileName(item.jerseyReferenceName||('referensi-jersey-'+(index+1)+'.png'))));
                const files=[spk,...designFiles,...jerseyReferenceFiles,...(paymentProofFile?[paymentProofFile]:[])];
                files.forEach((file,index)=>window.setTimeout(()=>downloadGeneratedFile(file),index*450));
                setErrorMsg(needsPaymentProof&&!paymentProofFile
                  ?'Chat WhatsApp sudah dibuka. SPK dan desain diunduh; jika sudah transfer, lampirkan bukti pembayaran sebelum mengirim pesan.'
                  :'Chat WhatsApp sudah dibuka. Lampirkan SPK dan file desain yang diunduh, lalu tekan Kirim.');
              }catch(error){
                console.error('WhatsApp order handoff preparation failed:',error);
                setErrorMsg('Chat WhatsApp sudah dibuka, tetapi file belum berhasil disiapkan. Gunakan tombol Unduh SPK PDF dan lampirkan desain secara manual.');
              }
            };

            return (
              <div className="space-y-4">
                <button type="button" onClick={async () => {
                  const previewWindow = window.open('about:blank', '_blank');
                  if (previewWindow) { previewWindow.document.write('<!doctype html><title>Menyiapkan SPK</title><body style="font:16px Arial;padding:24px">Menyiapkan SPK SANDIKALE…</body>'); previewWindow.document.close(); }
                  try {
                    const spkFile = await buildCustomerSpkPdf(createdOrder);
                    const fileUrl = URL.createObjectURL(spkFile);
                    if (previewWindow) { previewWindow.location.href = fileUrl; window.setTimeout(() => URL.revokeObjectURL(fileUrl), 120000); }
                    else { downloadGeneratedFile(spkFile); }
                  } catch (error) {
                    previewWindow?.close();
                    console.error('SPK PDF generation failed:', error);
                    setErrorMsg('SPK belum dapat dibuat. Periksa koneksi lalu coba lagi.');
                  }
                }} className="w-full min-h-11 rounded-md bg-[#7A1F2B] text-white text-xs font-semibold uppercase tracking-wider px-3 py-2">Buka / Unduh SPK PDF (A4)</button>
                <div className="p-4 rounded-xl bg-neutral-100 dark:bg-[#181818] border border-black/10 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-500">Nomor Pesanan</span>
                    <span className="font-mono-tabular font-bold">{createdOrder.id}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-500">Kode Tracking</span>
                    <span className="font-mono-tabular">{createdOrder.paymentReference}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-500">Pengambilan / Pengiriman</span>
                    <span>{createdOrder.shippingCourier} · {createdOrder.paymentLabel}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm font-bold pt-2 border-t border-black/10 dark:border-white/10">
                    <span>Total produk</span>
                    <span className="font-mono-tabular text-[#7A1F2B]">{formatRupiah(createdOrder.total)}</span>
                  </div>
                </div>

                {selectedPayment && (selectedPayment.accountName || selectedPayment.accountNumber || selectedPayment.instructions) && <div className="p-4 rounded-xl border border-[#7A1F2B]/25 bg-[#7A1F2B]/5 space-y-1.5 text-xs">
                  <div className="font-bold">{selectedPayment.label}</div>
                  {selectedPayment.accountName && <div>Atas nama: <b>{selectedPayment.accountName}</b></div>}
                  {selectedPayment.accountNumber && <div>Nomor rekening / tujuan: <b className="select-all">{selectedPayment.accountNumber}</b></div>}
                  {selectedPayment.instructions && <p className="whitespace-pre-line text-neutral-500">{selectedPayment.instructions}</p>}
                </div>}

                {/* Customer order handoff: SPK, design files and optional payment proof */}
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/35 space-y-3">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-bold text-sm">
                    <MessageCircle className="w-5 h-5 shrink-0" />
                    <span>Kirim SPK & Desain ke Admin</span>
                  </div>
                  <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                    File SPK dan desain akan diunduh, lalu chat WhatsApp Admin SANDIKALE dibuka otomatis. Lampirkan file yang diunduh dan tekan Kirim. {needsPaymentProof ? 'Bukti transfer/QRIS juga harus dilampirkan.' : 'Pembayaran dikonfirmasi langsung dengan admin.'}
                  </p>
                  {needsPaymentProof && <label className="block space-y-1 text-xs text-neutral-600 dark:text-neutral-300">Bukti pembayaran <input type="file" accept="image/*,application/pdf" onChange={(event) => setPaymentProofFile(event.target.files?.[0] || null)} className="block w-full text-xs file:mr-3 file:rounded-md file:border-0 file:bg-neutral-200 file:px-3 file:py-2 dark:file:bg-neutral-700" />{paymentProofFile && <span className="block text-emerald-600">{paymentProofFile.name}</span>}</label>}
                  <button
                    type="button"
                    onClick={() => void shareOrderFiles()}
                    className="w-full h-11 px-4 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Buka Chat Admin & Siapkan SPK + Desain</span>
                  </button>
                </div>

                {createdOrder.paymentStatus === 'paid' ? (
                  <div className="p-4 rounded-xl bg-neutral-100 dark:bg-[#181818] border border-emerald-500/30 space-y-3">
                    <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Pembayaran Terverifikasi</span>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                      Pesanan tersimpan dan menunggu verifikasi pembayaran manual oleh admin. Status: <strong>{createdOrder.stage}</strong>.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const oid = createdOrder.trackingNumber;
                        setStep('cart');
                        setCreatedOrder(null);
                        onClose();
                        onTrackNewOrder(oid);
                      }}
                      className="w-full h-10 rounded-md bg-[#080808] dark:bg-white text-white dark:text-[#080808] text-xs font-semibold uppercase tracking-wider cursor-pointer"
                    >
                      Lihat Status Pesanan
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-2 border-t border-black/10 dark:border-white/10">
                    <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 text-xs flex items-center gap-2 text-neutral-600 dark:text-neutral-300">
                      <ShieldCheck className="w-4 h-4 text-[#7A1F2B] shrink-0" />
                      <span>Menunggu verifikasi pembayaran manual. Pesanan belum lunas sampai admin mengonfirmasi.</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {step !== 'payment' && items.length > 0 && (
          <div className="p-5 border-t border-black/10 dark:border-white/10 bg-white dark:bg-[#121212] space-y-3 shrink-0">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-neutral-500">
                <span>Subtotal</span>
                <span className="font-mono-tabular">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-neutral-500">
                <span className="flex items-center gap-1"><Truck className="w-3.5 h-3.5" /> {shippingCourier === 'Ambil Sendiri di Store' ? 'Pengambilan' : 'Pengiriman'}</span><span className="font-mono-tabular text-[11px]">{shippingCourier === 'Ambil Sendiri di Store' ? 'Ambil di Store · Rp0' : 'Konfirmasi via WhatsApp'}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-black/10 dark:border-white/10">
                <span>Total</span>
                <span className="font-mono-tabular text-[#7A1F2B]">{formatRupiah(total)}</span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full h-11 rounded-md bg-[#7A1F2B] hover:bg-[#641923] text-white text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer"
              >
                Lanjut ke Checkout
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="h-11 px-4 rounded-md border border-black/15 dark:border-white/15 text-xs font-semibold cursor-pointer"
                >
                  Kembali
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting || !canSubmitCheckout}
                  className="flex-1 h-11 rounded-md bg-[#7A1F2B] hover:bg-[#e04400] text-white text-xs font-bold uppercase tracking-widest transition-colors cursor-pointer disabled:opacity-45"
                >
                  {submitting ? 'Memproses...' : 'Buat Pesanan'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
