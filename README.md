<h1 align='center'>InvoiceGenie</h2>
<h3 align='center'>A modern GST Invoice & Billing Management System built with React, TypeScript, Firebase Firestore, Vite and Tailwind CSS.</h3>

<h2>Overview</h2>
InvoiceGenie is a cloud-based invoicing application that helps businesses generate GST-compliant invoices, manage customers and products, maintain invoice history, and generate monthly GST reports for easier tax filing.

<h2>Features</h2>

- GST Tax Invoice Generation
- Proforma Invoice Generation
- Automatic Invoice Number Generation
- Customer Management
- Product Management
- Invoice History
- Monthly GST Report Generation
- Dashboard Analytics
- Company Settings Management
- Firebase Firestore Cloud Database
- Responsive Design
- Dark & Light Theme
<h2>Tech Stack</h2>

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- React Router
- Firebase Firestore
- Lucide React

## System Architecture

```text
                    InvoiceGenie
                          |
        +-----------------+-----------------+
        |                 |                 |
   Customers         Products          Settings
        |                 |                 |
        +-----------------+-----------------+
                          |
                  Invoice Generator
                 /                  \
        Tax Invoice          Proforma Invoice
                 \                  /
                  +--------+--------+
                           |
                    Invoice History
                           |
                 Monthly GST Reports
                           |
                 Firebase Firestore
```

<h2>Project Workflow</h2>

1. Add Products
2. Add Customers
3. Generate Tax or Proforma Invoice
4. Save data to Firestore
5. View Invoice History
6. Generate Monthly GST Report

## Folder Structure

```text
src/
├── assets
├── components
├── hooks
├── lib
├── pages
├── types
├── App.tsx
└── main.tsx
```

## Database Structure

```text
Firestore
│
├── customers
├── products
├── invoices
└── settings
```

<h2>Installation</h2>

```bash
git clone https://github.com/tusharbanga/InvoiceGenie.git
cd InvoiceGenie
npm install
npm run dev
```
<h2>Firebase Setup</h2>

1. Create a Firebase Project.
2. Enable Firestore Database.
3. Replace the Firebase configuration in `src/lib/firebase.ts`.
4. Publish Firestore rules.
5. Run the application.

<h2>Future Enhancements</h2>

- Email Invoice Sharing
- Inventory Management
- Multi-business Support
- Sales Analytics

<h2>Live Demo</h2>

