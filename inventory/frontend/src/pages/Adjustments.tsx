import React, { useState, useEffect } from 'react';
import { 
  Zap, 
  Search,
  Package,
  Calendar,
  ArrowRight
} from 'lucide-react';
import api from '../lib/api';
import { format } from 'date-fns';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";

interface Adjustment {
  _id: string;
  order: any;
  category: { _id: string, name: string };
  price: number;
  quantity: number;
  seller: { _id: string, name: string };
  status: 'pending' | 'resolved';
  createdAt: string;
}

const Adjustments: React.FC = () => {
  const [adjustments, setAdjustments] = useState<Adjustment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAdj, setSelectedAdj] = useState<Adjustment | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  // For resolving
  const [products, setProducts] = useState<any[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<string>('');

  useEffect(() => {
    fetchAdjustments();
    fetchProducts();
  }, []);

  const fetchAdjustments = async () => {
    try {
      const { data } = await api.get('/pending-adjustments');
      setAdjustments(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      const { data } = await api.get('/products?limit=1000');
      const productsData = data.products || data;
      setProducts(Array.isArray(productsData) ? productsData : []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolve = async () => {
    if (!selectedAdj || !selectedProduct) return;
    
    try {
      // 1. Resolve adjustment in backend
      await api.put(`/pending-adjustments/${selectedAdj._id}/resolve`);
      
      // 2. Deduct stock from the actual product selected
      const product = products.find(p => p._id === selectedProduct);
      if (product) {
        await api.put(`/products/${product._id}`, {
          stock: product.stock - selectedAdj.quantity
        });
      }
      
      alert('Adjustment resolved and inventory updated!');
      setSelectedAdj(null);
      setSelectedProduct('');
      fetchAdjustments();
      fetchProducts();
    } catch (err) {
      console.error(err);
      alert('Failed to resolve adjustment');
    }
  };

  const filtered = adjustments.filter(a => 
    a.category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.seller.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Stock Adjustments</h2>
          <p className="text-gray-500">Reconcile Quick Mode sales with actual inventory</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 border border-amber-200 rounded-lg text-amber-700 text-sm font-bold">
          <Zap className="w-4 h-4 fill-amber-500 text-amber-500" />
          {adjustments.length} Pending
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle>Pending Reconciliations</CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search category or seller..." 
                className="pl-9"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <CardDescription>
            These items were sold using "Quick Mode" and need to be linked to actual products to update stock correctly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Sale Price</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Seller</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-10">Loading...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-10 text-muted-foreground">No pending adjustments found</TableCell></TableRow>
                ) : (
                  filtered.map((adj) => (
                    <TableRow key={adj._id}>
                      <TableCell className="text-xs">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(adj.createdAt), 'dd MMM, HH:mm')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{adj.category.name}</Badge>
                      </TableCell>
                      <TableCell className="font-bold">₹{adj.price}</TableCell>
                      <TableCell className="font-mono text-xs">{adj.quantity} pcs</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2 text-xs">
                          <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[8px] font-bold text-primary">
                            {adj.seller.name[0]}
                          </div>
                          {adj.seller.name}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-8 text-xs font-bold"
                          onClick={() => setSelectedAdj(adj)}
                        >
                          Resolve
                          <ArrowRight className="w-3 h-3 ml-2" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Resolve Dialog */}
      <Dialog open={!!selectedAdj} onOpenChange={(open) => !open && setSelectedAdj(null)}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Resolve Stock Adjustment</DialogTitle>
            <DialogDescription>
              Link this Quick Sale to an actual product to deduct stock.
            </DialogDescription>
          </DialogHeader>
          
          {selectedAdj && (
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-muted/50 rounded-lg border border-dashed">
                  <p className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Sold As</p>
                  <p className="font-bold text-sm">{selectedAdj.category.name}</p>
                  <p className="text-xs text-muted-foreground">₹{selectedAdj.price} x {selectedAdj.quantity}</p>
                </div>
                <div className="flex items-center justify-center">
                  <ArrowRight className="text-muted-foreground" />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold uppercase text-muted-foreground">Link to Actual Product</label>
                <ScrollArea className="h-[200px] border rounded-lg p-2">
                  <div className="space-y-1">
                    {products
                      .filter(p => p.categories.some((c: any) => c._id === selectedAdj.category._id))
                      .map(p => (
                        <div 
                          key={p._id}
                          onClick={() => setSelectedProduct(p._id)}
                          className={`p-2 rounded-md cursor-pointer transition-colors flex items-center justify-between ${selectedProduct === p._id ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
                        >
                          <div className="flex items-center gap-2">
                            <Package className={`w-4 h-4 ${selectedProduct === p._id ? 'text-primary-foreground' : 'text-muted-foreground'}`} />
                            <span className="text-xs font-medium">{p.name}</span>
                          </div>
                          <span className={`text-[10px] font-bold ${selectedProduct === p._id ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                            Stock: {p.stock}
                          </span>
                        </div>
                      ))}
                    {products.filter(p => p.categories.some((c: any) => c._id === selectedAdj.category._id)).length === 0 && (
                      <p className="text-xs text-center py-4 text-muted-foreground italic">No products found in this category</p>
                    )}
                  </div>
                </ScrollArea>
              </div>

              <DialogFooter>
                <Button variant="ghost" onClick={() => setSelectedAdj(null)}>Cancel</Button>
                <Button disabled={!selectedProduct} onClick={handleResolve}>
                  Confirm & Resolve
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Adjustments;
