
# Implementation Plan: Mobile Responsiveness, Product Editing & PDF Fixes

## Summary
This plan addresses 4 key issues:
1. Mobile responsiveness - sidebar doesn't work on mobile
2. Editable price/amount when adding products to invoice
3. Product delete option in invoice items table
4. PDF shows "BILL TO" but user wants "Billed To" and "Shipped To" labels

---

## 1. Mobile Responsiveness

### Current Issue
- Sidebar is fixed at 256px (`w-64`) and always visible
- On mobile screens, content is pushed off-screen (`ml-64` on main)
- No hamburger menu or mobile navigation exists

### Solution
Add a mobile-first responsive layout:

**Layout.tsx changes:**
- Add mobile hamburger menu button (shown only on mobile)
- Use Sheet component for mobile sidebar drawer
- Hide desktop sidebar on mobile (`hidden md:block`)
- Remove left margin on mobile for main content

```text
Desktop (>768px):
+------------------+------------------------+
|    Sidebar       |       Main Content     |
|    (visible)     |                        |
+------------------+------------------------+

Mobile (<768px):
+------------------------+
|  [☰] Header            |
+------------------------+
|     Main Content       |
|                        |
+------------------------+
     ↓ (click hamburger)
+------------------------+
|  Sidebar Drawer        |
|  (full-screen sheet)   |
+------------------------+
```

---

## 2. Editable Price When Adding Products

### Current Issue
- Price comes from saved product and cannot be edited inline
- User wants to override price for specific invoice

### Solution
Modify `ProductSearch.tsx` to make price editable in the items table:

**Changes:**
- Add editable price input in items table (similar to quantity input)
- When price changes, recalculate amount automatically
- Default to product's saved price, but allow override

```text
Items Table:
| # | Product | HSN | Qty | Unit | Price     | Tax % | Amount | Action |
|---|---------|-----|-----|------|-----------|-------|--------|--------|
| 1 | X-Ray   | 902 | 1   | Pcs  | [1500.00] | 18%   | 1500   | [🗑️]  |
                               ↑ editable
```

---

## 3. Product Delete Option

### Current Analysis
- Delete button already exists in `ProductSearch.tsx` (line 225-233)
- The Trash2 icon is visible and calls `onRemoveItem(index)`
- This should already work

### Verification
The delete functionality is already implemented. I'll verify it's working correctly and ensure the button is clearly visible (may need slight styling adjustment).

---

## 4. PDF Labels: "Billed To" and "Shipped To"

### Current Issue
- PDF shows "BILL TO" and "SHIP TO" (all uppercase badges)
- User wants proper labels: "Billed To" and "Shipped To"

### Solution
Update `pdfGenerator.ts` to use correct labels:

**Changes:**
- Line 158: Change "BILL TO" → "Billed To"
- Line 162: Change "SHIP TO" → "Shipped To"
- Also update InvoicePreview.tsx for consistency

---

## Technical Implementation Details

### Files to Modify

1. **src/components/Layout.tsx**
   - Import `Sheet` components, `Menu` icon, `useIsMobile` hook
   - Add state for mobile menu open/close
   - Wrap sidebar in Sheet for mobile
   - Add hamburger button in mobile header
   - Make main content responsive (`md:ml-64` instead of `ml-64`)

2. **src/components/ProductSearch.tsx**
   - Add price editing input in items table
   - Add `handlePriceChange` function
   - Remove ₹ symbol from display (use plain numbers per guidelines)
   - Format with Indian number format

3. **src/lib/pdfGenerator.ts**
   - Line 158: "BILL TO" → "Billed To"
   - Line 162: "SHIP TO" → "Shipped To"

4. **src/components/InvoicePreview.tsx**
   - Line 131, 140: Update badge text to "Billed To" and "Shipped To"

---

## Code Snippets

### Layout.tsx - Mobile Navigation

```tsx
// Add imports
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Menu } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

// Add state
const [mobileOpen, setMobileOpen] = useState(false);
const isMobile = useIsMobile();

// Mobile header bar (visible only on mobile)
<header className="md:hidden fixed top-0 left-0 right-0 z-50 h-14 border-b bg-card flex items-center px-4">
  <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
    <SheetTrigger asChild>
      <Button variant="ghost" size="icon">
        <Menu className="h-5 w-5" />
      </Button>
    </SheetTrigger>
    <SheetContent side="left" className="p-0 w-64">
      {/* Sidebar content */}
    </SheetContent>
  </Sheet>
  <span className="ml-3 font-bold text-gradient">ABC Solutions Pvt. Ltd.</span>
</header>

// Main content with responsive margin
<main className="md:ml-64 min-h-screen pt-14 md:pt-0">
```

### ProductSearch.tsx - Price Editing

```tsx
// Add handler
const handlePriceChange = (index: number, price: number) => {
  const item = items[index];
  const newPrice = price || 0;
  onUpdateItem(index, {
    ...item,
    price: newPrice,
    amount: item.quantity * newPrice,
  });
};

// Update table cell
<td className="px-4 py-3">
  <Input
    type="number"
    min="0"
    step="0.01"
    value={item.price}
    onChange={(e) => handlePriceChange(index, parseFloat(e.target.value) || 0)}
    className="w-24 text-right"
  />
</td>
```

---

## Testing Checklist

- [ ] Mobile view shows hamburger menu instead of sidebar
- [ ] Clicking hamburger opens sidebar drawer
- [ ] Navigation links work on mobile and close drawer
- [ ] Price can be edited inline in invoice items
- [ ] Amount recalculates when price changes
- [ ] Delete button removes item from invoice
- [ ] PDF shows "Billed To" and "Shipped To" labels
- [ ] Preview modal shows correct labels
