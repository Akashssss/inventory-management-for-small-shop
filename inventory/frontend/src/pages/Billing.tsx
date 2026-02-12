import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  Minus, 
  ShoppingCart, 
  Zap, 
  Package,
  PackageOpen as PackageIcon,
  CreditCard,
  Banknote,
  X
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';

interface Product {
  _id: string;
  name: string;
  image?: string;
  sellingPrice: number;
  costPrice: number;
  unitType: string;
  stock: number;
  isSmallProduct: boolean;
  isMeasurable?: boolean;
  isBoxBased?: boolean;
  piecesPerBox?: number;
  categories: { _id: string, name: string }[];
  salesCount: number;
  lastSoldAt?: string;
}

interface CartItem {
  _id?: string; // Optional for quick-add
  product?: string; // ID
  name: string;
  quantity: number;
  price: number;
  costPrice: number;
  unitType: string;
  isSmallProduct: boolean;
  isQuickAdd: boolean;
  category?: string; // ID for quick-add
  isBoxBased?: boolean;
  boxes?: number;
}

const Billing: React.FC = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [smallItemCategories, setSmallItemCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [settings, setSettings] = useState<any>({ quickModePrices: [1, 2, 5, 10, 20], smallProductThreshold: 10 });
  
  // Advanced Filters
  const [typeFilter, setTypeFilter] = useState<'all' | 'piece' | 'measurable' | 'box'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'frequent' | 'name'>('recent');

  // Dynamic Input Modal
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [inputData, setInputData] = useState({
    quantity: 1,
    unit: 'piece',
    boxes: 1,
    piecesPerBox: 0
  });

  // Small Items Quick Mode
  const [isQuickMode, setIsQuickMode] = useState(false);
  const [selectedSheetCategories, setSelectedSheetCategories] = useState<string[]>([]);
  const [quickPrice, setQuickPrice] = useState<number>(0);
  const [isBoxBasedToggle, setIsBoxBasedToggle] = useState<boolean>(false);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchSettings();
  }, []);

  const fetchProducts = async () => {
    try {
      const { data } = await api.get('/products?limit=1000');
      setProducts(data.products || data); // Handle both paginated and non-paginated response
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCategories = async () => {
    try {
      const [allCats, smallCats] = await Promise.all([
        api.get('/categories?limit=1000'),
        api.get('/categories/small-items')
      ]);
      setCategories(allCats.data.categories || allCats.data);
      setSmallItemCategories(smallCats.data.categories || smallCats.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSettings = async () => {
    try {
      const { data } = await api.get('/settings');
      setSettings(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleProductClick = (product: Product) => {
    // For box-based products clicked with "Add by Box" toggle
    if (isBoxBasedToggle) {
      // If product is box-based, add by box quantity
      if (product.isBoxBased && product.piecesPerBox) {
        const boxQuantity = product.piecesPerBox;
        const existingItem = cart.find(item => item.product === product._id);
        
        if (existingItem) {
          setCart(cart.map(item => 
            item.product === product._id
              ? { ...item, quantity: item.quantity + boxQuantity }
              : item
          ));
        } else {
          const cartItem: CartItem = {
            product: product._id,
            name: product.name,
            quantity: boxQuantity,
            price: product.sellingPrice,
            costPrice: product.costPrice,
            unitType: product.unitType,
            isSmallProduct: product.isSmallProduct,
            isQuickAdd: false,
            isBoxBased: true
          };
          setCart([...cart, cartItem]);
        }
      } else {
        // If product is not box-based but we're in box mode, add 1 piece
        addProductDirectly(product, 1);
      }
      return;
    }

    // For regular products (pieces), add directly to cart with quantity 1
    if (product.unitType === 'piece' && !product.isMeasurable) {
      addProductDirectly(product, 1);
      return;
    }

    // For measurable products, open dialog
    setSelectedProduct(product);
    setInputData({
      quantity: product.unitType === 'piece' ? 1 : 0.5,
      unit: product.unitType,
      boxes: 1,
      piecesPerBox: product.piecesPerBox || 0
    });
  };

  const addProductDirectly = (product: Product, quantity: number) => {
    const newItem: CartItem = {
      product: product._id,
      name: product.name,
      quantity: quantity,
      price: product.sellingPrice,
      costPrice: product.costPrice,
      unitType: product.unitType,
      isSmallProduct: product.isSmallProduct,
      isQuickAdd: false
    };

    setCart(prev => {
      const existingIdx = prev.findIndex(item => item.product === newItem.product && item.unitType === newItem.unitType && !item.isQuickAdd);
      if (existingIdx > -1) {
        const updated = [...prev];
        updated[existingIdx].quantity += newItem.quantity;
        return updated;
      }
      return [...prev, newItem];
    });
  };

  const addToCartFromModal = () => {
    if (!selectedProduct) return;

    const newItem: CartItem = {
      product: selectedProduct._id,
      name: selectedProduct.name,
      quantity: selectedProduct.isBoxBased 
        ? inputData.boxes * inputData.piecesPerBox 
        : inputData.quantity,
      price: selectedProduct.sellingPrice,
      costPrice: selectedProduct.costPrice,
      unitType: inputData.unit,
      isSmallProduct: selectedProduct.isSmallProduct,
      isQuickAdd: false
    };

    setCart(prev => {
      const existingIdx = prev.findIndex(item => item.product === newItem.product && item.unitType === newItem.unitType && !item.isQuickAdd);
      if (existingIdx > -1) {
        const updated = [...prev];
        updated[existingIdx].quantity += newItem.quantity;
        return updated;
      }
      return [...prev, newItem];
    });

    setSelectedProduct(null);
  };

  const addQuickItem = (categories: string[], price: number) => {
    if (categories.length === 0 || price <= 0) return;

    // Check if products exist in stock for this category and price
    const availableProducts = products.filter(p => 
      p.isSmallProduct &&
      p.sellingPrice === price &&
      p.stock > 0 &&
      p.categories.some(c => categories.includes(c._id))
    );

    if (availableProducts.length === 0) {
      alert(`No products available for ₹${price} in the selected categories with stock.`);
      return;
    }

    const categoryNames = categories.map(catId => {
      const cat = smallItemCategories.find(c => c._id === catId);
      return cat ? cat.name : '';
    }).filter(Boolean).join(', ');

    const newItem: CartItem = {
      name: `${categoryNames} (Quick ₹${price})`,
      quantity: 1,
      price: price,
      costPrice: price * 0.7,
      unitType: 'piece',
      isSmallProduct: true,
      isQuickAdd: true,
      category: categories[0]
    };

    setCart(prev => [...prev, newItem]);
    setSelectedSheetCategories([]);
    setQuickPrice(0);
  };

  const removeFromCart = (index: number) => {
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const updateQuantity = (index: number, delta: number) => {
    setCart(prev => prev.map((item, i) => {
      if (i === index) {
        const newQty = Math.max(0.1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }).filter(item => item.quantity > 0));
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const totalCost = cart.reduce((sum, item) => sum + (item.costPrice * item.quantity), 0);

  const handleCheckout = async (paymentMethod: string) => {
    if (cart.length === 0) return;

    try {
      const payload = {
        seller: user?._id,
        items: cart.map(item => ({
          product: item.product,
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          costPrice: item.costPrice,
          unitType: item.unitType,
          isSmallProduct: item.isSmallProduct,
          isQuickAdd: item.isQuickAdd,
          category: item.category
        })),
        totalAmount,
        totalCost,
        profit: totalAmount - totalCost,
        paymentMethod,
      };

      await api.post('/orders', payload);
      alert('Order placed successfully!');
      setCart([]);
      fetchProducts();
    } catch (err) {
      console.error(err);
      alert('Checkout failed');
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || p.categories.some(c => c.name === selectedCategory);
    const matchesPrice = p.sellingPrice >= 0 && p.sellingPrice <= 10000;
    const matchesType = typeFilter === 'all' || 
      (typeFilter === 'piece' && p.unitType === 'piece' && !p.isBoxBased) ||
      (typeFilter === 'box' && p.isBoxBased) ||
      (typeFilter === 'measurable' && p.unitType !== 'piece');
    
    return matchesSearch && matchesCategory && matchesPrice && matchesType;
  }).sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'recent') {
      if (!a.lastSoldAt) return 1;
      if (!b.lastSoldAt) return -1;
      return new Date(b.lastSoldAt).getTime() - new Date(a.lastSoldAt).getTime();
    }
    if (sortBy === 'frequent') return b.salesCount - a.salesCount;
    return 0;
  });

  const smallProducts = products.filter(p => p.isSmallProduct && p.stock > 0);
  const sheetFilteredProducts = smallProducts.filter(p => 
    (selectedSheetCategories.length === 0 || p.categories.some(c => selectedSheetCategories.includes(c._id))) &&
    (!quickPrice || p.sellingPrice === quickPrice)
  );

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-120px)] gap-6 overflow-hidden">
      {/* Product Selection Area */}
      <div className="flex-1 flex flex-col space-y-6 overflow-hidden">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Billing</h2>
          
          <Sheet open={isQuickAddOpen} onOpenChange={setIsQuickAddOpen}>
            <SheetTrigger asChild>
              <Button 
                variant="outline"
                className="bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100"
              >
                <Zap className="w-4 h-4 mr-2" />
                Add Small Items
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[400px] sm:w-[540px] p-0 flex flex-col">
              <SheetHeader className="p-6 border-b">
                <div className="flex items-center justify-between">
                  <SheetTitle className="text-xl font-bold flex items-center">
                    <Zap className="w-5 h-5 mr-2 text-amber-500 fill-amber-500" />
                    Small Items
                  </SheetTitle>
                  <div className="flex items-center space-x-2 bg-muted p-1 rounded-lg">
                    <Label htmlFor="quick-mode" className="text-xs font-bold px-2">Quick Mode</Label>
                    <Switch 
                      id="quick-mode" 
                      checked={isQuickMode} 
                      onCheckedChange={setIsQuickMode} 
                    />
                  </div>
                </div>
              </SheetHeader>
              
              <div className="flex flex-1 overflow-hidden">
                {/* Categories Left Panel */}
                <div className="w-1/3 border-r bg-muted/20">
                  <ScrollArea className="h-full">
                    <div className="p-2 space-y-1">
                      <Button
                        variant={selectedSheetCategories.length === 0 ? "secondary" : "ghost"}
                        className="w-full justify-start text-xs font-bold"
                        onClick={() => setSelectedSheetCategories([])}
                      >
                        All Categories
                      </Button>
                      {smallItemCategories.map(cat => (
                        <Button
                          key={cat._id}
                          variant={selectedSheetCategories.includes(cat._id) ? "secondary" : "ghost"}
                          className="w-full justify-start text-xs"
                          onClick={() => {
                            if (selectedSheetCategories.includes(cat._id)) {
                              setSelectedSheetCategories(selectedSheetCategories.filter(id => id !== cat._id));
                            } else {
                              setSelectedSheetCategories([...selectedSheetCategories, cat._id]);
                            }
                          }}
                        >
                          {cat.name}
                        </Button>
                      ))}
                    </div>
                  </ScrollArea>
                </div>

                {/* Products Main Panel */}
                <div className="flex-1 flex flex-col">
                  <div className="p-4 border-b bg-muted/10 space-y-3">
                    <div className="flex gap-2">
                      {settings.quickModePrices?.map((price: number) => (
                        <Button
                          key={price}
                          variant={quickPrice === price ? "default" : "outline"}
                          size="sm"
                          className="h-8 px-3 rounded-full text-[10px]"
                          onClick={() => setQuickPrice(quickPrice === price ? 0 : price)}
                        >
                          ₹{price}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <ScrollArea className="flex-1">
                    <div className="p-4 grid grid-cols-2 gap-3">
                      {isQuickMode ? (
                        // Quick Mode: Categories + Price buttons
                        selectedSheetCategories.length > 0 && quickPrice > 0 ? (
                          <Card 
                            onClick={() => addQuickItem(selectedSheetCategories, quickPrice)}
                            className="col-span-2 p-6 flex flex-col items-center justify-center cursor-pointer hover:border-primary active:scale-95 transition-all text-center"
                          >
                            <div className="text-3xl font-black text-primary mb-2">₹{quickPrice}</div>
                            <p className="text-sm text-muted-foreground font-bold">
                              {selectedSheetCategories.map(catId => {
                                const cat = smallItemCategories.find(c => c._id === catId);
                                return cat?.name;
                              }).filter(Boolean).join(', ')}
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-2">Click to add to cart</p>
                          </Card>
                        ) : (
                          <div className="col-span-2 text-center py-10 text-muted-foreground text-sm">
                            {selectedSheetCategories.length === 0 ? 'Select categories' : 'Select a price'}
                          </div>
                        )
                      ) : (
                        // Normal Mode: Exact Products
                        sheetFilteredProducts.map(product => (
                          <Card 
                            key={product._id}
                            onClick={() => handleProductClick(product)}
                            className="p-3 cursor-pointer hover:border-primary active:scale-95 transition-all"
                          >
                            <div className="flex justify-between items-start mb-2">
                              <Badge variant="outline" className="text-[10px]">₹{product.sellingPrice}</Badge>
                            </div>
                            <p className="text-xs font-bold line-clamp-2">{product.name}</p>
                          </Card>
                        ))
                      )}
                    </div>
                  </ScrollArea>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>

        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search products (name, category, price)..."
              className="pl-10 h-12 text-lg shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <Button
              variant={!selectedCategory ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(null)}
              className="rounded-full h-8"
            >
              All Items
            </Button>
                    
            <div className="flex items-center gap-2 ml-2">
              <Label htmlFor="box-mode" className="text-xs text-muted-foreground">Box Mode</Label>
              <Switch
                id="box-mode"
                checked={isBoxBasedToggle}
                onCheckedChange={setIsBoxBasedToggle}
              />
            </div>
            {categories.map(cat => (
              <Button
                key={cat._id}
                variant={selectedCategory === cat.name ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedCategory(cat.name)}
                className="rounded-full h-8 whitespace-nowrap"
              >
                {cat.name}
              </Button>
            ))}
            <div className="flex-1" />
            <div className="flex gap-1 border rounded-lg p-1 bg-muted/30">
              <Button 
                variant={sortBy === 'recent' ? 'secondary' : 'ghost'} 
                size="sm" className="h-7 text-[10px]" 
                onClick={() => setSortBy('recent')}
              >Recent</Button>
              <Button 
                variant={sortBy === 'frequent' ? 'secondary' : 'ghost'} 
                size="sm" className="h-7 text-[10px]" 
                onClick={() => setSortBy('frequent')}
              >Popular</Button>
              <Button 
                variant={sortBy === 'name' ? 'secondary' : 'ghost'} 
                size="sm" className="h-7 text-[10px]" 
                onClick={() => setSortBy('name')}
              >Name</Button>
            </div>
            <div className="flex gap-1 border rounded-lg p-1 bg-muted/30 ml-2">
              <Button 
                variant={typeFilter === 'all' ? 'secondary' : 'ghost'} 
                size="sm" className="h-7 text-[10px]" 
                onClick={() => setTypeFilter('all')}
              >All</Button>
              <Button 
                variant={typeFilter === 'piece' ? 'secondary' : 'ghost'} 
                size="sm" className="h-7 text-[10px]" 
                onClick={() => setTypeFilter('piece')}
              >Piece</Button>
              <Button 
                variant={typeFilter === 'box' ? 'secondary' : 'ghost'} 
                size="sm" className="h-7 text-[10px]" 
                onClick={() => setTypeFilter('box')}
              >Box</Button>
              <Button 
                variant={typeFilter === 'measurable' ? 'secondary' : 'ghost'} 
                size="sm" className="h-7 text-[10px]" 
                onClick={() => setTypeFilter('measurable')}
              >Measurable</Button>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <ScrollArea className="flex-1 pr-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 pb-10">
            {filteredProducts.map((product) => (
              <Card 
                key={product._id}
                onClick={() => handleProductClick(product)}
                className="hover:shadow-md transition-shadow cursor-pointer group relative overflow-hidden"
              >
                <CardContent className="p-4 flex flex-col h-full">
                  <div className="w-full aspect-square bg-muted rounded-lg flex items-center justify-center text-muted-foreground mb-3 group-hover:bg-primary/5 transition-colors overflow-hidden">
                    {product.image ? (
                      <img 
                        src={product.image} 
                        alt={product.name} 
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          target.nextSibling?.addEventListener('load', () => {
                            target.style.display = 'block';
                          });
                        }}
                      />
                    ) : product.isBoxBased ? (
                      <PackageIcon className="w-8 h-8 text-blue-500" />
                    ) : (
                      <Package className="w-8 h-8" />
                    )}
                    {!product.image && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Package className="w-8 h-8" />
                      </div>
                    )}
                  </div>
                  <p className="text-sm font-bold line-clamp-2 mb-1">{product.name}</p>
                  <div className="flex items-center gap-2 mb-3">
                    <Badge variant="outline" className="text-[10px] h-4 uppercase">{product.unitType}</Badge>
                    {product.isBoxBased && <Badge className="text-[10px] h-4 bg-blue-100 text-blue-700 hover:bg-blue-100 border-none">Box</Badge>}
                  </div>
                  <div className="mt-auto flex items-center justify-between">
                    <p className="text-lg font-black text-primary">₹{product.sellingPrice}</p>
                    <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      <Plus className="w-4 h-4" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Cart Area */}
      <Card className="w-full lg:w-[420px] flex flex-col shadow-2xl overflow-hidden border-none ring-1 ring-border">
        <CardHeader className="p-6 border-b bg-muted/50 flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center">
            <ShoppingCart className="w-5 h-5 mr-3 text-primary" />
            <CardTitle className="text-xl font-black">Bill Details</CardTitle>
          </div>
          <Badge variant="default" className="rounded-full px-3">
            {cart.length}
          </Badge>
        </CardHeader>

        <ScrollArea className="flex-1">
          <CardContent className="p-4 space-y-4">
            {cart.length === 0 ? (
              <div className="h-[400px] flex flex-col items-center justify-center text-muted-foreground opacity-30 space-y-4">
                <ShoppingCart className="w-16 h-16" />
                <p className="font-bold text-lg">Empty Cart</p>
              </div>
            ) : (
              cart.map((item, index) => (
                <div key={`${item.product}-${index}`} className={cn(
                  "flex items-center gap-4 p-3 rounded-xl border transition-colors",
                  item.isQuickAdd ? "bg-amber-50/50 border-amber-100" : "bg-card"
                )}>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-bold leading-tight">{item.name}</p>
                      {item.isQuickAdd && <Badge className="text-[8px] h-3 bg-amber-500 hover:bg-amber-500">Quick</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground font-medium">₹{item.price} / {item.unitType}</p>
                  </div>
                  <div className="flex items-center bg-muted/50 rounded-lg p-1 border">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-7 w-7 bg-background"
                      onClick={() => updateQuantity(index, -1)}
                    >
                      <Minus className="w-3 h-3" />
                    </Button>
                    <span className="w-10 text-center font-black text-sm">{item.quantity}</span>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-7 w-7 bg-background"
                      onClick={() => updateQuantity(index, 1)}
                    >
                      <Plus className="w-3 h-3" />
                    </Button>
                  </div>
                  <div className="text-right min-w-[70px]">
                    <p className="text-sm font-black text-primary">₹{(item.price * item.quantity).toFixed(2)}</p>
                    <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:text-destructive" onClick={() => removeFromCart(index)}>
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </ScrollArea>

        <div className="p-6 bg-muted/30 border-t space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase tracking-widest">
              <span>Items Total</span>
              <span>₹{totalAmount.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between text-3xl font-black pt-2 border-t border-dashed">
              <span>Total</span>
              <span className="text-primary">₹{Math.round(totalAmount)}</span>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button 
              className="h-16 bg-green-600 hover:bg-green-700 text-lg font-black shadow-lg shadow-green-100"
              disabled={cart.length === 0}
              onClick={() => handleCheckout('Cash')}
            >
              <Banknote className="w-6 h-6 mr-2" />
              Cash
            </Button>
            <Button 
              className="h-16 text-lg font-black shadow-lg shadow-primary/10"
              disabled={cart.length === 0}
              onClick={() => handleCheckout('Online')}
            >
              <CreditCard className="w-6 h-6 mr-2" />
              Online
            </Button>
          </div>
        </div>
      </Card>

      {/* Dynamic Product Input Modal */}
      <Dialog open={!!selectedProduct} onOpenChange={(open) => !open && setSelectedProduct(null)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-black">{selectedProduct?.name}</DialogTitle>
            <div className="flex items-center gap-2 pt-1">
              <Badge variant="secondary">₹{selectedProduct?.sellingPrice} per {selectedProduct?.unitType}</Badge>
              <Badge variant="outline">{selectedProduct?.stock} available</Badge>
            </div>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {selectedProduct?.isBoxBased ? (
              <div className="space-y-4 bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                <div className="flex justify-between items-center">
                  <Label className="font-bold">Pieces per Box</Label>
                  <span className="text-sm font-black text-blue-600">{selectedProduct.piecesPerBox}</span>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="boxes" className="font-bold">Number of Boxes</Label>
                  <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" onClick={() => setInputData({...inputData, boxes: Math.max(1, inputData.boxes - 1)})}>
                      <Minus className="w-4 h-4" />
                    </Button>
                    <Input 
                      id="boxes"
                      type="number" 
                      className="text-center font-black text-xl"
                      value={inputData.boxes}
                      onChange={(e) => setInputData({...inputData, boxes: Number(e.target.value)})}
                    />
                    <Button variant="outline" size="icon" onClick={() => setInputData({...inputData, boxes: inputData.boxes + 1})}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <div className="pt-2 border-t border-blue-100 flex justify-between items-center text-xs font-bold text-blue-500">
                  <span>Total Pieces:</span>
                  <span>{inputData.boxes * (selectedProduct.piecesPerBox || 0)}</span>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="qty" className="font-bold">Quantity ({selectedProduct?.unitType})</Label>
                  <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" onClick={() => setInputData({...inputData, quantity: Math.max(0.1, inputData.quantity - (selectedProduct?.unitType === 'piece' ? 1 : 0.5))})}>
                      <Minus className="w-4 h-4" />
                    </Button>
                    <Input 
                      id="qty"
                      type="number" 
                      step={selectedProduct?.unitType === 'piece' ? 1 : 0.1}
                      className="text-center font-black text-xl"
                      value={inputData.quantity}
                      onChange={(e) => setInputData({...inputData, quantity: Number(e.target.value)})}
                    />
                    <Button variant="outline" size="icon" onClick={() => setInputData({...inputData, quantity: inputData.quantity + (selectedProduct?.unitType === 'piece' ? 1 : 0.5)})}>
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-muted p-4 rounded-xl flex justify-between items-center">
              <span className="font-bold text-sm">Total Price</span>
              <span className="text-2xl font-black text-primary">
                ₹{((selectedProduct?.sellingPrice || 0) * (selectedProduct?.isBoxBased ? inputData.boxes * (selectedProduct.piecesPerBox || 0) : inputData.quantity)).toFixed(2)}
              </span>
            </div>

            <Button className="w-full h-12 text-lg font-bold" onClick={addToCartFromModal}>
              Add to Bill
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Billing;
