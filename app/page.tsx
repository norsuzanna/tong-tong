'use client';

import { useRef, useState } from 'react';
import { Plus, Trash2, Users, UtensilsCrossed, Languages, Download, Motorbike, ScanLine, ReceiptText } from 'lucide-react';

type OrderType = 'dine-in' | 'delivery';
type Language = 'ms' | 'en';

const roundToNearestFiveSen = (amount: number) => Math.round(amount * 20) / 20;

interface FoodItem {
  id: string;
  name: string;
  price: number;
}

interface Person {
  id: string;
  name: string;
  items: FoodItem[];
}

interface SharedItem extends FoodItem {
  id: string;
}

interface ReceiptDraftItem {
  id: string;
  name: string;
  price: string;
  assignedTo: string;
}

interface TaxConfig {
  serviceCharge: {
    enabled: boolean;
    percentage: number;
  };
  serviceTax: {
    enabled: boolean;
    percentage: number;
  };
  deliveryFee: {
    enabled: boolean;
    amount: number;
  };
  processingCharge: {
    enabled: boolean;
    amount: number;
  };
  packagingCharge: {
    enabled: boolean;
    amount: number;
  };
  taxVat: {
    enabled: boolean;
    percentage: number;
  };
  discount: {
    enabled: boolean;
    amount: number;
  };
}

const parseReceiptAmount = (amount: string) => {
  const normalized = amount.replace(/\s/g, '');

  if (normalized.includes('.')) {
    return Number(normalized.replace(/,/g, ''));
  }
  if (/,(\d{2})$/.test(normalized)) {
    return Number(normalized.replace(',', '.'));
  }
  if (/^\d{1,3}(?:,\d{3})+$/.test(normalized)) {
    return Number(normalized.replace(/,/g, ''));
  }

  const digits = normalized.replace(/\D/g, '');
  const value = Number(digits);
  return digits.length >= 3 ? value / 100 : value;
};

const parseReceiptItems = (text: string): ReceiptDraftItem[] => {
  const excludedLabels = /^(?:sub[\s-]*total|grand[\s-]*total|total|tax|sst|service\s+(?:charge|tax)|vat|rounding|discount|cash|change|payment|amount\s+paid|balance|visa|master\s*card|card|jumlah|cukai|caj(?:\s+servis|\s+perkhidmatan)?|diskaun|tunai|baki|bayaran)\b/i;

  return text.split(/\r?\n/).flatMap((line, index) => {
    const trimmedLine = line.trim();
    const quantityMatch = trimmedLine.match(/^(\d+)\s+(.+)$/);
    const quantity = quantityMatch ? Number(quantityMatch[1]) : 1;
    let description = quantityMatch ? quantityMatch[2] : trimmedLine;
    const amountMatch = description.match(/\s+(\d[\d,.]*)\s*$/);
    const amountText = amountMatch?.[1];

    if (!quantityMatch && (!amountText || !/[.,]\d{2}$/.test(amountText))) return [];

    if (amountMatch) {
      description = description.slice(0, amountMatch.index).trim();
    }

    const unitPriceMatch = description.match(/\(?\s*(\d[\d,.]*)\s*\/\s*[a-z€]*\s*\)?/i);
    const unitPrice = unitPriceMatch ? parseReceiptAmount(unitPriceMatch[1]) : undefined;
    const name = description
      .replace(/\(\s*[\d.,:]+\s*\/[^)]*(?:\)|$)/gi, '')
      .replace(/\(?\s*\d[\d,.]*\s*\/\s*[a-z€]*\s*\)?/gi, '')
      .replace(/^\d+\s+/, '')
      .replace(/[\s([{|/]+$/, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!name || excludedLabels.test(name)) return [];

    let price = amountText ? parseReceiptAmount(amountText) : undefined;
    if (unitPrice !== undefined && quantity > 1 && (price === undefined || Math.abs(price - unitPrice) < 0.01)) {
      price = unitPrice * quantity;
    } else if (price === undefined && unitPrice !== undefined) {
      price = unitPrice * quantity;
    }

    if (price === undefined || !Number.isFinite(price) || price <= 0) return [];

    return [{
      id: `receipt-${Date.now()}-${index}`,
      name,
      price: price.toFixed(2),
      assignedTo: 'shared',
    }];
  });
};

const translations = {
  ms: {
    title: 'Tong-Tong',
    tagline: 'Kongsi bil dengan mudah.',
    heroEyebrow: 'BIL MAKAN RAMAI, TAK PERLU PENING',
    heroTitle: 'Makanan sedap.',
    heroAccent: 'Bahagi senang.',
    heroDescription: 'Satukan pesanan, kira caj dengan jelas, dan tahu setiap orang perlu bayar berapa.',
    heroProof: 'Caj jelas · Bahagian adil · Siap cepat',
    heroReceiptTitle: 'Satu bil, dikongsi elok.',
    heroReceiptStatus: 'SEDIA',
    heroReceiptFriends: 'Semua orang di meja',
    heroReceiptNote: 'Item sendiri atau kongsi bersama.',
    heroReceiptFooter: 'LEBIH KURANG KIRA, LEBIH BANYAK MAKAN',
    dineIn: 'Makan',
    delivery: 'Grab',
    titleBill: 'Tajuk',
    addPeople: 'Tambah Orang',
    emptyPeople: 'Tambah sekurang-kurangnya seorang untuk mula membahagikan bil.',
    entertitleBill: 'Rembayung/Grab',
    enterName: 'Masukkan nama...',
    add: 'Tambah',
    addItem: 'Tambah Item',
    sharedItems: 'Item Berkongsi',
    foodItem: 'Nama makanan...',
    sharedFoodItem: 'Item berkongsi...',
    scanReceipt: 'Imbas Resit',
    scanningReceipt: 'Sedang mengimbas resit...',
    receiptPrivacy: 'Imej resit diproses pada peranti anda.',
    reviewReceiptItems: 'Semak item yang dikesan',
    receiptItemName: 'Nama item',
    receiptItemPrice: 'Harga item',
    receiptItemAssignment: 'Agihkan kepada',
    sharedAssignment: 'Berkongsi',
    receiptNoItemsFound: 'Tiada item dijumpai. Cuba gambar yang lebih jelas.',
    receiptNoValidItems: 'Masukkan sekurang-kurangnya satu item dengan harga yang sah.',
    receiptScanFailed: 'Resit tidak dapat diimbas. Cuba lagi.',
    assignedPersonMissing: 'Individu yang dipilih tiada lagi. Sila pilih semula.',
    addScannedItems: 'Tambah item',
    cancelReceiptReview: 'Batal',
    removeReceiptItem: 'Buang item',
    personalItems: 'Item Peribadi:',
    sharedItemsSplit: 'Item Berkongsi (dibahagi):',
    subtotal: 'Subjumlah:',
    serviceCharge: 'Caj Servis',
    serviceTax: 'Cukai Perkhidmatan',
    deliveryFee: 'Yuran Penghantaran',
    processingCharge: 'Caj Pemprosesan',
    packagingCharge: 'Caj Pembungkusan',
    taxVat: 'Cukai/VAT',
    discount: 'Diskaun',
    deliveryFeeSplit: 'Yuran Penghantaran (dibahagi):',
    processingChargeSplit: 'Caj Pemprosesan (dibahagi):',
    packagingChargeSplit: 'Caj Pembungkusan (dibahagi):',
    taxVatCharge: 'Cukai/VAT:',
    discountAmount: 'Diskaun:',
    totalToPay: 'Jumlah Bayaran:',
    grandTotal: 'Ringkasan Jumlah Keseluruhan',
    grandTotalLabel: 'Jumlah Keseluruhan:',
    shareButton: 'Kongsi Bil',
    downloadButton: 'Muat Turun Imej',
    billSummary: 'Ringkasan Bil',
    paymentSummary: 'Ringkasan Bayaran',
    billAdjustments: 'Caj & cukai',
  },
  en: {
    title: 'Tong-Tong',
    tagline: 'Split the bill, keep it simple.',
    heroEyebrow: 'GROUP DINNER, MINUS THE MATH',
    heroTitle: 'Good food.',
    heroAccent: 'Fair shares.',
    heroDescription: 'Add the orders, see every charge upfront, and know exactly what everyone owes.',
    heroProof: 'Clear charges · Fair splits · Done in a few taps',
    heroReceiptTitle: 'One bill, shared beautifully.',
    heroReceiptStatus: 'READY',
    heroReceiptFriends: 'Everyone at the table',
    heroReceiptNote: 'Keep your own items or split them together.',
    heroReceiptFooter: 'LESS CALCULATING, MORE CELEBRATING',
    dineIn: 'Dine In',
    delivery: 'Grab',
    titleBill: 'Title Bill',
    addPeople: 'Add People',
    emptyPeople: 'Add at least one person to start splitting your bill.',
    entertitleBill: 'Rembayung/Grab',
    enterName: 'Enter person\'s name...',
    add: 'Add',
    addItem: 'Add Item',
    sharedItems: 'Shared Items',
    foodItem: 'Food item...',
    sharedFoodItem: 'Shared food item...',
    scanReceipt: 'Scan Receipt',
    scanningReceipt: 'Scanning receipt...',
    receiptPrivacy: 'Your receipt image is processed on your device.',
    reviewReceiptItems: 'Review detected items',
    receiptItemName: 'Item name',
    receiptItemPrice: 'Item price',
    receiptItemAssignment: 'Assign to',
    sharedAssignment: 'Shared',
    receiptNoItemsFound: 'No items found. Try a clearer photo.',
    receiptNoValidItems: 'Enter at least one item with a valid price.',
    receiptScanFailed: 'Could not scan the receipt. Please try again.',
    assignedPersonMissing: 'The selected person is no longer available. Please choose another assignment.',
    addScannedItems: 'Add items',
    cancelReceiptReview: 'Cancel',
    removeReceiptItem: 'Remove item',
    personalItems: 'Personal Items:',
    sharedItemsSplit: 'Shared Items (split):',
    subtotal: 'Subtotal:',
    serviceCharge: 'Service Charge',
    serviceTax: 'Service Tax',
    deliveryFee: 'Delivery Fee',
    processingCharge: 'Processing Charge',
    packagingCharge: 'Packaging Charge',
    taxVat: 'Tax/VAT',
    discount: 'Discount',
    deliveryFeeSplit: 'Delivery Fee (split):',
    processingChargeSplit: 'Processing Charge (split):',
    packagingChargeSplit: 'Packaging Charge (split):',
    taxVatCharge: 'Tax/VAT:',
    discountAmount: 'Discount:',
    totalToPay: 'Total to Pay:',
    grandTotal: 'Grand Total Summary',
    grandTotalLabel: 'Grand Total:',
    shareButton: 'Share Bill',
    downloadButton: 'Download Image',
    billSummary: 'Bill Summary',
    paymentSummary: 'Payment Summary',
    billAdjustments: 'Charges & taxes',
  }
};

export default function SplitBillPage() {
  const [orderType, setOrderType] = useState<OrderType>('dine-in');
  const [language, setLanguage] = useState<Language>('ms');
  const [people, setPeople] = useState<Person[]>([]);
  const [sharedItems, setSharedItems] = useState<SharedItem[]>([]);
  const [newPersonName, setNewPersonName] = useState('');
  const [billTitle, setBillTitle] = useState('');
  const [receiptDraftItems, setReceiptDraftItems] = useState<ReceiptDraftItem[]>([]);
  const [isScanningReceipt, setIsScanningReceipt] = useState(false);
  const [receiptScanError, setReceiptScanError] = useState('');
  const receiptInputRef = useRef<HTMLInputElement>(null);
  
  const [taxConfig, setTaxConfig] = useState<TaxConfig>({
    serviceCharge: {
      enabled: true,
      percentage: 10,
    },
    serviceTax: {
      enabled: true,
      percentage: 6,
    },
    deliveryFee: {
      enabled: true,
      amount: 5.0,
    },
    processingCharge: {
      enabled: false,
      amount: 2.0,
    },
    packagingCharge: {
      enabled: false,
      amount: 1.5,
    },
    taxVat: {
      enabled: false,
      percentage: 8,
    },
    discount: {
      enabled: false,
      amount: 0,
    },
  });

  const t = translations[language];

  // Tax and charge calculations
  const SERVICE_CHARGE = orderType === 'dine-in' && taxConfig.serviceCharge.enabled ? taxConfig.serviceCharge.percentage / 100 : 0;
  const SERVICE_TAX = taxConfig.serviceTax.enabled ? taxConfig.serviceTax.percentage / 100 : 0;
  const DELIVERY_FEE = orderType === 'delivery' && taxConfig.deliveryFee.enabled ? taxConfig.deliveryFee.amount : 0;
  const PROCESSING_CHARGE = orderType === 'delivery' && taxConfig.processingCharge.enabled ? taxConfig.processingCharge.amount : 0;
  const PACKAGING_CHARGE = orderType === 'delivery' && taxConfig.packagingCharge.enabled ? taxConfig.packagingCharge.amount : 0;
  const TAX_VAT = orderType === 'delivery' && taxConfig.taxVat.enabled ? taxConfig.taxVat.percentage / 100 : 0;
  const DISCOUNT = taxConfig.discount.enabled ? taxConfig.discount.amount : 0;

  const addPerson = () => {
    if (newPersonName.trim()) {
      setPeople([...people, { id: Date.now().toString(), name: newPersonName, items: [] }]);
      setNewPersonName('');
    }
  };

  const removePerson = (personId: string) => {
    setPeople(people.filter(p => p.id !== personId));
  };

  const addItemToPerson = (personId: string) => {
    setPeople(people.map(p => 
      p.id === personId 
        ? { ...p, items: [...p.items, { id: Date.now().toString(), name: '', price: 0 }] }
        : p
    ));
  };

  const updatePersonItem = (personId: string, itemId: string, field: 'name' | 'price', value: string | number) => {
    setPeople(people.map(p => 
      p.id === personId
        ? {
            ...p,
            items: p.items.map(item =>
              item.id === itemId ? { ...item, [field]: value } : item
            )
          }
        : p
    ));
  };

  const removePersonItem = (personId: string, itemId: string) => {
    setPeople(people.map(p =>
      p.id === personId
        ? { ...p, items: p.items.filter(item => item.id !== itemId) }
        : p
    ));
  };

  const addSharedItem = () => {
    setSharedItems([...sharedItems, { id: Date.now().toString(), name: '', price: 0 }]);
  };

  const updateSharedItem = (itemId: string, field: 'name' | 'price', value: string | number) => {
    setSharedItems(sharedItems.map(item =>
      item.id === itemId ? { ...item, [field]: value } : item
    ));
  };

  const removeSharedItem = (itemId: string) => {
    setSharedItems(sharedItems.filter(item => item.id !== itemId));
  };

  const scanReceipt = async (file: File) => {
    setReceiptScanError('');
    setReceiptDraftItems([]);
    setIsScanningReceipt(true);

    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker(['eng', 'msa']);

      let text: string;
      try {
        const result = await worker.recognize(file);
        text = result.data.text;
      } finally {
        await worker.terminate();
      }

      const items = parseReceiptItems(text);
      if (items.length === 0) {
        setReceiptScanError(t.receiptNoValidItems);
        return;
      }

      setReceiptDraftItems(items);
    } catch (error) {
      setReceiptScanError(
        error instanceof Error
          ? `${t.receiptScanFailed} ${error.message}`
          : t.receiptScanFailed
      );
    } finally {
      setIsScanningReceipt(false);
    }
  };

  const addReceiptItems = () => {
    const items = receiptDraftItems
      .map((item, index) => ({
        id: `scanned-${Date.now()}-${index}`,
        name: item.name.trim(),
        price: Number(item.price),
        assignedTo: item.assignedTo || 'shared',
      }))
      .filter(item => item.name && Number.isFinite(item.price) && item.price > 0);

    if (items.length === 0) {
      setReceiptScanError(t.receiptNoValidItems);
      return;
    }

    const personIds = new Set(people.map(person => person.id));
    if (items.some(item => item.assignedTo !== 'shared' && !personIds.has(item.assignedTo))) {
      setReceiptScanError(t.assignedPersonMissing);
      return;
    }

    const sharedItemsToAdd: SharedItem[] = [];
    const itemsByPerson = new Map<string, FoodItem[]>();

    items.forEach(({ assignedTo, ...item }) => {
      if (assignedTo === 'shared') {
        sharedItemsToAdd.push(item);
        return;
      }

      const personItems = itemsByPerson.get(assignedTo) ?? [];
      personItems.push(item);
      itemsByPerson.set(assignedTo, personItems);
    });

    setSharedItems(currentItems => [...currentItems, ...sharedItemsToAdd]);
    setPeople(currentPeople => currentPeople.map(person => {
      const itemsToAdd = itemsByPerson.get(person.id);
      return itemsToAdd
        ? { ...person, items: [...person.items, ...itemsToAdd] }
        : person;
    }));
    setReceiptDraftItems([]);
    setReceiptScanError('');
  };

  const calculateBill = (person: Person) => {
    const personalTotal = person.items.reduce((sum, item) => sum + item.price, 0);
    const sharedTotal = sharedItems.reduce((sum, item) => sum + item.price, 0);
    const sharedPerPerson = people.length > 0 ? sharedTotal / people.length : 0;
    
    const subtotal = personalTotal + sharedPerPerson;
    const serviceCharge = subtotal * SERVICE_CHARGE;
    const afterServiceCharge = subtotal + serviceCharge;
    const serviceTax = afterServiceCharge * SERVICE_TAX;
    const deliveryShare = DELIVERY_FEE / (people.length || 1);
    const processingShare = PROCESSING_CHARGE / (people.length || 1);
    const packagingShare = PACKAGING_CHARGE / (people.length || 1);
    const taxVatAmount = afterServiceCharge * TAX_VAT;
    const discountShare = DISCOUNT / (people.length || 1);
    const total = afterServiceCharge + (orderType === 'delivery' ? 0 : serviceTax) + deliveryShare + processingShare + packagingShare + taxVatAmount - discountShare;

    return {
      personalTotal,
      sharedPerPerson,
      subtotal,
      serviceCharge,
      serviceTax,
      deliveryShare,
      processingShare,
      packagingShare,
      taxVatAmount,
      discountShare,
      total
    };
  };

  const grandTotal = () => {
    const itemsTotal = people.reduce((sum, person) => 
      sum + person.items.reduce((pSum, item) => pSum + item.price, 0), 0
    );
    const sharedTotal = sharedItems.reduce((sum, item) => sum + item.price, 0);
    const subtotal = itemsTotal + sharedTotal;
    const serviceCharge = subtotal * SERVICE_CHARGE;
    const afterServiceCharge = subtotal + serviceCharge;
    const serviceTax = afterServiceCharge * SERVICE_TAX;
    const taxVatAmount = afterServiceCharge * TAX_VAT;
    const total = afterServiceCharge + (orderType === 'delivery' ? 0 : serviceTax) + DELIVERY_FEE + PROCESSING_CHARGE + PACKAGING_CHARGE + taxVatAmount - DISCOUNT;

    return {
      subtotal,
      serviceCharge,
      serviceTax,
      deliveryFee: DELIVERY_FEE,
      processingCharge: PROCESSING_CHARGE,
      packagingCharge: PACKAGING_CHARGE,
      taxVatAmount,
      discount: DISCOUNT,
      total: roundToNearestFiveSen(total)
    };
  };

  const totals = grandTotal();

  const generateShareImage = async () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Canvas dimensions
    const padding = 40;
    const lineHeight = 45;
    const headerHeight = 100;
    const itemHeight = 60;
    const footerHeight = 80;
    
    const canvasWidth = 600;
    const contentHeight = headerHeight + (people.length * itemHeight) + footerHeight + (padding * 2);
    canvas.width = canvasWidth;
    canvas.height = contentHeight;

    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, canvasWidth, contentHeight);
    gradient.addColorStop(0, '#FFF7ED'); // amber-50
    gradient.addColorStop(0.5, '#FFEDD5'); // orange-50
    gradient.addColorStop(1, '#FEE2E2'); // red-50
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvasWidth, contentHeight);

    // Header
    ctx.fillStyle = '#EA580C'; // orange-600
    ctx.font = 'bold 48px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Tong-Tong', canvasWidth / 2, padding + 30);

    ctx.fillStyle = '#9CA3AF'; // gray-400
    ctx.font = '25px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(billTitle, canvasWidth / 2, padding + 70);

    // People and their totals
    let yPos = padding + headerHeight + 30;
    
    people.forEach((person) => {
      const bill = calculateBill(person);
      
      // Background for each person
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.strokeStyle = '#FB923C'; // orange-400
      ctx.lineWidth = 2;
      const boxY = yPos - 35;
      const boxHeight = 50;
      
      // Rounded rectangle
      const radius = 12;
      ctx.beginPath();
      ctx.moveTo(padding + radius, boxY);
      ctx.lineTo(canvasWidth - padding - radius, boxY);
      ctx.quadraticCurveTo(canvasWidth - padding, boxY, canvasWidth - padding, boxY + radius);
      ctx.lineTo(canvasWidth - padding, boxY + boxHeight - radius);
      ctx.quadraticCurveTo(canvasWidth - padding, boxY + boxHeight, canvasWidth - padding - radius, boxY + boxHeight);
      ctx.lineTo(padding + radius, boxY + boxHeight);
      ctx.quadraticCurveTo(padding, boxY + boxHeight, padding, boxY + boxHeight - radius);
      ctx.lineTo(padding, boxY + radius);
      ctx.quadraticCurveTo(padding, boxY, padding + radius, boxY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Person name
      ctx.fillStyle = '#1F2937'; // gray-800
      ctx.font = 'bold 24px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(person.name, padding + 20, yPos);

      // Amount
      ctx.fillStyle = '#EA580C'; // orange-600
      ctx.font = 'bold 28px Arial, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`RM ${bill.total.toFixed(2)}`, canvasWidth - padding - 20, yPos);

      yPos += itemHeight;
    });

    // Grand total
    yPos += 20;
    ctx.fillStyle = 'rgba(234, 88, 12, 0.1)'; // orange with transparency
    ctx.fillRect(padding, yPos - 40, canvasWidth - (padding * 2), 60);
    
    ctx.fillStyle = '#1F2937'; // gray-800
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(t.grandTotalLabel, padding + 20, yPos);

    ctx.fillStyle = '#DC2626'; // red-600
    ctx.font = 'bold 32px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`RM ${totals.total.toFixed(2)}`, canvasWidth - padding - 20, yPos);

    // Convert canvas to blob and download
    canvas.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = `tongtong-bill-${new Date().getTime()}.png`;
        link.href = url;
        link.click();
        URL.revokeObjectURL(url);
      }
    });
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f4f2e9] text-[#1d3029]">
      <div aria-hidden="true" className="pointer-events-none absolute -right-36 -top-48 h-[34rem] w-[34rem] rounded-full bg-[#e6edc6]/70 blur-3xl" />
      <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-5 sm:px-6 sm:pt-8 lg:px-8">
        <header className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#19392f] text-[#d9ef73] shadow-lg shadow-[#19392f]/15">
              <UtensilsCrossed size={21} />
            </div>
            <div>
              <p className="text-base font-extrabold tracking-tight text-[#19392f] sm:text-lg">{t.title}</p>
              <p className="text-[11px] font-semibold tracking-wide text-[#68746a] sm:text-xs">{t.tagline}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLanguage(language === 'ms' ? 'en' : 'ms')}
            className="flex items-center gap-2 rounded-full border border-[#d9ded0] bg-white/80 px-3.5 py-2 text-sm font-bold text-[#264338] shadow-sm transition hover:bg-white"
          >
            <Languages size={17} className="text-[#e76b47]" />
            <span>{language === 'ms' ? 'EN' : 'BM'}</span>
          </button>
        </header>

        <section className="relative isolate mb-7 overflow-hidden rounded-[2rem] bg-[#19392f] px-6 py-8 text-[#fbfaf4] shadow-[0_24px_70px_-30px_rgba(25,57,47,0.65)] sm:px-9 sm:py-10 lg:grid lg:min-h-[350px] lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-12">
          <div aria-hidden="true" className="absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-[#d9ef73]/10 blur-2xl" />
          <div className="relative z-10">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-[10px] font-bold tracking-[0.16em] text-[#d9ef73] sm:text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d9ef73]" />
              {t.heroEyebrow}
            </p>
            <h1 className="font-display mt-5 max-w-xl text-[2.65rem] font-medium leading-[0.98] tracking-[-0.045em] sm:text-6xl lg:text-[4.25rem]">
              {t.heroTitle}
              <br />
              <span className="text-[#d9ef73]">{t.heroAccent}</span>
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-6 text-[#e2e8dd]/80 sm:text-base sm:leading-7">
              {t.heroDescription}
            </p>
            <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-[#e2e8dd]/75 sm:text-sm">
              {t.heroProof.split(' · ').map((point) => (
                <span key={point} className="inline-flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#e77a55]" />
                  {point}
                </span>
              ))}
            </div>
          </div>

          <div aria-hidden="true" className="relative mx-auto mt-8 w-full max-w-[390px] px-3 pb-3 lg:mt-0 lg:translate-x-2">
            <div className="absolute -left-1 top-9 h-16 w-16 rounded-full bg-[#e77a55] sm:-left-3" />
            <div className="absolute -right-1 bottom-2 h-20 w-20 rounded-full bg-[#d9ef73] sm:-right-2" />
            <div className="receipt-float relative rotate-[-2deg] rounded-[1.6rem] bg-[#fffdf6] p-5 text-[#1d3029] shadow-[0_24px_50px_-18px_rgba(0,0,0,0.45)] sm:p-6">
              <div className="flex items-start justify-between border-b border-dashed border-[#d8ddd1] pb-4">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.18em] text-[#788276]">TONG-TONG / 01</p>
                  <p className="mt-1.5 text-lg font-bold tracking-tight">{t.heroReceiptTitle}</p>
                </div>
                <span className="rounded-full bg-[#e8f2c8] px-2.5 py-1 text-[9px] font-extrabold tracking-[0.12em] text-[#496129]">
                  {t.heroReceiptStatus}
                </span>
              </div>
              <div className="my-5 flex items-center gap-3">
                <div className="flex -space-x-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-[#fffdf6] bg-[#e77a55] text-xs font-bold text-white">A</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-[#fffdf6] bg-[#b8c96b] text-xs font-bold text-[#21372d]">S</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-[#fffdf6] bg-[#d9d2c3] text-xs font-bold text-[#21372d]">M</span>
                </div>
                <p className="text-xs font-semibold text-[#56655b]">{t.heroReceiptFriends}</p>
              </div>
              <div className="rounded-2xl bg-[#eef3d8] p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#697850]">{t.heroReceiptNote}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="font-display text-4xl font-medium tracking-tight text-[#19392f]">RM</span>
                  <span className="text-2xl font-light text-[#81906c]">···</span>
                  <span className="rounded-full bg-[#19392f] px-3 py-1.5 text-xs font-bold text-[#d9ef73]">÷</span>
                </div>
              </div>
              <p className="mt-4 text-center text-[9px] font-bold tracking-[0.17em] text-[#879084]">{t.heroReceiptFooter}</p>
            </div>
          </div>
        </section>

        {/* Order Type Selection */}
        <div className="mb-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="grid flex-1 grid-cols-2 gap-1 rounded-2xl border border-[#e0e1d6] bg-white/80 p-1.5 shadow-sm">
              <button
                type="button"
                aria-pressed={orderType === 'dine-in'}
                onClick={() => setOrderType('dine-in')}
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold transition ${
                  orderType === 'dine-in'
                    ? 'bg-[#19392f] text-white shadow-sm'
                    : 'text-[#637168] hover:bg-[#f4f5ef] hover:text-[#19392f]'
                }`}
              >
                <UtensilsCrossed size={19} />
                <span className="text-sm sm:text-base">{t.dineIn}</span>
              </button>
              <button
                type="button"
                aria-pressed={orderType === 'delivery'}
                onClick={() => setOrderType('delivery')}
                className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-semibold transition ${
                  orderType === 'delivery'
                    ? 'bg-[#19392f] text-white shadow-sm'
                    : 'text-[#637168] hover:bg-[#f4f5ef] hover:text-[#19392f]'
                }`}
              >
                <Motorbike size={19} />
                <span className="text-sm sm:text-base">{t.delivery}</span>
              </button>
            </div>
            <input
              ref={receiptInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (file) void scanReceipt(file);
              }}
            />
            <button
              type="button"
              onClick={() => receiptInputRef.current?.click()}
              disabled={isScanningReceipt}
              className="flex items-center justify-center gap-2 rounded-2xl border border-[#e0e1d6] bg-white/80 px-5 py-3 font-semibold text-[#284438] shadow-sm transition hover:bg-white disabled:cursor-wait disabled:opacity-60"
            >
              <ScanLine size={19} className="text-[#e76b47]" />
              <span className="text-sm sm:text-base">
                {isScanningReceipt ? t.scanningReceipt : t.scanReceipt}
              </span>
            </button>
          </div>
          <p className="mt-2 text-xs text-stone-500">{t.receiptPrivacy}</p>
        </div>

        {(isScanningReceipt || receiptScanError || receiptDraftItems.length > 0) && (
          <div className="mb-6 rounded-[1.6rem] border border-[#e2e1d7] bg-[#fffefa] p-4 shadow-[0_14px_35px_-26px_rgba(29,48,41,0.4)] sm:p-6">
            {isScanningReceipt && (
              <p role="status" aria-live="polite" className="mb-4 text-sm text-orange-700">
                {t.scanningReceipt}
              </p>
            )}

            {receiptScanError && (
              <p role="alert" className="mb-4 text-sm text-red-600">
                {receiptScanError}
              </p>
            )}

            {receiptDraftItems.length > 0 && (
              <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
                <h3 className="mb-3 font-semibold text-gray-800">{t.reviewReceiptItems}</h3>
                <div className="space-y-3">
                  {receiptDraftItems.map((item) => (
                    <div key={item.id} className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                      <input
                        type="text"
                        value={item.name}
                        aria-label={t.receiptItemName}
                        onChange={(event) => setReceiptDraftItems(currentItems =>
                          currentItems.map(currentItem =>
                            currentItem.id === item.id
                              ? { ...currentItem, name: event.target.value }
                              : currentItem
                          )
                        )}
                        className="flex-1 px-3 sm:px-4 py-2 text-sm sm:text-base rounded-xl border-2 border-orange-200 focus:border-orange-400 focus:outline-none transition-colors"
                      />
                      <select
                        value={item.assignedTo || 'shared'}
                        aria-label={t.receiptItemAssignment}
                        onChange={(event) => setReceiptDraftItems(currentItems =>
                          currentItems.map(currentItem =>
                            currentItem.id === item.id
                              ? { ...currentItem, assignedTo: event.target.value }
                              : currentItem
                          )
                        )}
                        className="w-full sm:w-40 px-3 py-2 text-sm sm:text-base rounded-xl border-2 border-orange-200 bg-white focus:border-orange-400 focus:outline-none"
                      >
                        <option value="shared">{t.sharedAssignment}</option>
                        {people.map(person => (
                          <option key={person.id} value={person.id}>{person.name}</option>
                        ))}
                      </select>
                      <div className="flex gap-2 sm:gap-3">
                        <div className="relative flex-1 sm:flex-none">
                          <span className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm sm:text-base">RM</span>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={item.price}
                            aria-label={t.receiptItemPrice}
                            onChange={(event) => setReceiptDraftItems(currentItems =>
                              currentItems.map(currentItem =>
                                currentItem.id === item.id
                                  ? { ...currentItem, price: event.target.value }
                                  : currentItem
                              )
                            )}
                            className="w-full sm:w-28 md:w-32 pl-8 sm:pl-10 pr-3 sm:pr-4 py-2 text-sm sm:text-base rounded-xl border-2 border-orange-200 focus:border-orange-400 focus:outline-none transition-colors"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setReceiptDraftItems(currentItems =>
                            currentItems.filter(currentItem => currentItem.id !== item.id)
                          )}
                          aria-label={t.removeReceiptItem}
                          className="p-2 text-red-500 hover:bg-white rounded-xl transition-colors flex-shrink-0"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setReceiptDraftItems([]);
                      setReceiptScanError('');
                    }}
                    className="px-4 py-2 text-gray-700 rounded-xl font-semibold hover:bg-white transition-colors"
                  >
                    {t.cancelReceiptReview}
                  </button>
                  <button
                    type="button"
                    onClick={addReceiptItems}
                    className="px-4 py-2 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl font-semibold hover:shadow-lg transition-all"
                  >
                    {t.addScannedItems}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Add Title Section */}
        <div className="mb-5 rounded-[1.6rem] border border-[#e2e1d7] bg-[#fffefa] p-5 shadow-[0_14px_35px_-26px_rgba(29,48,41,0.4)] sm:p-6">
          <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-[#1d3029] sm:mb-5 sm:text-2xl">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#eef3d8] text-[#47613a]">
              <ReceiptText className="h-5 w-5" />
            </span>
            {t.titleBill}
          </h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={billTitle}
              onChange={(e) => setBillTitle(e.target.value)}
              placeholder={t.entertitleBill}
              className="flex-1 px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base rounded-xl border-2 border-orange-200 focus:border-orange-400 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Add Person Section */}
        <div className="mb-5 rounded-[1.6rem] border border-[#e2e1d7] bg-[#fffefa] p-5 shadow-[0_14px_35px_-26px_rgba(29,48,41,0.4)] sm:p-6">
          <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-[#1d3029] sm:mb-5 sm:text-2xl">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#fbe6d9] text-[#b74e33]">
              <Users className="h-5 w-5" />
            </span>
            {t.addPeople}
          </h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newPersonName}
              onChange={(e) => setNewPersonName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addPerson()}
              placeholder={t.enterName}
              className="flex-1 px-4 sm:px-6 py-2 sm:py-3 text-sm sm:text-base rounded-xl border-2 border-orange-200 focus:border-orange-400 focus:outline-none transition-colors"
            />
            <button
              type="button"
              onClick={addPerson}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#19392f] px-6 py-2.5 font-bold text-[#e2f28e] shadow-md shadow-[#19392f]/15 transition hover:-translate-y-0.5 hover:bg-[#244b3d] hover:shadow-lg sm:px-8 sm:py-3"
            >
              <Plus size={18} className="sm:w-5 sm:h-5" />
              {t.add}
            </button>
          </div>
        </div>

        {/* People and Their Items */}
        <div className={`mb-6 grid gap-4 ${people.length > 1 ? 'lg:grid-cols-2' : ''}`}>
          {people.length === 0 && (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-white/70 px-6 py-10 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#eef3d8] text-[#426144]">
                <Users size={21} />
              </div>
              <p className="text-sm font-medium text-stone-700">{t.emptyPeople}</p>
            </div>
          )}
          {people.map((person) => {
            const bill = calculateBill(person);
            return (
              <div key={person.id} className="rounded-[1.6rem] border border-[#e2e1d7] bg-[#fffefa] p-5 shadow-[0_14px_35px_-26px_rgba(29,48,41,0.4)] sm:p-6">
                <div className="flex justify-between items-center mb-4 sm:mb-6">
                  <h3 className="text-xl sm:text-2xl font-bold text-gray-800">{person.name}</h3>
                  <button
                    type="button"
                    onClick={() => removePerson(person.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                  >
                    <Trash2 size={18} className="sm:w-5 sm:h-5" />
                  </button>
                </div>

                <div className="space-y-3 mb-4">
                  {person.items.map((item) => (
                    <div key={item.id} className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => updatePersonItem(person.id, item.id, 'name', e.target.value)}
                        placeholder={t.foodItem}
                        className="flex-1 px-3 sm:px-4 py-2 text-sm sm:text-base rounded-xl border-2 border-orange-200 focus:border-orange-400 focus:outline-none transition-colors"
                      />
                      <div className="flex gap-2 sm:gap-3">
                        <div className="relative flex-1 sm:flex-none">
                          <span className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm sm:text-base">RM</span>
                          <input
                            type="number"
                            step="0.01"
                            value={item.price || ''}
                            onChange={(e) => updatePersonItem(person.id, item.id, 'price', parseFloat(e.target.value) || 0)}
                            placeholder="0.00"
                            className="w-full sm:w-28 md:w-32 pl-8 sm:pl-10 pr-3 sm:pr-4 py-2 text-sm sm:text-base rounded-xl border-2 border-orange-200 focus:border-orange-400 focus:outline-none transition-colors"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removePersonItem(person.id, item.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors flex-shrink-0"
                        >
                          <Trash2 size={18} className="sm:w-5 sm:h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => addItemToPerson(person.id)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#b9c9a0] py-2 text-sm font-semibold text-[#426144] transition-colors hover:bg-[#f1f5e5] sm:text-base"
                >
                  <Plus size={18} className="sm:w-5 sm:h-5" />
                  {t.addItem}
                </button>

                {/* Person's Bill Summary */}
                <div className="mt-4 space-y-2 text-sm sm:text-base">
                  <div className="flex justify-between text-lg sm:text-xl font-bold text-orange-600">
                    <span>{t.totalToPay}</span>
                    <span>RM {bill.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Shared Items Section */}
        <div className="mb-5 rounded-[1.6rem] border border-[#e2e1d7] bg-[#fffefa] p-5 shadow-[0_14px_35px_-26px_rgba(29,48,41,0.4)] sm:p-6">
          <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-[#1d3029] sm:mb-5 sm:text-2xl">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#fbe6d9] text-[#b74e33]">
              <UtensilsCrossed className="h-5 w-5" />
            </span>
            {t.sharedItems}
          </h2>

          <div className="space-y-3 mb-4">
            {sharedItems.map((item) => (
              <div key={item.id} className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => updateSharedItem(item.id, 'name', e.target.value)}
                  placeholder={t.sharedFoodItem}
                  className="flex-1 px-3 sm:px-4 py-2 text-sm sm:text-base rounded-xl border-2 border-orange-200 focus:border-orange-400 focus:outline-none transition-colors"
                />
                <div className="flex gap-2 sm:gap-3">
                  <div className="relative flex-1 sm:flex-none">
                    <span className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm sm:text-base">RM</span>
                    <input
                      type="number"
                      step="0.01"
                      value={item.price || ''}
                      onChange={(e) => {
                        const value = e.target.value;
                        updateSharedItem(item.id, 'price', value === '' ? '' : value);
                      }}
                      onBlur={(e) => {
                        const parsed = parseFloat(e.target.value);
                        updateSharedItem(item.id, 'price', isNaN(parsed) || e.target.value === '' ? 0 : parsed);
                      }}
                      placeholder="0.00"
                      className="w-full sm:w-28 md:w-32 pl-8 sm:pl-10 pr-3 sm:pr-4 py-2 text-sm sm:text-base rounded-xl border-2 border-orange-200 focus:border-orange-400 focus:outline-none transition-colors"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSharedItem(item.id)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-xl transition-colors flex-shrink-0"
                  >
                    <Trash2 size={18} className="sm:w-5 sm:h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addSharedItem}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#b9c9a0] py-2 text-sm font-semibold text-[#426144] transition-colors hover:bg-[#f1f5e5] sm:text-base"
          >
            <Plus size={18} className="sm:w-5 sm:h-5" />
            {t.addItem}
          </button>
        </div>

        {/* Tax Configuration */}
        <div className="mb-5 rounded-[1.6rem] border border-[#e2e1d7] bg-[#fffefa] p-5 shadow-[0_14px_35px_-26px_rgba(29,48,41,0.4)] sm:p-6">
          <h2 className="mb-4 text-lg font-bold text-[#1d3029] sm:mb-5 sm:text-xl">{t.billAdjustments}</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
            {/* Service Charge */}
            {orderType === 'dine-in' && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 p-3 sm:p-4 bg-orange-50 rounded-xl">
                <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                  <input
                    type="checkbox"
                    id="serviceCharge"
                    checked={taxConfig.serviceCharge.enabled}
                    onChange={(e) => setTaxConfig({
                      ...taxConfig,
                      serviceCharge: { ...taxConfig.serviceCharge, enabled: e.target.checked }
                    })}
                    className="w-5 h-5 text-orange-500 rounded focus:ring-orange-400 flex-shrink-0"
                  />
                  <label htmlFor="serviceCharge" className="flex-1 font-semibold text-sm sm:text-base text-gray-700">
                    {t.serviceCharge}
                  </label>
                </div>
                <div className="flex items-center gap-2 ml-7 sm:ml-0">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={taxConfig.serviceCharge.percentage}
                    onChange={(e) => setTaxConfig({
                      ...taxConfig,
                      serviceCharge: { ...taxConfig.serviceCharge, percentage: parseFloat(e.target.value) || 0 }
                    })}
                    disabled={!taxConfig.serviceCharge.enabled}
                    className="w-16 sm:w-20 px-2 sm:px-3 py-2 text-sm sm:text-base rounded-lg border-2 border-orange-200 focus:border-orange-400 focus:outline-none disabled:bg-gray-100 disabled:text-gray-400"
                  />
                  <span className="text-gray-600 font-semibold text-sm sm:text-base">%</span>
                </div>
              </div>
            )}

            {/* Service Tax */}
            {orderType !== 'delivery' && (<div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 p-3 sm:p-4 bg-orange-50 rounded-xl">
              <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                <input
                  type="checkbox"
                  id="serviceTax"
                  checked={taxConfig.serviceTax.enabled}
                  onChange={(e) => setTaxConfig({
                    ...taxConfig,
                    serviceTax: { ...taxConfig.serviceTax, enabled: e.target.checked }
                  })}
                  className="w-5 h-5 text-orange-500 rounded focus:ring-orange-400 flex-shrink-0"
                />
                <label htmlFor="serviceTax" className="flex-1 font-semibold text-sm sm:text-base text-gray-700">
                  {t.serviceTax}
                </label>
              </div>
              <div className="flex items-center gap-2 ml-7 sm:ml-0">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={taxConfig.serviceTax.percentage}
                  onChange={(e) => setTaxConfig({
                    ...taxConfig,
                    serviceTax: { ...taxConfig.serviceTax, percentage: parseFloat(e.target.value) || 0 }
                  })}
                  disabled={!taxConfig.serviceTax.enabled}
                  className="w-16 sm:w-20 px-2 sm:px-3 py-2 text-sm sm:text-base rounded-lg border-2 border-orange-200 focus:border-orange-400 focus:outline-none disabled:bg-gray-100 disabled:text-gray-400"
                />
                <span className="text-gray-600 font-semibold text-sm sm:text-base">%</span>
              </div>
            </div>)}

            {/* Delivery Fee */}
            {orderType === 'delivery' && (
              <>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 p-3 sm:p-4 bg-orange-50 rounded-xl">
                  <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <input
                      type="checkbox"
                      id="deliveryFee"
                      checked={taxConfig.deliveryFee.enabled}
                      onChange={(e) => setTaxConfig({
                        ...taxConfig,
                        deliveryFee: { ...taxConfig.deliveryFee, enabled: e.target.checked }
                      })}
                      className="w-5 h-5 text-orange-500 rounded focus:ring-orange-400 flex-shrink-0"
                    />
                    <label htmlFor="deliveryFee" className="flex-1 font-semibold text-sm sm:text-base text-gray-700">
                      {t.deliveryFee}
                    </label>
                  </div>
                  <div className="flex items-center gap-2 ml-7 sm:ml-0">
                    <span className="text-gray-600 font-semibold text-sm sm:text-base">RM</span>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      value={taxConfig.deliveryFee.amount}
                      onChange={(e) => setTaxConfig({
                        ...taxConfig,
                        deliveryFee: { ...taxConfig.deliveryFee, amount: parseFloat(e.target.value) || 0 }
                      })}
                      disabled={!taxConfig.deliveryFee.enabled}
                      className="w-16 sm:w-20 px-2 sm:px-3 py-2 text-sm sm:text-base rounded-lg border-2 border-orange-200 focus:border-orange-400 focus:outline-none disabled:bg-gray-100 disabled:text-gray-400"
                    />
                  </div>
                </div>

                {/* Processing Charge */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 p-3 sm:p-4 bg-orange-50 rounded-xl">
                  <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <input
                      type="checkbox"
                      id="processingCharge"
                      checked={taxConfig.processingCharge.enabled}
                      onChange={(e) => setTaxConfig({
                        ...taxConfig,
                        processingCharge: { ...taxConfig.processingCharge, enabled: e.target.checked }
                      })}
                      className="w-5 h-5 text-orange-500 rounded focus:ring-orange-400 flex-shrink-0"
                    />
                    <label htmlFor="processingCharge" className="flex-1 font-semibold text-sm sm:text-base text-gray-700">
                      {t.processingCharge}
                    </label>
                  </div>
                  <div className="flex items-center gap-2 ml-7 sm:ml-0">
                    <span className="text-gray-600 font-semibold text-sm sm:text-base">RM</span>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      value={taxConfig.processingCharge.amount}
                      onChange={(e) => setTaxConfig({
                        ...taxConfig,
                        processingCharge: { ...taxConfig.processingCharge, amount: parseFloat(e.target.value) || 0 }
                      })}
                      disabled={!taxConfig.processingCharge.enabled}
                      className="w-16 sm:w-20 px-2 sm:px-3 py-2 text-sm sm:text-base rounded-lg border-2 border-orange-200 focus:border-orange-400 focus:outline-none disabled:bg-gray-100 disabled:text-gray-400"
                    />
                  </div>
                </div>

                {/* Packaging Charge */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 p-3 sm:p-4 bg-orange-50 rounded-xl">
                  <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <input
                      type="checkbox"
                      id="packagingCharge"
                      checked={taxConfig.packagingCharge.enabled}
                      onChange={(e) => setTaxConfig({
                        ...taxConfig,
                        packagingCharge: { ...taxConfig.packagingCharge, enabled: e.target.checked }
                      })}
                      className="w-5 h-5 text-orange-500 rounded focus:ring-orange-400 flex-shrink-0"
                    />
                    <label htmlFor="packagingCharge" className="flex-1 font-semibold text-sm sm:text-base text-gray-700">
                      {t.packagingCharge}
                    </label>
                  </div>
                  <div className="flex items-center gap-2 ml-7 sm:ml-0">
                    <span className="text-gray-600 font-semibold text-sm sm:text-base">RM</span>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      value={taxConfig.packagingCharge.amount}
                      onChange={(e) => setTaxConfig({
                        ...taxConfig,
                        packagingCharge: { ...taxConfig.packagingCharge, amount: parseFloat(e.target.value) || 0 }
                      })}
                      disabled={!taxConfig.packagingCharge.enabled}
                      className="w-16 sm:w-20 px-2 sm:px-3 py-2 text-sm sm:text-base rounded-lg border-2 border-orange-200 focus:border-orange-400 focus:outline-none disabled:bg-gray-100 disabled:text-gray-400"
                    />
                  </div>
                </div>

                {/* Tax/VAT */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 p-3 sm:p-4 bg-orange-50 rounded-xl">
                  <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <input
                      type="checkbox"
                      id="taxVat"
                      checked={taxConfig.taxVat.enabled}
                      onChange={(e) => setTaxConfig({
                        ...taxConfig,
                        taxVat: { ...taxConfig.taxVat, enabled: e.target.checked }
                      })}
                      className="w-5 h-5 text-orange-500 rounded focus:ring-orange-400 flex-shrink-0"
                    />
                    <label htmlFor="taxVat" className="flex-1 font-semibold text-sm sm:text-base text-gray-700">
                      {t.taxVat}
                    </label>
                  </div>
                  <div className="flex items-center gap-2 ml-7 sm:ml-0">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={taxConfig.taxVat.percentage}
                      onChange={(e) => setTaxConfig({
                        ...taxConfig,
                        taxVat: { ...taxConfig.taxVat, percentage: parseFloat(e.target.value) || 0 }
                      })}
                      disabled={!taxConfig.taxVat.enabled}
                      className="w-16 sm:w-20 px-2 sm:px-3 py-2 text-sm sm:text-base rounded-lg border-2 border-orange-200 focus:border-orange-400 focus:outline-none disabled:bg-gray-100 disabled:text-gray-400"
                    />
                    <span className="text-gray-600 font-semibold text-sm sm:text-base">%</span>
                  </div>
                </div>

                {/* Discount */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 p-3 sm:p-4 bg-green-50 rounded-xl">
                  <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
                    <input
                      type="checkbox"
                      id="discount"
                      checked={taxConfig.discount.enabled}
                      onChange={(e) => setTaxConfig({
                        ...taxConfig,
                        discount: { ...taxConfig.discount, enabled: e.target.checked }
                      })}
                      className="w-5 h-5 text-green-500 rounded focus:ring-green-400 flex-shrink-0"
                    />
                    <label htmlFor="discount" className="flex-1 font-semibold text-sm sm:text-base text-gray-700">
                      {t.discount}
                    </label>
                  </div>
                  <div className="flex items-center gap-2 ml-7 sm:ml-0">
                    <span className="text-gray-600 font-semibold text-sm sm:text-base">RM</span>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      value={taxConfig.discount.amount}
                      onChange={(e) => setTaxConfig({
                        ...taxConfig,
                        discount: { ...taxConfig.discount, amount: parseFloat(e.target.value) || 0 }
                      })}
                      disabled={!taxConfig.discount.enabled}
                      className="w-16 sm:w-20 px-2 sm:px-3 py-2 text-sm sm:text-base rounded-lg border-2 border-green-200 focus:border-green-400 focus:outline-none disabled:bg-gray-100 disabled:text-gray-400"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Grand Total */}
        {people.length > 0 && (
          <div className="rounded-[1.8rem] border border-[#355449] bg-[#19392f] p-5 text-white shadow-[0_22px_55px_-25px_rgba(25,57,47,0.65)] sm:p-7">
            <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6">{t.grandTotal}</h2>
            <div className="space-y-2 text-sm sm:text-base md:text-lg">
              <div className="flex justify-between">
                <span>{t.subtotal}</span>
                <span>RM {Number(totals.subtotal).toFixed(2)}</span>
              </div>
              {totals.serviceCharge > 0 && (
                <div className="flex justify-between">
                  <span>{t.serviceCharge} ({taxConfig.serviceCharge.percentage}%):</span>
                  <span>RM {totals.serviceCharge.toFixed(2)}</span>
                </div>
              )}
              {orderType === 'dine-in' && totals.serviceTax > 0 && (
                <div className="flex justify-between">
                  <span>{t.serviceTax} ({taxConfig.serviceTax.percentage}%):</span>
                  <span>RM {totals.serviceTax.toFixed(2)}</span>
                </div>
              )}
              {totals.deliveryFee > 0 && (
                <div className="flex justify-between">
                  <span>{t.deliveryFee}:</span>
                  <span>RM {totals.deliveryFee.toFixed(2)}</span>
                </div>
              )}
              {totals.processingCharge > 0 && (
                <div className="flex justify-between">
                  <span>{t.processingCharge}:</span>
                  <span>RM {totals.processingCharge.toFixed(2)}</span>
                </div>
              )}
              {totals.packagingCharge > 0 && (
                <div className="flex justify-between">
                  <span>{t.packagingCharge}:</span>
                  <span>RM {totals.packagingCharge.toFixed(2)}</span>
                </div>
              )}
              {totals.taxVatAmount > 0 && (
                <div className="flex justify-between">
                  <span>{t.taxVat} ({taxConfig.taxVat.percentage}%):</span>
                  <span>RM {totals.taxVatAmount.toFixed(2)}</span>
                </div>
              )}
              {totals.discount > 0 && (
                <div className="flex justify-between text-green-200">
                  <span>{t.discount}:</span>
                  <span>- RM {totals.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-white/20 pt-4 text-lg font-bold text-[#d9ef73] sm:text-xl md:text-2xl">
                <span>{t.grandTotalLabel}</span>
                <span>RM {totals.total.toFixed(2)}</span>
              </div>
            </div>
            
            {/* Share Button */}
            <button
              type="button"
              onClick={generateShareImage}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#d9ef73] py-3 font-bold text-[#19392f] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#e2f28e] sm:py-4"
            >
              <Download size={20} className="sm:w-5 sm:h-5" />
              {t.downloadButton}
            </button>
          </div>
        )}
      </div>

    </div>
  );
}