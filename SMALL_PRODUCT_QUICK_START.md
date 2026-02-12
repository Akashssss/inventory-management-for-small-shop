# Small Product Settings - Quick Start Guide

## For Administrators

### Accessing the Feature
1. Log in with **admin** credentials
2. Go to **Settings** page (`/dashboard/settings`)
3. Scroll down to find **"Administration"** section
4. You'll see **"Small Product Price Settings"** card

### Setting Up a Category

#### Step 1: Select a Category
```
Dropdown: "Select a category"
Options: All existing categories from database
```

#### Step 2: Set Threshold Price
```
Field: "Threshold Price (₹)"
Example: 100
Meaning: Products below ₹100 are "small items"
This determines which products can use quick-mode billing
```

#### Step 3: Add Price Tags
```
Button: "Add Price Tag"
Allows up to 10 tags per category
```

**Example Price Tags for ₹100 threshold:**
```
₹10  ← Seller can quick-pick for ₹10 items
₹20  ← Seller can quick-pick for ₹20 items
₹50  ← Seller can quick-pick for ₹50 items
₹75  ← Seller can quick-pick for ₹75 items
```

#### Step 4: Save
```
Click: "Save Settings"
Result: Toast notification shows success
```

## What Happens Next?

### In Billing Screen (Seller View)
When a seller goes to billing:
1. Clicks "Add Small Items" button
2. A sheet opens with categories
3. Selects "Fruits & Vegetables" (your configured category)
4. Sees price tags: **₹10 | ₹20 | ₹50 | ₹75**
5. Clicks a price tag (e.g., ₹20)
6. Enters quantity (e.g., 5 pieces)
7. System adds 5 items × ₹20 = ₹100 to bill

**This speeds up billing for small, frequently-sold items!**

## Real-World Examples

### Example 1: Street Food Stall
```
Category: "Snacks & Beverages"
Threshold: ₹50
Price Tags:
  ₹5   (Small packed snack)
  ₹10  (Beverage/Combo)
  ₹20  (Premium combo)
  ₹30  (Large pack)

Usage: Seller quickly adds 3x₹10 + 2x₹5 = ₹40
```

### Example 2: Grocery Store
```
Category: "Dairy & Eggs"
Threshold: ₹200
Price Tags:
  ₹20  (Single egg pack)
  ₹40  (Milk pouches)
  ₹75  (Yogurt container)
  ₹125 (Cheese block)
  ₹150 (Butter pack)

Usage: Quick-add without searching for exact product
```

### Example 3: Hardware Store
```
Category: "Small Tools"
Threshold: ₹500
Price Tags:
  ₹50   (Screwdriver)
  ₹100  (Wrench set)
  ₹250  (Power drill bits)
  ₹400  (Socket set)

Usage: Fast checkout for bulk small items
```

## Validation & Error Messages

### ✓ What's Valid?
```
✓ Threshold: ₹100
✓ Tags: ₹10, ₹20, ₹50
  (All less than threshold)

✓ Threshold: ₹50
✓ Tags: ₹5, ₹10, ₹25, ₹30
  (Different prices, max 10)

✓ Empty tags are OK
  (Optional to set price tags)
```

### ✗ What's Invalid?

**Duplicate Prices:**
```
Tags: ₹10, ₹10  ❌
Error: "Duplicate price tags are not allowed"
```

**Price >= Threshold:**
```
Threshold: ₹100
Tags: ₹100  ❌
Error: "All price tags must be less than threshold ₹100"
```

**Too Many Tags:**
```
Tags: 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11  ❌
Error: "Maximum 10 price tags allowed"
```

## Configuration Summary

The form shows real-time summary:
```
Configuration Summary:
- Threshold: ₹100
- Price Tags: ₹10, ₹20, ₹50
- Validation: All tags < ₹100 ✓
```

## Tips & Best Practices

### ✅ DO:
- Create tags for **frequently sold items**
- Use **round numbers** (₹10, ₹25, ₹50)
- Set **realistic threshold** (based on category)
- **Review periodically** (quarterly)
- Consider **seasonal items**

### ❌ DON'T:
- Create **duplicate prices**
- Set tags **equal or above threshold**
- Create **more than 10 tags** (confuses sellers)
- Set **very low threshold** (defeats purpose)
- Create **unnecessary granularity** (₹10.50, ₹10.75)

## Category Without Small Products

If you don't want quick-pick for a category:
```
Option 1: Don't set threshold (leave at 0/default)
Option 2: Create category without any price tags

Result: Category won't appear in "Add Small Items" sheet
```

## Modifying Existing Settings

### Update Price Tags:
1. Go to Settings → Small Product Price Settings
2. Select category
3. Form auto-loads current settings
4. Modify price tags
5. Click "Save Settings"

### Remove a Price Tag:
1. Click **trash icon** next to the tag
2. Tag is removed from list
3. Save settings

### Remove All Price Tags:
1. Remove all tags one by one
2. Save with empty list
3. Category no longer appears for quick-pick

## Viewing Current Configuration

**Display Area:**
```
- Selected Category Name
- Current Threshold Price
- List of all price tags
- Counter showing X/10 tags used
```

**Where to Check:**
1. Go to Settings
2. Select category in dropdown
3. Form auto-populates all current settings
4. Displayed in "Configuration Summary" section

## Common Scenarios

### Scenario 1: Add New Price Category
```
1. Create new category in Product Management
2. Go to Settings → Small Product Price Settings
3. Select the new category
4. Set threshold and price tags
5. Save
→ Now available in Billing → Add Small Items
```

### Scenario 2: Update Existing Setup
```
1. Category: "Fruits" (existing)
2. Current threshold: ₹50
3. Want to change to: ₹75
4. Go to Settings, select category
5. Change threshold to ₹75
6. Update price tags if needed (must be <₹75)
7. Save
→ Sellers see updated pricing in billing
```

### Scenario 3: Seasonal Update
```
Winter → Summer Transition
1. Update "Seasonal Produce" category
2. Add new price tags for summer items
3. Remove tags for winter items
4. Save changes
→ Immediate update for all sellers
```

## Troubleshooting

### Problem: Can't see the form
```
Check: Are you logged in as admin?
→ Only admins see "Administration" section
```

### Problem: Categories not showing
```
Check: Is API running?
→ Ensure backend server is accessible
→ Check network tab for /categories request
```

### Problem: Can't save changes
```
Check: 
- All price tags < threshold? ✓
- No duplicate prices? ✓
- Max 10 tags? ✓
- Category selected? ✓
→ If all OK, check browser console for errors
```

### Problem: Form keeps loading
```
Check: Network connectivity
→ Refresh page
→ Check if backend is responding
```

## Performance Notes

- **Load:** Categories load once on page open (~1-2 sec)
- **Save:** Price tag updates save instantly (async)
- **Search:** No search needed (dropdown shows all)
- **Scaling:** Works efficiently up to 1000+ categories

## Integration with Billing

### How Small Products Work:
```
Workflow:

Seller opens Billing Screen
    ↓
Clicks "Add Small Items" button
    ↓
Sheet opens with admin-configured categories
    ↓
Selects category → sees price tags
    ↓
Clicks price tag → enters quantity
    ↓
System auto-calculates: quantity × price
    ↓
Added to bill (optionally marked as quick-add)
    ↓
Admin can review in Reconciliation tab
```

## Next Steps

1. ✅ **Configure Categories** - Set up price thresholds
2. ✅ **Test with Sellers** - Have multiple sellers try billing
3. ✅ **Review & Adjust** - Monitor if prices are optimal
4. ✅ **Rollout** - Make available to all sellers
5. ✅ **Monitor** - Check reconciliation reports

---

**Need Help?** Check the detailed implementation guide in `SMALL_PRODUCT_SETTINGS_GUIDE.md`
