import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Package as PackageIcon } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AdvancedDataTable } from '@/components/data-table/advanced-data-table';
import { createColumnHelper } from '@tanstack/react-table';
import api from '../lib/api';
import { cn } from '../lib/utils';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';

interface Category {
  _id: string;
  name: string;
}

interface Product {
  _id: string;
  name: string;
  image?: string;
  categories: Category[];
  costPrice: number;
  sellingPrice: number;
  unitType: string;
  stock: number;
  lowStockAlert: number;
  isSmallProduct: boolean;
  isActive: boolean;
  isBoxBased: boolean;
  piecesPerBox: number;
  boxCount: number;
}

const columnHelper = createColumnHelper<Product>();

const Inventory: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Define the Zod schema
  const productSchema = z.object({
    name: z.string().min(1, "Name is required"),
    image: z.string().optional(),
    costPrice: z.number().min(0, "Cost price must be positive").or(z.string().min(1, "Cost price is required")),
    sellingPrice: z.number().min(0, "Selling price must be positive").or(z.string().min(1, "Selling price is required")),
    unitType: z.enum(['piece', 'kg', 'gm', 'liter', 'ml']),
    stock: z.number().min(0, "Stock must be non-negative").or(z.string()),
    lowStockAlert: z.number().min(0, "Low stock alert must be non-negative").or(z.string()),
    categories: z.array(z.string()).min(1, "At least one category is required"),
    isBoxBased: z.boolean(),
    piecesPerBox: z.number().min(1, "Pieces per box must be at least 1").optional(),
    boxCount: z.number().min(0, "Box count must be non-negative").optional(),
    forceSmallProduct: z.boolean(),
  });

  type ProductFormValues = z.infer<typeof productSchema>;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        api.get('/products?limit=1000'),
        api.get('/categories?limit=1000')
      ]);
      setProducts(productsRes.data.products || productsRes.data);
      setCategories(categoriesRes.data.categories || categoriesRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await api.delete(`/products/${id}`);
        fetchData();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.categories.some(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const columns: any = [
    columnHelper.accessor('name', {
      header: 'Product',
      cell: info => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-muted flex items-center justify-center overflow-hidden">
            {info.row.original.image ? (
              <img src={info.row.original.image} alt={info.getValue()} className="w-full h-full object-cover" />
            ) : (
              <PackageIcon className="w-5 h-5 text-muted-foreground" />
            )}
          </div>
          <div>
            <div className="font-medium">{info.getValue()}</div>
            <div className="text-xs text-muted-foreground">
              {info.row.original.categories.map(c => c.name).join(', ')}
            </div>
          </div>
        </div>
      ),
    }),
    columnHelper.accessor('categories', {
      header: 'Category',
      cell: info => (
        <div className="flex flex-wrap gap-1">
          {info.getValue().map(cat => (
            <Badge key={cat._id} variant="secondary" className="text-xs">
              {cat.name}
            </Badge>
          ))}
        </div>
      ),
    }),
    columnHelper.accessor('costPrice', {
      header: 'Price (CP/SP)',
      cell: info => (
        <div>
          <span className="text-muted-foreground">₹{info.row.original.costPrice}</span>
          <span className="mx-1">/</span>
          <span className="font-bold text-primary">₹{info.row.original.sellingPrice}</span>
        </div>
      ),
    }),
    columnHelper.accessor('stock', {
      header: 'Stock',
      cell: info => {
        const stock = info.getValue();
        const lowStockAlert = info.row.original.lowStockAlert || 5;
        return (
          <div className={cn(
            "font-bold",
            stock <= lowStockAlert ? "text-destructive" : "text-success-interactive"
          )}>
            {stock} {info.row.original.unitType}
            {stock <= lowStockAlert && (
              <Badge variant="destructive" className="ml-2 text-[8px]">
                LOW
              </Badge>
            )}
          </div>
        );
      },
    }),
    columnHelper.accessor('unitType', {
      header: 'Type',
      cell: info => (
        <Badge variant="outline" className="capitalize">
          {info.getValue()}
        </Badge>
      ),
    }),
    columnHelper.accessor('_id', {
      header: 'Actions',
      cell: info => (
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleEdit(info.row.original)}
          >
            <Edit2 className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => handleDelete(info.row.original._id)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
    }),
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Inventory</h2>
          <p className="text-muted-foreground">Manage your products and stock levels</p>
        </div>
        <Button onClick={() => {
          setEditingProduct(null);
          resetForm();
          setIsModalOpen(true);
        }}>
          <Plus className="w-4 h-4 mr-2" />
          Add Product
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Products</CardTitle>
        </CardHeader>
        <CardContent>
          <AdvancedDataTable
            columns={columns}
            data={filteredProducts}
            loading={loading}
            searchPlaceholder="Search products..."
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            pageSize={10}
          />
        </CardContent>
      </Card>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingProduct ? 'Edit Product' : 'Add New Product'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product Name</Label>
                <Input
                  id="name"
                  required
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  value={formData.categories[0] || ''}
                  onValueChange={value => setFormData({...formData, categories: [value]})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat._id} value={cat._id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="costPrice">Cost Price (₹)</Label>
                <Input
                  id="costPrice"
                  type="number"
                  required
                  value={formData.costPrice}
                  onChange={e => setFormData({...formData, costPrice: Number(e.target.value)})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sellingPrice">Selling Price (₹)</Label>
                <Input
                  id="sellingPrice"
                  type="number"
                  required
                  value={formData.sellingPrice}
                  onChange={e => setFormData({...formData, sellingPrice: Number(e.target.value)})}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="stock">Stock Quantity</Label>
                <Input
                  id="stock"
                  type="number"
                  required
                  value={formData.stock}
                  onChange={e => setFormData({...formData, stock: Number(e.target.value)})}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lowStock">Low Stock Alert</Label>
                <Input
                  id="lowStock"
                  type="number"
                  required
                  value={formData.lowStockAlert}
                  onChange={e => setFormData({...formData, lowStockAlert: Number(e.target.value)})}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="unitType">Unit Type</Label>
              <Select
                value={formData.unitType}
                onValueChange={value => setFormData({...formData, unitType: value})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="piece">Piece</SelectItem>
                  <SelectItem value="kg">Kilogram</SelectItem>
                  <SelectItem value="gm">Gram</SelectItem>
                  <SelectItem value="liter">Liter</SelectItem>
                  <SelectItem value="ml">Milliliter</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Saving...' : editingProduct ? 'Update Product' : 'Add Product'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Inventory;