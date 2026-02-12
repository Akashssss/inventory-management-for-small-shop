import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Search, 
  ArrowRight, 
  Package, 
  Plus, 
  Minus,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Label } from "@/components/ui/label";
import api from '../lib/api';
import { format } from 'date-fns';

interface Adjustment {
  _id: string;
  order: string;
  category: { _id: string; name: string };
  price: number;
  quantity: number;
  seller: { _id: string; name: string };
  createdAt: string;
  status: 'pending' | 'resolved';
}

interface Product {
  _id: string;
  name: string;
  stock: number;
  sellingPrice: number;
  categories: { _id: string; name: string }[];
}

const Adjustments: React.FC = () => {
  const [adjustments, setAdjustments] = useState<Adjustment[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAdj, setSelectedAdj] = useState<Adjustment | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [adjRes, prodRes] = await Promise.all([
        api.get('/pending-adjustments'),
        api.get('/products?limit=1000')
      ]);
      setAdjustments(adjRes.data);
      setProducts(prodRes.data.products || prodRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async () => {
    if (!selectedAdj || !selectedProduct) return;
    
    try {
      await api.put(`/pending-adjustments/${selectedAdj._id}/resolve`, {
        productId: selectedProduct,
        quantity: quantity
      });
      
      // Update local product stock
      setProducts(products.map(p => 
        p._id === selectedProduct 
          ? { ...p, stock: p.stock - (quantity * selectedAdj.quantity) }
          : p
      ));
      
      // Remove resolved adjustment
      setAdjustments(adjustments.filter(adj => adj._id !== selectedAdj._id));
      setSelectedAdj(null);
      setSelectedProduct(null);
      setQuantity(1);
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = adjustments.filter(adj => 
    adj.category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    adj.seller.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    adj.price.toString().includes(searchTerm)
  );

  const pendingCount = adjustments.filter(a => a.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Stock Adjustments</h2>
        <p className="text-muted-foreground">
          Reconcile quick sales with actual product inventory
        </p>
      </div>

      {pendingCount > 0 && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center text-yellow-800">
              <AlertCircle className="w-5 h-5 mr-2" />
              Pending Reconciliation Required
            </CardTitle>
            <CardDescription className="text-yellow-700">
              {pendingCount} adjustment{pendingCount !== 1 ? 's' : ''} need{pendingCount === 1 ? 's' : ''} to be resolved
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle>Pending Adjustments</CardTitle>
              <CardDescription>
                These items were sold using "Quick Mode" and need to be linked to actual products
              </CardDescription>
            </div>
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search category, seller, or price..." 
                className="pl-9"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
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
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-10">Loading...</TableCell></TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-10 text-muted-foreground">No pending adjustments found</TableCell></TableRow>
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
                      <TableCell>
                        <Badge variant={adj.status === 'resolved' ? 'default' : 'destructive'}>
                          {adj.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="h-8 text-xs font-bold"
                          onClick={() => setSelectedAdj(adj)}
                          disabled={adj.status === 'resolved'}
                        >
                          {adj.status === 'resolved' ? (
                            <>
                              <CheckCircle className="w-3 h-3 mr-2" />
                              Resolved
                            </>
                          ) : (
                            <>
                              Resolve
                              <ArrowRight className="w-3 h-3 ml-2" />
                            </>
                          )}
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
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Resolve Stock Adjustment</DialogTitle>
            <DialogDescription>
              Link this Quick Sale to an actual product to deduct stock correctly.
            </DialogDescription>
          </DialogHeader>
          
          {selectedAdj && (
            <div className="space-y-6 py-4">
              {/* Summary Card */}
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

              {/* Product Selection */}
              <div className="space-y-3">
                <Label className="text-xs font-bold uppercase text-muted-foreground">Link to Actual Product</Label>
                <ScrollArea className="h-[250px] border rounded-lg p-2">
                  <div className="space-y-2">
                    {products
                      .filter(p => p.categories.some((c: any) => c._id === selectedAdj.category._id))
                      .map(p => (
                        <div 
                          key={p._id}
                          onClick={() => setSelectedProduct(p._id)}
                          className={`p-3 rounded-md cursor-pointer transition-colors flex items-center justify-between ${
                            selectedProduct === p._id 
                              ? 'bg-primary text-primary-foreground border-primary' 
                              : 'hover:bg-muted border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Package className={`w-5 h-5 ${selectedProduct === p._id ? 'text-primary-foreground' : 'text-muted-foreground'}`} />
                            <div>
                              <span className="text-sm font-medium">{p.name}</span>
                              <div className="flex items-center gap-2 mt-1">
                                <span className={`text-xs font-bold ${
                                  p.stock <= 5 ? 'text-destructive' : 'text-muted-foreground'
                                }`}>
                                  Stock: {p.stock}
                                </span>
                                {p.stock <= 5 && (
                                  <Badge variant="destructive" className="text-[8px]">
                                    LOW
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold">₹{p.sellingPrice}</p>
                            {selectedProduct === p._id && (
                              <div className="flex items-center gap-1 mt-1">
                                <Button 
                                  size="sm" 
                                  variant="secondary" 
                                  className="h-6 w-6 p-0"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setQuantity(Math.max(1, quantity - 1));
                                  }}
                                >
                                  <Minus className="w-3 h-3" />
                                </Button>
                                <span className="text-xs w-8 text-center">{quantity}</span>
                                <Button 
                                  size="sm" 
                                  variant="secondary" 
                                  className="h-6 w-6 p-0"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setQuantity(Math.min(p.stock, quantity + 1));
                                  }}
                                >
                                  <Plus className="w-3 h-3" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    {products.filter(p => p.categories.some((c: any) => c._id === selectedAdj.category._id)).length === 0 && (
                      <p className="text-xs text-center py-4 text-muted-foreground italic">
                        No products found in this category
                      </p>
                    )}
                  </div>
                </ScrollArea>
              </div>

              {/* Summary */}
              {selectedProduct && (
                <div className="p-4 bg-primary/5 rounded-lg border">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium">Quantity to Deduct</p>
                      <p className="text-xs text-muted-foreground">
                        {quantity} × {selectedAdj.quantity} = {quantity * selectedAdj.quantity} units
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-primary">
                        {quantity * selectedAdj.quantity} units
                      </p>
                      <p className="text-xs text-muted-foreground">
                        New stock: {products.find(p => p._id === selectedProduct)?.stock || 0} → {
                          (products.find(p => p._id === selectedProduct)?.stock || 0) - (quantity * selectedAdj.quantity)
                        }
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <DialogFooter>
                <Button variant="ghost" onClick={() => setSelectedAdj(null)}>Cancel</Button>
                <Button 
                  disabled={!selectedProduct} 
                  onClick={handleResolve}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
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