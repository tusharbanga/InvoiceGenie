export interface Customer {
  id: string;
  name: string;
  pan: string;
  gstin: string;
  state: string;
  placeOfSupply: string;
  billedTo: string;
  shippedTo: string;
  shippedToSame: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Product {
  id: string;
  name: string;
  hsnSac: string;
  price: number;
  taxPercent: number;
  unit: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface InvoiceItem {
  productId: string;
  productName: string;
  hsnSac: string;
  quantity: number;
  unit: string;
  price: number;
  taxPercent: number;
  amount: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  invoiceType: 'tax' | 'proforma';
  date: string;
  customerId: string;
  customerName: string;
  customerPan: string;
  customerGstin: string;
  customerState: string;
  placeOfSupply: string;
  billedTo: string;
  shippedTo: string;
  items: InvoiceItem[];
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
  amountInWords: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface RoughBillItem {
  productName: string;
  quantity: number;
  unit: string;
  price: number;
  amount: number;
}

export interface RoughBill {
  id: string;
  billNumber: string;
  date: string;
  customerName: string;
  items: RoughBillItem[];
  totalAmount: number;
  amountInWords: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Settings {
  lastTaxInvoiceNumber: number;
  lastProformaInvoiceNumber: number;
  lastRoughBillNumber: number;
  companyName: string;
  companyAddress: string;
  companyGstin: string;
  companyPhone: string;
  bankName: string;
  bankAccountNumber: string;
  bankIfsc: string;
  companyLogo?: string;
}

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Puducherry",
  "Chandigarh",
  "Andaman and Nicobar Islands",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Lakshadweep"
];
