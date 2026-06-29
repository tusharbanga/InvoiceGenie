<h1 align='center'>InvoiceGenie</h2>
<h3 align='center'>A modern GST Invoice & Billing Management System built with React, TypeScript, Firebase Firestore, Vite and Tailwind CSS.</h3>

## Overview

InvoiceGenie is a cloud-based invoicing application that helps businesses generate GST-compliant invoices, manage customers and products, maintain invoice history, and generate monthly GST reports for easier tax filing.

## Features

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

## Tech Stack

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

## Project Workflow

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

## Installation

```bash
git clone https://github.com/tusharbanga/InvoiceGenie.git
cd InvoiceGenie
npm install
npm run dev
```

## Firebase Setup

1. Create a Firebase Project.
2. Enable Firestore Database.
3. Replace the Firebase configuration in `src/lib/firebase.ts`.
4. Publish Firestore rules.
5. Run the application.

## Future Enhancements

- PDF Export
- Email Invoice Sharing
- Inventory Management
- Authentication
- Multi-business Support
- Sales Analytics

## Author

**Tushar Banga**

GitHub: https://github.com/tusharbanga

---

Built with ❤️ using React, TypeScript, Firebase Firestore and Tailwind CSS.