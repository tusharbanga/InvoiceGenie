<h1 align="center">InvoiceGenie</h1>

<p align="center">
  <a href="https://invoice-geniepro.vercel.app"><strong>Live demo</strong></a> ·
  <a href="#billing-workflow">Billing workflow</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#local-setup">Local setup</a> ·
  <a href="https://github.com/tusharbanga">Tushar Banga</a>
</p>

<h3 align="center">Create GST invoices and proforma bills, download branded PDFs and export monthly tax reports.</h3>

<p align="center">React · TypeScript · Firebase Firestore · Tailwind CSS · Vite · jsPDF</p>

## Billing workflow

A repeat order starts with a saved customer and product list. The same invoice data drives the preview, downloadable PDF and monthly report.

| Step | What you can do |
| --- | --- |
| Set up the business | Save company details and upload a logo in [Settings](src/pages/Settings.tsx). |
| Prepare a bill | Search saved customers and products, enter quantities and choose a tax or proforma invoice. Use [rough bills](src/pages/CreateRoughBill.tsx) for quick estimates. |
| Check the totals | Review line items, tax amounts and the total in the [invoice preview](src/components/InvoicePreview.tsx). |
| Save and share | Generate a numbered invoice, download the PDF and find previous bills in [invoice history](src/pages/Invoices.tsx). |
| Review the month | Select a month in the [GST report](src/pages/GstReport.tsx) and export the results as CSV. |

## How the app calculates tax

The [invoice editor](src/pages/CreateInvoice.tsx) calculates tax for each line using the item amount and tax percentage. For example, a ₹1,000 line at 18% produces ₹180 in tax.

| Customer state in the app | CGST | SGST | IGST | Total |
| --- | ---: | ---: | ---: | ---: |
| Haryana | ₹90 | ₹90 | ₹0 | ₹1,180 |
| Any other state | ₹0 | ₹0 | ₹180 | ₹1,180 |

> The current implementation checks the customer state against the literal value `Haryana`. Changing the company address in Settings does not change this comparison. Review the logic before adapting the app for another business.

## Architecture

```mermaid
flowchart TD
    subgraph Client[React and TypeScript in the browser]
        Records[Customers, products and settings] --> Service[Invoice service]
        Records --> Editor[Invoice editor]
        Editor --> Tax[Line totals and GST split]
        Tax --> Preview[Invoice preview]
        Tax --> Service
        Preview --> PDF[jsPDF and AutoTable]
        Rough[Rough bill editor] --> RoughPDF[Rough bill PDF generator]
        Service --> Report[Monthly GST report]
    end
    Service <-->|Firebase SDK| DB[(Cloud Firestore)]
    PDF --> File[Invoice PDF]
    RoughPDF --> Estimate[Estimate PDF]
    Report --> CSV[CSV download]
```

<details>
<summary>View the original architecture illustration</summary>

![InvoiceGenie system architecture](assets/image.png)

</details>

The React app reads and writes records directly through the Firebase client SDK. PDF generation and CSV export run in the browser.

| Component | Responsibility |
| --- | --- |
| [Invoice service](src/lib/invoiceService.ts) | Reads and updates company settings, customers, products and invoices in Firestore. |
| [Document types](src/types/invoice.ts) | Defines the TypeScript data structures shared by forms and document generators. |
| [Invoice PDF](src/lib/pdfGenerator.ts) | Uses jsPDF and AutoTable to lay out invoice details and item rows. |
| [Rough bill PDF](src/lib/roughBillPdf.ts) | Generates a separate document for rough bills. |

## Local setup

Install Node.js and npm, then clone the repository.

```bash
git clone https://github.com/tusharbanga/InvoiceGenie.git
cd InvoiceGenie
npm ci
```

### Connect Firebase

1. Create a Firebase project for development, register a web app and enable Cloud Firestore.
2. Replace the existing `firebaseConfig` object in [src/lib/firebase.ts](src/lib/firebase.ts) with your web app configuration.
3. Configure Firestore access rules for your development project. Use sample records when testing.

```bash
npm run dev
```

Open the local URL printed by Vite.

### Check the billing flow

Create a sample customer in Haryana and add a ₹1,000 item at 18%. Compare the preview and PDF against the first row of the table above. Repeat with a different state to check the IGST branch. Save the invoice, open its month in the GST report and inspect the exported CSV.

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check the source with ESLint |
| `npm test` | Run the Vitest suite once |
| `npm run build` | Create the production build |
| `npm run preview` | Serve the build locally |

## Planned improvements

- Share invoices by email.
- Track inventory as products are billed.
- Support multiple businesses with separate settings.
- Compare sales across reporting periods.
