# Small Product Settings - Integration Points & Architecture

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         Admin User                              │
│                                                                 │
│                    ↓ Navigate to Settings                       │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                    Settings Page                                │
│           /dashboard/settings/page.tsx                          │
│                                                                 │
│         ┌─────────────────────────────────────────┐            │
│         │  SmallProductForm Component             │            │
│         ├─────────────────────────────────────────┤            │
│         │ - Load Categories                       │            │
│         │ - Form State (RHF + Zod)               │            │
│         │ - Real-time Validation                 │            │
│         │ - Price Tag Management                 │            │
│         └─────────────────────────────────────────┘            │
│                                                                 │
│                    ↓                                             │
├─────────────────────────────────────────────────────────────────┤
│                    API Client Layer                             │
│              lib/api-client.ts                                  │
│                                                                 │
│         api.categories.list()                                   │
│         api.categories.update(id, data)                        │
│                                                                 │
│                    ↓ HTTP Request                               │
├─────────────────────────────────────────────────────────────────┤
│                  Backend API Server                             │
│           /categories (Express Routes)                          │
│                                                                 │
│         ┌─────────────────────────────────────────┐            │
│         │  categoryController.js                  │            │
│         ├─────────────────────────────────────────┤            │
│         │ - getCategories()                       │            │
│         │ - updateCategory()                      │            │
│         │ - Validation Logic                      │            │
│         │ - Error Handling                        │            │
│         └─────────────────────────────────────────┘            │
│                                                                 │
│                    ↓ Internal Call                              │
├─────────────────────────────────────────────────────────────────┤
│                   MongoDB Database                              │
│                                                                 │
│         ┌─────────────────────────────────────────┐            │
│         │  Category Model                         │            │
│         ├─────────────────────────────────────────┤            │
│         │ - _id: ObjectId                         │            │
│         │ - name: String                          │            │
│         │ - smallProductThreshold: Number         │            │
│         │ - smallProductPriceTags: Array          │            │
│         │ - Validation Rules (Schema-level)       │            │
│         │ - Indexes for Performance               │            │
│         └─────────────────────────────────────────┘            │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Component Hierarchy

```
SettingsPage
├── Header (Title & Description)
├── ProfileCard
│   ├── ProfileInfo
│   └── EditDialog
├── SecurityCard
│   └── ChangePasswordDialog
├── LogoutCard
├── AccountInfoCard
│
└── Administration Section (Admin Only)
    ├── Section Title
    └── SmallProductForm
        ├── CategorySelect
        │   └── SelectTrigger
        │       └── SelectContent
        │           └── SelectItems (Mapped from categories)
        ├── ThresholdInput
        │   └── Input (Number)
        ├── PriceTagsSection
        │   ├── Label + Badge (X/10)
        │   ├── PriceTagsList (FieldArray)
        │   │   └── PriceTagItem (Repeating)
        │   │       ├── Input (Number)
        │   │       └── RemoveButton
        │   ├── AddTagButton
        │   ├── ValidationAlert
        │   └── ConfigurationSummary
        └── SaveButton
```

## Data Flow Diagram

### Flow 1: Load Categories

```
Component Mounts
        ↓
useEffect Hook
        ↓
api.categories.list()
        ↓
Backend: GET /categories
        ↓
Fetch from MongoDB
        ↓
Return categories array
        ↓
setCategories(data)
        ↓
Render category dropdown
```

### Flow 2: Update Settings

```
Admin selects category
        ↓
categoryId watched by RHF
        ↓
Form pre-populates with existing values
        ↓
Admin modifies threshold/tags
        ↓
Real-time Zod validation
        ↓
Admin clicks "Save Settings"
        ↓
handleSubmit → onSubmit function
        ↓
api.categories.update(id, {
  smallProductThreshold,
  smallProductPriceTags
})
        ↓
Backend validates again
        ↓
MongoDB saves document
        ↓
Return updated category
        ↓
Update local state
        ↓
Toast notification
```

### Flow 3: Validation

```
User types value
        ↓
onChange event
        ↓
RHF field update
        ↓
watch() detects change
        ↓
Zod schema validation
        ↓
superRefine() checks:
  - Duplicates?
  - Price < Threshold?
        ↓
Error object created
        ↓
Component renders error message
        ↓
Submit button state updates
```

## File Dependency Graph

```
settings/page.tsx
├── imports SmallProductForm
└── uses useAuth()
    
SmallProductForm
├── imports:
│   ├── react-hook-form (useForm, useFieldArray, Controller)
│   ├── zod (z object fields)
│   ├── @hookform/resolvers (zodResolver)
│   ├── shadcn/ui components (Card, Label, Input, Select, Button, Badge, Alert)
│   ├── lucide-react (Plus, Trash2, AlertCircle)
│   ├── sonner (toast)
│   └── api-client (api.categories)
│
└── types:
    ├── Category interface
    ├── SmallProductFormData
    └── SmallProductFormProps
```

## State Management Strategy

### Local Component State

```typescript
const [categories, setCategories] = useState<Category[]>([]);
  Purpose: Store all loaded categories
  Updated: Once on mount, when form saves

const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  Purpose: Track currently selected category
  Updated: When categoryId changes

const [loading, setLoading] = useState(true);
  Purpose: Show loading spinner while fetching categories
  Updated: During API call

const [submitting, setSubmitting] = useState(false);
  Purpose: Disable submit button while saving
  Updated: During form submission
```

### React Hook Form State

```typescript
const { control, register, handleSubmit, watch, setValue, formState: { errors } } = useForm()

control: Used with Controller for complex fields
register: Used for simple input fields with validation
handleSubmit: Wraps form submission
watch: Monitors field changes in real-time
setValue: Programmatically sets field values
errors: Contains validation error messages
```

### Field Array State

```typescript
const { fields, append, remove } = useFieldArray({
  control,
  name: 'smallProductPriceTags'
});

fields: Array of price tag objects {id, price}
append: Add new price tag to array
remove: Delete price tag by index
```

## Validation Flow

### Zod Schema Layers

```
Layer 1: Individual Field Validation
  ├── categoryId: string, min length 1
  ├── smallProductThreshold: number, min 0.01
  └── smallProductPriceTags[].price: number, min 0.01

Layer 2: Object-level Validation (superRefine)
  ├── Check for duplicate prices
  └── Check all prices < threshold

Layer 3: Backend Validation (categoryController.js)
  ├── Re-validate all conditions
  ├── Check max 10 tags
  ├── Check no duplicates
  └── Check threshold enforcement
```

## Error Handling Strategy

### Frontend Error Handling

```typescript
try {
  const res = await api.categories.update(...)
  
  if (res.success) {
    // Success path
    toast.success('Small product settings updated successfully')
  } else {
    // API returned error
    toast.error(res.error?.message || 'Failed to update settings')
  }
} catch (error) {
  // Network or other errors
  toast.error(error instanceof Error ? error.message : 'An error occurred')
}
```

### Validation Error Handling

```typescript
// Zod provides detailed error messages
errors.smallProductThreshold?.message
errors.smallProductPriceTags?.message

// Display inline near form field
{errors.smallProductThreshold && (
  <p className="text-sm text-red-500">
    {errors.smallProductThreshold.message}
  </p>
)}
```

### Backend Error Handling

```javascript
if (priceTags.length > 10) {
  return res.status(400).json({ message: 'Maximum 10 price tags allowed' })
}

if (new Set(prices).size !== prices.length) {
  return res.status(400).json({ message: 'Duplicate price tags are not allowed' })
}

if (tag.price >= threshold) {
  return res.status(400).json({ message: `Price tag must be less than threshold` })
}
```

## API Integration Points

### Frontend API Client

```typescript
// In lib/api-client.ts
api.categories = {
  list: (page, limit) => apiCall(`/categories?page=${page}&limit=${limit}`),
  update: (id, data) => apiCall(`/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
}
```

### Backend Routes

```javascript
// In backend/routes/categoryRoutes.js
router.get('/categories', getCategories)
router.put('/categories/:id', updateCategory)
```

### Database Operations

```javascript
// In models/Category.js
Category.find({}).sort({name: 1}).exec()
Category.findById(id).exec()
category.save()  // Triggers validation
```

## Performance Optimization Points

### Frontend Optimizations

```typescript
// 1. Cache categories after first load
const [cachedCategories, setCachedCategories] = useState<Category[]>([])
const [cacheExpiry, setCacheExpiry] = useState<number>(0)

// 2. Debounce field updates
const debouncedValidation = useDebouncedCallback((value) => {
  // Validate price
}, 300)

// 3. Lazy load categories on demand
const [categories, setCategories] = useState<Category[]>([])
// Only fetch once on component mount
```

### Backend Optimizations

```javascript
// 1. Index on frequently queried fields
db.categories.createIndex({ name: 1 })

// 2. Return only needed fields
Category.find({}, 'name smallProductThreshold smallProductPriceTags')

// 3. Limit pagination
const limit = Math.min(Number(limit), 100)
```

## Security Integration Points

### Authentication

```typescript
// In settings/page.tsx
const { user } = useAuth()

// Admin-only check
{user?.role === 'admin' && <SmallProductForm />}
```

### Authorization

```javascript
// Backend should verify admin role
router.put('/categories/:id', 
  authenticateToken,  // Verify logged in
  authorizeAdmin,     // Verify admin role
  updateCategory
)
```

### Input Validation

```typescript
// Frontend: Zod schema validates all inputs
const smallProductFormSchema = z.object({
  // Zod ensures type safety
})

// Backend: Re-validates all inputs
if (priceTags.length > 10) return res.status(400)
```

## Monitoring & Logging Integration

### Frontend Logging Points

```typescript
// Log successful saves
console.log('Category updated:', response.data)

// Log validation errors
console.error('Validation failed:', errors)

// Log API errors
console.error('API error:', response.error)
```

### Backend Logging Points

```javascript
// Log category updates
logger.info(`Category ${categoryId} updated by ${userId}`)

// Log validation failures
logger.warn(`Validation failed for ${categoryId}: ${errorMessage}`)

// Log performance metrics
console.time('category-update')
// ... update logic
console.timeEnd('category-update')
```

## Testing Integration Points

### Unit Tests (Components)

```typescript
// Test SmallProductForm
describe('SmallProductForm', () => {
  it('loads categories on mount', () => {
    // Mock api.categories.list()
    // Verify categories are displayed
  })

  it('validates duplicate prices', () => {
    // Add two tags with same price
    // Verify error message
  })
})
```

### Integration Tests (API)

```javascript
describe('Category API', () => {
  it('updates category with settings', () => {
    // POST to /categories/:id
    // Verify MongoDB updated
  })

  it('rejects invalid settings', () => {
    // POST with duplicate prices
    // Verify 400 response
  })
})
```

### E2E Tests (Full Flow)

```typescript
describe('Small Product Settings Flow', () => {
  it('admin can configure small product prices', () => {
    // 1. Go to settings
    // 2. Select category
    // 3. Enter settings
    // 4. Save
    // 5. Verify saved in database
  })
})
```

## Scaling Considerations

### Current Capacity

```
Categories:       Up to 1,000 (no perf impact)
Price Tags:       Max 10 per category (enforced)
Users:            Unlimited read access
Concurrent Edits: Single admin (no locking needed)
```

### When Scaling

```
If > 1,000 categories:
  - Add category search/filter
  - Implement pagination
  - Add database indexes

If many concurrent updates:
  - Implement optimistic locking
  - Add transaction support
  - Consider event sourcing

If performance degrades:
  - Implement caching (Redis)
  - Add database replication
  - Monitor query performance
```

## Deployment Checklist

```
Frontend:
  ☐ Build successful (npm run build)
  ☐ No TypeScript errors
  ☐ No linting errors
  ☐ Components render correctly
  ☐ API client configured correctly

Backend:
  ☐ Routes registered
  ☐ Middleware configured
  ☐ Database connected
  ☐ Validation logic tested
  ☐ Error handling working

Database:
  ☐ Category collection exists
  ☐ Indexes created
  ☐ Schema validated
  ☐ Backups configured

Environment:
  ☐ .env variables set
  ☐ API URLs correct
  ☐ Database connection string verified
  ☐ SSL/TLS configured
```

---

This architecture ensures:
✓ Clean separation of concerns
✓ Maintainable code structure
✓ Scalable design
✓ Robust error handling
✓ Secure implementation
✓ Testable components
