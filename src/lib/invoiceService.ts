import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  query, 
  orderBy, 
  where,
  setDoc,
  Timestamp
} from 'firebase/firestore';
import { db } from './firebase';
import { Customer, Product, Invoice, RoughBill, Settings } from '@/types/invoice';

// Settings
export async function getSettings(): Promise<Settings> {
  const docRef = doc(db, 'settings', 'main');
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    return docSnap.data() as Settings;
  }
  
  // Default settings
  const defaultSettings: Settings = {
    lastTaxInvoiceNumber: 151,
    lastProformaInvoiceNumber: 11,
    lastRoughBillNumber: 0,
    companyName: 'ABC Solutions Pvt. Ltd.',
    companyAddress: '1, Sector-10, Faridabad, Haryana-121006',
    companyGstin: '06ABCDE1234F5GH',
    companyPhone: '9999999999',
    bankName: 'HDFC BANK',
    bankAccountNumber: '1234567890',
    bankIfsc: 'HDFC0001234',
  };
  
  await setDoc(docRef, defaultSettings);
  return defaultSettings;
}

export async function updateSettings(settings: Partial<Settings>): Promise<void> {
  const docRef = doc(db, 'settings', 'main');
  await updateDoc(docRef, settings);
}

// Customers
export async function getCustomers(): Promise<Customer[]> {
  const q = query(collection(db, 'customers'), orderBy('name'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate() || new Date(),
    updatedAt: doc.data().updatedAt?.toDate() || new Date(),
  })) as Customer[];
}

export async function addCustomer(customer: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const docRef = await addDoc(collection(db, 'customers'), {
    ...customer,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return docRef.id;
}

export async function updateCustomer(id: string, customer: Partial<Customer>): Promise<void> {
  const docRef = doc(db, 'customers', id);
  await updateDoc(docRef, {
    ...customer,
    updatedAt: Timestamp.now(),
  });
}

export async function deleteCustomer(id: string): Promise<void> {
  const docRef = doc(db, 'customers', id);
  await deleteDoc(docRef);
}

// Products
export async function getProducts(): Promise<Product[]> {
  const q = query(collection(db, 'products'), orderBy('name'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate() || new Date(),
    updatedAt: doc.data().updatedAt?.toDate() || new Date(),
  })) as Product[];
}

export async function addProduct(product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const docRef = await addDoc(collection(db, 'products'), {
    ...product,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return docRef.id;
}

export async function updateProduct(id: string, product: Partial<Product>): Promise<void> {
  const docRef = doc(db, 'products', id);
  await updateDoc(docRef, {
    ...product,
    updatedAt: Timestamp.now(),
  });
}

export async function deleteProduct(id: string): Promise<void> {
  const docRef = doc(db, 'products', id);
  await deleteDoc(docRef);
}

// Invoices
export async function getInvoices(): Promise<Invoice[]> {
  const q = query(collection(db, 'invoices'), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate() || new Date(),
    updatedAt: doc.data().updatedAt?.toDate() || new Date(),
  })) as Invoice[];
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  const docRef = doc(db, 'invoices', id);
  const docSnap = await getDoc(docRef);
  
  if (docSnap.exists()) {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      ...data,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
    } as Invoice;
  }
  
  return null;
}

export async function addInvoice(invoice: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const docRef = await addDoc(collection(db, 'invoices'), {
    ...invoice,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return docRef.id;
}

export async function updateInvoice(id: string, invoice: Partial<Invoice>): Promise<void> {
  const docRef = doc(db, 'invoices', id);
  await updateDoc(docRef, {
    ...invoice,
    updatedAt: Timestamp.now(),
  });
}

export async function deleteInvoice(id: string): Promise<void> {
  const docRef = doc(db, 'invoices', id);
  await deleteDoc(docRef);
}

// Get next invoice number
export async function getNextInvoiceNumber(type: 'tax' | 'proforma'): Promise<string> {
  const settings = await getSettings();
  
  if (type === 'tax') {
    const nextNum = settings.lastTaxInvoiceNumber + 1;
    await updateSettings({ lastTaxInvoiceNumber: nextNum });
    return nextNum.toString();
  } else {
    const nextNum = settings.lastProformaInvoiceNumber + 1;
    await updateSettings({ lastProformaInvoiceNumber: nextNum });
    return `PI-${nextNum}`;
  }
}

// Rough Bills
export async function getRoughBills(): Promise<RoughBill[]> {
  const q = query(collection(db, 'roughBills'), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
    createdAt: doc.data().createdAt?.toDate() || new Date(),
    updatedAt: doc.data().updatedAt?.toDate() || new Date(),
  })) as RoughBill[];
}

export async function addRoughBill(bill: Omit<RoughBill, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const docRef = await addDoc(collection(db, 'roughBills'), {
    ...bill,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
  return docRef.id;
}

export async function deleteRoughBill(id: string): Promise<void> {
  const docRef = doc(db, 'roughBills', id);
  await deleteDoc(docRef);
}

export async function getNextRoughBillNumber(): Promise<string> {
  const settings = await getSettings();
  const nextNum = (settings.lastRoughBillNumber || 0) + 1;
  await updateSettings({ lastRoughBillNumber: nextNum });
  return `${nextNum}`;
}
