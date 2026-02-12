# Small Product Settings - Technical Reference

## API Endpoints

### GET /categories
Retrieve all categories with optional pagination and filtering.

**Request:**
```http
GET /categories?page=1&limit=100&search=fruit&sortBy=name&sortOrder=asc
```

**Response:**
```json
{
  "categories": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Fruits & Vegetables",
      "description": "Fresh produce",
      "hasSmallProducts": true,
      "smallProductCount": 15,
      "smallProductThreshold": 100,
      "smallProductPriceTags": [
        { "price": 10 },
        { "price": 20 },
        { "price": 50 }
      ],
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-02-12T14:22:00Z"
    }
  ],
  "pagination": {
    "total": 45,
    "page": 1,
    "limit": 100,
    "totalPages": 1
  }
}
```

### GET /categories/:id
Retrieve a single category.

**Request:**
```http
GET /categories/507f1f77bcf86cd799439011
```

**Response:**
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "name": "Fruits & Vegetables",
  "smallProductThreshold": 100,
  "smallProductPriceTags": [
    { "price": 10 },
    { "price": 20 },
    { "price": 50 },
    { "price": 75 }
  ]
}
```

### PUT /categories/:id
Update category including small product settings.

**Request:**
```http
PUT /categories/507f1f77bcf86cd799439011
Content-Type: application/json

{
  "name": "Fruits & Vegetables",
  "description": "Fresh seasonal produce",
  "smallProductThreshold": 150,
  "smallProductPriceTags": [
    { "price": 10 },
    { "price": 25 },
    { "price": 50 },
    { "price": 100 }
  ]
}
```

**Success Response (200):**
```json
{
  "_id": "507f1f77bcf86cd799439011",
  "name": "Fruits & Vegetables",
  "smallProductThreshold": 150,
  "smallProductPriceTags": [
    { "price": 10 },
    { "price": 25 },
    { "price": 50 },
    { "price": 100 }
  ],
  "updatedAt": "2024-02-12T14:30:00Z"
}
```

**Error Responses:**

```json
// Duplicate prices
{
  "error": "Duplicate price tags are not allowed",
  "statusCode": 400
}

// Price >= Threshold
{
  "error": "Price tag 150 must be less than threshold 150",
  "statusCode": 400
}

// Too many tags
{
  "error": "Maximum 10 price tags allowed",
  "statusCode": 400
}

// Category not found
{
  "error": "Category not found",
  "statusCode": 404
}
```

### POST /categories
Create a new category.

**Request:**
```http
POST /categories
Content-Type: application/json

{
  "name": "Electronics",
  "description": "Electronic items",
  "smallProductThreshold": 500,
  "smallProductPriceTags": [
    { "price": 100 },
    { "price": 250 }
  ]
}
```

**Response:**
```json
{
  "_id": "507f1f77bcf86cd799439012",
  "name": "Electronics",
  "smallProductThreshold": 500,
  "smallProductPriceTags": [
    { "price": 100 },
    { "price": 250 }
  ]
}
```

### DELETE /categories/:id
Delete a category.

**Request:**
```http
DELETE /categories/507f1f77bcf86cd799439011
```

**Response:**
```json
{
  "message": "Category removed"
}
```

## Database Schema

### Category Model

```javascript
{
  _id: ObjectId,
  name: {
    type: String,
    required: true,
    unique: true,
    maxlength: 100
  },
  description: {
    type: String,
    maxlength: 500
  },
  hasSmallProducts: {
    type: Boolean,
    default: false
  },
  smallProductCount: {
    type: Number,
    default: 0
  },
  smallProductThreshold: {
    type: Number,
    default: 0,
    min: 0,
    description: "Price threshold for categorizing small products"
  },
  smallProductPriceTags: {
    type: [{
      price: {
        type: Number,
        required: true,
        min: 0
      },
      _id: false
    }],
    default: [],
    validate: {
      validator: function(tags) {
        // Max 10 tags
        if (tags.length > 10) return false;
        // No duplicates
        const prices = tags.map(t => t.price);
        return prices.length === new Set(prices).size;
      },
      message: "Cannot have more than 10 price tags or duplicate prices"
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}
```

## Frontend Types

### TypeScript Interfaces

```typescript
// Category from database
interface Category {
  _id: string;
  name: string;
  description?: string;
  hasSmallProducts: boolean;
  smallProductCount: number;
  smallProductThreshold?: number;
  smallProductPriceTags?: Array<{
    price: number;
  }>;
  createdAt?: string;
  updatedAt?: string;
}

// Form data
type SmallProductFormData = {
  categoryId: string;
  smallProductThreshold: number;
  smallProductPriceTags: Array<{
    price: number;
  }>;
};

// API Response
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code?: string;
  };
}
```

## Frontend Code Examples

### Using the Form Component

```tsx
import { SmallProductForm } from '@/components/small-product-settings/small-product-form';

export default function AdminSettings() {
  const handleSuccess = () => {
    console.log('Settings saved successfully');
    // Refresh data if needed
  };

  return (
    <div>
      <SmallProductForm onSuccess={handleSuccess} />
    </div>
  );
}
```

### Using the API Client

```typescript
// Fetch categories
const response = await api.categories.list(1, 50);
if (response.success) {
  const categories = response.data?.categories || [];
}

// Update category
const updateResponse = await api.categories.update(categoryId, {
  smallProductThreshold: 100,
  smallProductPriceTags: [
    { price: 10 },
    { price: 20 }
  ]
});

if (updateResponse.success) {
  console.log('Updated:', updateResponse.data);
} else {
  console.error('Error:', updateResponse.error?.message);
}
```

### Zod Schema Reference

```typescript
import { z } from 'zod';

const priceTagSchema = z.object({
  price: z.number().min(0.01, 'Price must be greater than 0'),
});

const smallProductFormSchema = z
  .object({
    categoryId: z.string().min(1, 'Category is required'),
    smallProductThreshold: z.number().min(0.01, 'Threshold must be greater than 0'),
    smallProductPriceTags: z
      .array(priceTagSchema)
      .max(10, 'Maximum 10 price tags allowed'),
  })
  .superRefine((data, ctx) => {
    // Duplicate check
    const prices = data.smallProductPriceTags.map((t) => t.price);
    if (new Set(prices).size !== prices.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['smallProductPriceTags'],
        message: 'Duplicate price tags are not allowed',
      });
    }

    // Threshold check
    for (const tag of data.smallProductPriceTags) {
      if (tag.price >= data.smallProductThreshold) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['smallProductPriceTags'],
          message: `All price tags must be less than threshold ₹${data.smallProductThreshold}`,
        });
        break;
      }
    }
  });
```

### React Hook Form Usage

```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

const MyComponent = () => {
  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<SmallProductFormData>({
    resolver: zodResolver(smallProductFormSchema),
    defaultValues: {
      categoryId: '',
      smallProductThreshold: 0,
      smallProductPriceTags: [],
    },
  });

  const threshold = watch('smallProductThreshold');

  const onSubmit = async (data: SmallProductFormData) => {
    try {
      const response = await api.categories.update(data.categoryId, {
        smallProductThreshold: data.smallProductThreshold,
        smallProductPriceTags: data.smallProductPriceTags,
      });

      if (response.success) {
        // Handle success
      } else {
        // Handle error
      }
    } catch (error) {
      // Handle exception
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {/* Form fields */}
    </form>
  );
};
```

## Backend Validation Code

### Controller Validation

```javascript
// In categoryController.js - updateCategory function
const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    // Validate small product threshold and price tags
    if (req.body.smallProductThreshold !== undefined) {
      category.smallProductThreshold = req.body.smallProductThreshold;
    }

    if (req.body.smallProductPriceTags !== undefined) {
      const priceTags = req.body.smallProductPriceTags || [];

      // Max 10 tags
      if (priceTags.length > 10) {
        return res.status(400).json({ message: 'Maximum 10 price tags allowed' });
      }

      // No duplicates
      const prices = priceTags.map(tag => tag.price);
      if (new Set(prices).size !== prices.length) {
        return res.status(400).json({ message: 'Duplicate price tags are not allowed' });
      }

      // All prices < threshold
      const threshold = req.body.smallProductThreshold || category.smallProductThreshold;
      for (const tag of priceTags) {
        if (tag.price >= threshold) {
          return res.status(400).json({
            message: `Price tag ${tag.price} must be less than threshold ${threshold}`
          });
        }
      }

      category.smallProductPriceTags = priceTags;
    }

    const updatedCategory = await category.save();
    return res.json(updatedCategory);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
```

## Testing Guide

### Unit Test Example

```javascript
describe('Category Small Product Settings', () => {
  it('should validate price tags', async () => {
    const validData = {
      smallProductThreshold: 100,
      smallProductPriceTags: [
        { price: 10 },
        { price: 50 }
      ]
    };

    const category = await Category.create(validData);
    expect(category.smallProductThreshold).toBe(100);
    expect(category.smallProductPriceTags).toHaveLength(2);
  });

  it('should reject duplicate prices', async () => {
    const invalidData = {
      smallProductThreshold: 100,
      smallProductPriceTags: [
        { price: 10 },
        { price: 10 } // Duplicate
      ]
    };

    expect(() => {
      Category.create(invalidData);
    }).toThrow('Cannot have more than 10 price tags or duplicate prices');
  });

  it('should reject price >= threshold', async () => {
    const invalidData = {
      smallProductThreshold: 100,
      smallProductPriceTags: [
        { price: 150 } // >= threshold
      ]
    };

    expect(() => {
      Category.create(invalidData);
    }).toThrow();
  });
});
```

### Integration Test Example

```typescript
import { api } from '@/lib/api-client';

describe('SmallProductForm', () => {
  it('should save settings successfully', async () => {
    const categoryId = '507f1f77bcf86cd799439011';
    const updateData = {
      smallProductThreshold: 100,
      smallProductPriceTags: [
        { price: 10 },
        { price: 20 }
      ]
    };

    const response = await api.categories.update(categoryId, updateData);
    expect(response.success).toBe(true);
    expect(response.data?.smallProductThreshold).toBe(100);
  });

  it('should reject invalid data', async () => {
    const categoryId = '507f1f77bcf86cd799439011';
    const invalidData = {
      smallProductThreshold: 100,
      smallProductPriceTags: [
        { price: 100 }, // >= threshold
        { price: 100 }  // duplicate
      ]
    };

    const response = await api.categories.update(categoryId, invalidData);
    expect(response.success).toBe(false);
    expect(response.error).toBeDefined();
  });
});
```

## Performance Considerations

### Query Optimization

```javascript
// Index categories by name for faster lookup
db.categories.createIndex({ name: 1 });

// Optional: Index for hasSmallProducts for quick filtering
db.categories.createIndex({ hasSmallProducts: 1 });
```

### Caching Strategy

```typescript
// Cache categories in frontend
const [cachedCategories, setCachedCategories] = useState<Category[]>([]);
const [cacheExpiry, setCacheExpiry] = useState<number>(0);

const fetchCategories = async () => {
  const now = Date.now();
  if (cachedCategories.length > 0 && now < cacheExpiry) {
    return cachedCategories;
  }

  const response = await api.categories.list();
  setCachedCategories(response.data?.categories || []);
  setCacheExpiry(now + 5 * 60 * 1000); // 5 minutes
  return cachedCategories;
};
```

## Error Handling Patterns

### Frontend Error Handler

```typescript
const handleError = (error: any) => {
  if (error.response?.status === 400) {
    // Validation error
    toast.error(error.response.data.message);
  } else if (error.response?.status === 404) {
    // Not found
    toast.error('Category not found');
  } else if (error.response?.status === 500) {
    // Server error
    toast.error('Server error. Please try again later.');
  } else {
    // Network error
    toast.error('Network error. Check your connection.');
  }
};
```

### Backend Error Handler

```javascript
const handleCategoryUpdate = async (req, res, next) => {
  try {
    // Validation logic...
    
    const updatedCategory = await category.save();
    res.json(updatedCategory);
  } catch (validationError) {
    if (validationError.name === 'ValidationError') {
      return res.status(400).json({
        message: validationError.message,
        errors: Object.values(validationError.errors)
      });
    }
    
    // Handle other errors
    next(validationError);
  }
};
```

---

For more information, see `SMALL_PRODUCT_SETTINGS_GUIDE.md`
