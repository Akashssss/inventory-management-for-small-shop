# Small Product Price Threshold Management - Implementation Guide

## Overview
This implementation provides a complete billing and sales management system with dynamic product input, small product price thresholds, and quick-pick functionality using React Hook Form, Zod validation, and shadcn/ui components.

## Architecture & Components

### 1. Database Model (Backend)
**File:** `inventory/backend/models/Category.js`

#### Fields Added:
```javascript
smallProductThreshold: {
  type: Number,
  default: 0,
  min: 0,
  description: 'Price threshold for small products'
}

smallProductPriceTags: {
  type: [{ price: Number }],
  default: [],
  validate: {
    validator: (tags) => tags.length <= 10 && new Set(...).size === tags.length,
    message: 'Max 10 tags, no duplicates'
  }
}
```

**Features:**
- Stores up to 10 unique price tags per category
- All price tags must be less than the threshold
- Validates duplicate prevention at DB level

### 2. Backend Controller
**File:** `inventory/backend/controllers/categoryController.js`

#### Updated `updateCategory` Function:
```javascript
// Validates:
- Max 10 tags allowed
- No duplicate prices
- All tags < threshold price

// Returns:
- 400 if validation fails with specific error message
- 200 with updated category object
```

**Key Validations:**
1. **Duplicate Check:** Ensures no two price tags have the same value
2. **Threshold Check:** All price tags must be strictly less than threshold
3. **Limit Check:** Maximum 10 price tags enforced

### 3. Frontend Form Component
**File:** `my-app/components/small-product-settings/small-product-form.tsx`

#### Features:
```typescript
// Form Libraries
- React Hook Form (Form state management)
- Zod (Validation with superRefine)
- shadcn/ui (UI Components only)

// Form Fields
- Category Select (dynamic category dropdown)
- Threshold Price Input (₹)
- Price Tags Management (add/remove up to 10)
```

#### Validation Schema:
```zod
smallProductFormSchema = z
  .object({
    categoryId: string (required)
    smallProductThreshold: number (>= 0.01)
    smallProductPriceTags: array of {price: number}
  })
  .superRefine((data, ctx) => {
    // Checks:
    1. No duplicate prices
    2. All tags < threshold
  })
```

#### UI Components Used (shadcn/ui only):
- `<Card>` - Container
- `<Label>` - Form labels
- `<Input>` - Number inputs
- `<Select>` / `<SelectTrigger>` - Category dropdown
- `<Button>` - Submit, Add, Remove
- `<Badge>` - Counter display (X/10)
- `<Alert>` / `<AlertDescription>` - Validation messages
- `<Spinner>` - Loading state

### 4. API Client
**File:** `my-app/lib/api-client.ts`

#### Added Endpoints:
```typescript
api.categories.list()          // GET /categories
api.categories.getById(id)     // GET /categories/:id
api.categories.create(data)    // POST /categories
api.categories.update(id, data) // PUT /categories/:id
api.categories.delete(id)      // DELETE /categories/:id
```

### 5. Settings Page Integration
**File:** `my-app/app/(dashboard)/settings/page.tsx`

#### Changes:
- Added `SmallProductForm` import
- Wrapped in admin-only check: `{user?.role === 'admin' && <SmallProductForm />}`
- Shows alert for non-admin users
- Added "Administration" section header

## User Flow

### Admin User Actions:

1. **Open Settings Page**
   - Navigate to `/dashboard/settings`
   - See "Administration" section (admin-only)

2. **Select Category**
   - Dropdown automatically loaded from database
   - Categories sorted by name

3. **Set Threshold Price**
   - Example: ₹100
   - Products below ₹100 are "small items"

4. **Create Price Tags**
   - Click "Add Price Tag" button
   - Enter prices (e.g., ₹10, ₹20, ₹50)
   - All must be less than threshold
   - Maximum 10 tags per category

5. **Validation Feedback**
   - Real-time validation as user types
   - Clear error messages for:
     - Duplicate prices
     - Price >= threshold
     - More than 10 tags

6. **Save Settings**
   - Click "Save Settings"
   - Toast notification on success/error
   - Category data updates in real-time

## Key Features

### 1. Dynamic Form Behavior
```
Category Selection
    ↓
Load threshold & tags
    ↓
Display form fields
    ↓
Real-time validation
```

### 2. Validation Rules
```
✓ Max 10 price tags
✓ All prices must be unique
✓ All prices < threshold
✓ Threshold must be > 0
✓ Category must be selected
```

### 3. Error Handling
```
- API errors → Toast notification
- Validation errors → Inline field errors
- Network errors → Error message display
- Category load → Loading spinner
```

### 4. State Management
```
- Form state: React Hook Form
- Categories list: Local component state
- Selected category: Derived from categoryId
- Loading states: Separate boolean flags
```

## Example Usage

### Setting up a Category with Small Product Prices:

```
1. Category: "Fruits & Vegetables"
2. Threshold: ₹100
3. Price Tags:
   - ₹10
   - ₹20
   - ₹50
   - ₹75

Result: Sellers can quick-add items as either:
- Exact product selection (normal mode)
- Quick mode: Select category + price tag + quantity
```

## Form Validation Examples

### ✓ Valid Configuration:
```javascript
{
  categoryId: "507f1f77bcf86cd799439011",
  smallProductThreshold: 100,
  smallProductPriceTags: [
    { price: 10 },
    { price: 20 },
    { price: 50 }
  ]
}
```

### ✗ Invalid - Duplicate Prices:
```javascript
{
  smallProductPriceTags: [
    { price: 10 },
    { price: 10 } // ERROR: Duplicate
  ]
}
```

### ✗ Invalid - Price >= Threshold:
```javascript
{
  smallProductThreshold: 100,
  smallProductPriceTags: [
    { price: 150 } // ERROR: 150 >= 100
  ]
}
```

### ✗ Invalid - Too Many Tags:
```javascript
{
  smallProductPriceTags: [
    // 11 tags... // ERROR: Max 10
  ]
}
```

## Component Composition

```
SettingsPage
├── Profile Information Card
├── Security Card
├── Logout Card
├── Account Information Card
└── Administration Section (Admin Only)
    └── SmallProductForm
        ├── Category Select
        ├── Threshold Input
        ├── Price Tags List
        ├── Add Price Tag Button
        ├── Validation Summary
        └── Save Settings Button
```

## Type Definitions

```typescript
interface Category {
  _id: string;
  name: string;
  smallProductThreshold?: number;
  smallProductPriceTags?: { price: number }[];
}

type SmallProductFormData = {
  categoryId: string;
  smallProductThreshold: number;
  smallProductPriceTags: { price: number }[];
};
```

## API Response Examples

### GET /categories
```json
{
  "categories": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Electronics",
      "smallProductThreshold": 500,
      "smallProductPriceTags": [
        { "price": 100 },
        { "price": 200 }
      ]
    }
  ]
}
```

### PUT /categories/:id
```json
{
  "smallProductThreshold": 100,
  "smallProductPriceTags": [
    { "price": 10 },
    { "price": 20 }
  ]
}
```

## Security & Access Control

### Admin-Only Access:
```typescript
{user?.role === 'admin' && <SmallProductForm />}
```

### Backend Validation:
- Category update endpoint should verify admin role
- Only admins can modify category settings

## Testing Checklist

- [ ] Load categories successfully
- [ ] Select each category and verify data loads
- [ ] Add price tags up to 10 limit
- [ ] Verify duplicate detection
- [ ] Verify threshold validation
- [ ] Test save functionality
- [ ] Verify error messages display
- [ ] Test with non-admin user (should not see form)
- [ ] Test loading states
- [ ] Test network error handling

## Future Enhancements

1. **Bulk Import:** CSV upload for multiple categories
2. **Price Tag Templates:** Reusable price tag sets
3. **Category Cloning:** Copy settings from one category
4. **Audit Log:** Track who changed what and when
5. **Analytics:** Usage statistics of price tags
6. **Batch Operations:** Update multiple categories

## Files Modified/Created

### Created:
- `my-app/components/small-product-settings/small-product-form.tsx`

### Modified:
- `inventory/backend/models/Category.js` (Added fields)
- `inventory/backend/controllers/categoryController.js` (Updated updateCategory)
- `my-app/lib/api-client.ts` (Added categories endpoints)
- `my-app/app/(dashboard)/settings/page.tsx` (Integrated form)

## Troubleshooting

### Issue: Categories not loading
**Solution:** Check API endpoint `/categories` is accessible

### Issue: Form doesn't show for admin users
**Solution:** Verify `user?.role === 'admin'` in auth context

### Issue: Save failing silently
**Solution:** Check browser console for API errors, verify network tab

### Issue: Validation not working
**Solution:** Ensure price values are numbers, not strings

## Dependencies

```json
{
  "react-hook-form": "^7.71.1",
  "zod": "^4.3.6",
  "@hookform/resolvers": "^5.2.2",
  "shadcn/ui": "^3.8.4",
  "lucide-react": "^0.563.0",
  "sonner": "^2.0.7"
}
```

All dependencies are already installed in the project.
