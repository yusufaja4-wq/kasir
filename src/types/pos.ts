export enum ProductCategory {
  SosisAyam = 'sosis-ayam',
  SosisSapi = 'sosis-sapi',
  SosisJumbo = 'sosis-jumbo',
  SosisEcer = 'sosis-ecer',
  Pelengkap = 'pelengkap',
}

export enum PaymentMethod {
  Tunai = 'tunai',
  QRIS = 'qris',
  Kasbon = 'kasbon',
}

export enum ShiftName {
  Pagi = 'Pagi (06:00–14:00)',
  Sore = 'Sore (14:00–22:00)',
  Malam = 'Malam (22:00–06:00)',
}

export enum ActiveView {
  Kasir = 'kasir',
  Stok = 'stok',
  Kasbon = 'kasbon',
  Laporan = 'laporan',
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  unit: string;
  weightInfo?: string;
  price: number;
  wholesalePrice?: number;
  wholesaleMinQty?: number;
  stock: number;
  minStock: number;
  imageUrl: string;
  isSausage: boolean;
}

export interface CartItem {
  key: string;
  product: Product;
  qty: number;
}

export interface TransactionItem {
  productId: string;
  name: string;
  unit: string;
  qty: number;
  unitPrice: number;
  isWholesale: boolean;
  isSausage: boolean;
  subtotal: number;
}

export interface Transaction {
  id: string;
  receiptNumber: string;
  createdAt: string;
  shift: ShiftName;
  cashierName: string;
  items: TransactionItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  change: number;
  customerName?: string;
}

export interface KasbonPayment {
  id: string;
  date: string;
  amount: number;
  note?: string;
}

export interface KasbonRecord {
  id: string;
  customerName: string;
  phone: string;
  transactionId: string;
  receiptNumber: string;
  totalDebt: number;
  paidAmount: number;
  createdAt: string;
  itemsSummary: string;
  payments: KasbonPayment[];
  status: 'belum-lunas' | 'lunas';
}
