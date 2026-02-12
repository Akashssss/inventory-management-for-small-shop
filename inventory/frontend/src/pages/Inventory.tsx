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
import { Checkbox } from "@/components/ui/checkbox";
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

  // Define the Zod schema
  const productSchema = z.object({
    name: z.string().min(1, "Name is required"),
    image: z.string().optional(),
    costPrice: z.number().min(0, "Cost price must be positive"),
    sellingPrice: z.number().min(0, "Selling price must be positive"),
    unitType: z.enum(['piece', 'kg', 'gm', 'liter', 'ml'], { message: "Unit type is required" }),
    stock: z.number().min(0, "Stock must be non-negative"),
    lowStockAlert: z.number().min(0, "Low stock alert must be non-negative"),
    categories: z.array(z.string()).min(1, "At least one category is required"),
    isBoxBased: z.boolean(),
    piecesPerBox: z.number().min(1, "Pieces per box must be at least 1").optional(),
    boxCount: z.number().min(0, "Box count must be non-negative").optional(),
  });

  type ProductFormValues = z.infer<typeof productSchema>;

  const form = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      image: '',
      costPrice: 0,
      sellingPrice: 0,
      unitType: 'piece',
      stock: 0,
      lowStockAlert: 5,
      categories: [],
      isBoxBased: false,
      piecesPerBox: 0,
      boxCount: 0,
    }
  });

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

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    form.reset({
      name: product.name,
      image: product.image || '',
      costPrice: product.costPrice,
      sellingPrice: product.sellingPrice,
      unitType: product.unitType as 'piece' | 'kg' | 'gm' | 'liter' | 'ml',
      stock: product.stock,
      lowStockAlert: product.lowStockAlert || 5,
      categories: product.categories.map(c => c._id),
      isBoxBased: product.isBoxBased || false,
      piecesPerBox: product.piecesPerBox || 0,
      boxCount: product.boxCount || 0,
    });
    setIsModalOpen(true);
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

  const onSubmit = async (data: z.infer<typeof productSchema>) => {
    try {
      // Calculate total stock if box-based
      const totalStock = data.isBoxBased && data.piecesPerBox && data.boxCount 
        ? data.piecesPerBox * data.boxCount 
        : data.stock;
        
      const payload = {
        ...data,
        stock: totalStock,
        categories: data.categories
      };
      
      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, payload);
      } else {
        await api.post('/products', payload);
      }
      
      setIsModalOpen(false);
      form.reset();
      setEditingProduct(null);
      fetchData();
    } catch (err) {
      console.error(err);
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
          form.reset({
            name: '',
            image: '',
            costPrice: 0,
            sellingPrice: 0,
            unitType: 'piece',
            stock: 0,
            lowStockAlert: 5,
            categories: [],
            isBoxBased: false,
            piecesPerBox: 0,
            boxCount: 0,
          });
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
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Product Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="costPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cost Price (₹)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="sellingPrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Selling Price (₹)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="stock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stock Quantity</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="lowStockAlert"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Low Stock Alert</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="unitType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit Type</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="piece">Piece</SelectItem>
                        <SelectItem value="kg">Kilogram</SelectItem>
                        <SelectItem value="gm">Gram</SelectItem>
                        <SelectItem value="liter">Liter</SelectItem>
                        <SelectItem value="ml">Milliliter</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="categories"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select 
                      value={field.value[0] || ''} 
                      onValueChange={(value) => field.onChange([value])}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories.map(cat => (
                          <SelectItem key={cat._id} value={cat._id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isBoxBased"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <div className="space-y-1 leading-none">
                      <FormLabel>
                        Box-based Product
                      </FormLabel>
                    </div>
                  </FormItem>
                )}
              />

              {form.watch('isBoxBased') && (
                <div className="grid grid-cols-2 gap-4 p-4 border rounded-lg">
                  <FormField
                    control={form.control}
                    name="piecesPerBox"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pieces Per Box</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="boxCount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Total Boxes</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              <Button type="submit" className="w-full">
                {editingProduct ? 'Update Product' : 'Add Product'}
              </Button>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Inventory;