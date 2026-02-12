import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Download, 
  Calendar, 
  ExternalLink,
  Clock,
  User,
  Filter
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import api from '../lib/api';
import { format, startOfDay, endOfDay } from 'date-fns';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Order {
  _id: string;
  seller: { _id: string, name: string; email: string };
  items: any[];
  totalAmount: number;
  paymentMethod: string;
  createdAt: string;
}

const History: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [timeRange, setTimeRange] = useState({ start: '00:00', end: '23:59' });
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  
  // Advanced Filters
  const [sellerFilter, setSellerFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [isSmallFilter, setIsSmallFilter] = useState<'all' | 'small' | 'large'>('all');

  useEffect(() => {
    fetchOrders();
    fetchCategories();
  }, []);

  const fetchOrders = async () => {
    try {
      const { data } = await api.get('/orders');
      setOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data } = await api.get('/categories?limit=1000');
      const categoriesData = data.categories || data;
      setCategories(Array.isArray(categoriesData) ? categoriesData : []);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      order._id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.seller.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.items.some(item => item.name.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const orderDate = new Date(order.createdAt);
    const matchesStart = !dateRange.start || orderDate >= startOfDay(new Date(dateRange.start));
    const matchesEnd = !dateRange.end || orderDate <= endOfDay(new Date(dateRange.end));
    
    // Time filter
    const orderTime = format(orderDate, 'HH:mm');
    const matchesTime = orderTime >= timeRange.start && orderTime <= timeRange.end;

    const matchesSeller = sellerFilter === 'all' || order.seller._id === sellerFilter;
    const matchesCategory = categoryFilter === 'all' || order.items.some(item => item.category === categoryFilter);
    const matchesPrice = order.totalAmount >= 0 && order.totalAmount <= 100000;
    
    const hasSmallItems = order.items.some(item => item.isSmallProduct);
    const matchesSmall = isSmallFilter === 'all' || 
      (isSmallFilter === 'small' && hasSmallItems) ||
      (isSmallFilter === 'large' && !hasSmallItems);
    
    return matchesSearch && matchesStart && matchesEnd && matchesTime && matchesSeller && matchesCategory && matchesPrice && matchesSmall;
  });

  const sellers = Array.from(new Set(orders.map(o => JSON.stringify(o.seller)))).map(s => JSON.parse(s));

  const downloadXLS = () => {
    const data = filteredOrders.map(o => ({
      'Order ID': o._id,
      'Date': format(new Date(o.createdAt), 'yyyy-MM-dd HH:mm'),
      'Seller': o.seller.name,
      'Total Amount': o.totalAmount,
      'Payment': o.paymentMethod,
      'Items': o.items.map(i => `${i.name} (${i.quantity} ${i.unitType})${i.isQuickAdd ? ' [Quick]' : ''}`).join(', ')
    }));
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Orders");
    XLSX.writeFile(workbook, "OrderHistory.xlsx");
  };

  const downloadPDF = () => {
    const doc = new jsPDF() as any;
    doc.text("Order History Report", 14, 15);
    
    const tableData = filteredOrders.map(o => [
      format(new Date(o.createdAt), 'dd MMM yy HH:mm'),
      o.seller.name,
      o.paymentMethod,
      `INR ${o.totalAmount}`
    ]);

    doc.autoTable({
      head: [['Date', 'Seller', 'Payment', 'Amount']],
      body: tableData,
      startY: 20,
    });
    
    doc.save("OrderHistory.pdf");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Order History</h2>
          <p className="text-gray-500">View and export your sales records</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={downloadXLS} className="bg-white">
            <Download className="w-4 h-4 mr-2 text-green-600" />
            Excel
          </Button>
          <Button variant="outline" size="sm" onClick={downloadPDF} className="bg-white">
            <Download className="w-4 h-4 mr-2 text-red-600" />
            PDF
          </Button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search Order ID, Seller, or Product..."
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex items-center gap-2 border rounded-lg px-3 bg-muted/20">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <input
            type="date"
            className="bg-transparent border-none text-xs focus:ring-0 outline-none"
            value={dateRange.start}
            onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
          />
          <span className="text-muted-foreground">to</span>
          <input
            type="date"
            className="bg-transparent border-none text-xs focus:ring-0 outline-none"
            value={dateRange.end}
            onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
          />
        </div>

        <div className="flex items-center gap-2 border rounded-lg px-3 bg-muted/20">
          <Clock className="w-4 h-4 text-muted-foreground" />
          <input
            type="time"
            className="bg-transparent border-none text-xs focus:ring-0 outline-none"
            value={timeRange.start}
            onChange={(e) => setTimeRange({...timeRange, start: e.target.value})}
          />
          <span className="text-muted-foreground">to</span>
          <input
            type="time"
            className="bg-transparent border-none text-xs focus:ring-0 outline-none"
            value={timeRange.end}
            onChange={(e) => setTimeRange({...timeRange, end: e.target.value})}
          />
        </div>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm">
              <Filter className="w-4 h-4 mr-2" />
              More Filters
              {(sellerFilter !== 'all' || isSmallFilter !== 'all' || categoryFilter !== 'all') && <Badge className="ml-2 h-4 w-4 p-0 flex items-center justify-center">!</Badge>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80 space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-muted-foreground">Filter by Seller</label>
              <select 
                className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={sellerFilter}
                onChange={e => setSellerFilter(e.target.value)}
              >
                <option value="all">All Sellers</option>
                {sellers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-muted-foreground">Product Category</label>
              <select 
                className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value)}
              >
                <option value="all">All Categories</option>
                {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-muted-foreground">Small/Large Filter</label>
              <select 
                className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={isSmallFilter}
                onChange={e => setIsSmallFilter(e.target.value as any)}
              >
                <option value="all">Small & Large</option>
                <option value="small">Includes Small Items</option>
                <option value="large">Only Large Items</option>
              </select>
            </div>
            <div className="pt-2 flex justify-end">
              <Button variant="ghost" size="sm" onClick={() => { setSellerFilter('all'); setIsSmallFilter('all'); setCategoryFilter('all'); }}>Reset</Button>
            </div>
          </PopoverContent>
        </Popover>
      </div>

      {/* Table */}
      <div className="border rounded-lg bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="font-bold">Order ID</TableHead>
              <TableHead className="font-bold">Date & Time</TableHead>
              <TableHead className="font-bold">Seller</TableHead>
              <TableHead className="font-bold">Items</TableHead>
              <TableHead className="font-bold">Payment</TableHead>
              <TableHead className="font-bold">Amount</TableHead>
              <TableHead className="text-right font-bold">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredOrders.map((order) => (
              <TableRow key={order._id} className="group">
                <TableCell className="font-mono text-xs text-muted-foreground">
                  #{order._id.slice(-6).toUpperCase()}
                </TableCell>
                <TableCell className="text-xs">
                  <div className="flex items-center">
                    <Clock className="w-3 h-3 mr-2 text-muted-foreground" />
                    {format(new Date(order.createdAt), 'dd MMM, HH:mm')}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center text-xs font-medium">
                    <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-bold text-primary mr-2">
                      {order.seller.name[0]}
                    </div>
                    {order.seller.name}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-xs text-muted-foreground max-w-[200px] truncate">
                    {order.items.map(i => i.name).join(', ')}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant={order.paymentMethod === 'Cash' ? "secondary" : "default"} className="text-[10px] h-5">
                    {order.paymentMethod}
                  </Badge>
                </TableCell>
                <TableCell className="font-black">
                  ₹{order.totalAmount}
                </TableCell>
                <TableCell className="text-right">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground group-hover:text-primary"
                    onClick={() => setSelectedOrder(order)}
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Order Detail Modal */}
      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="sm:max-w-lg p-0 overflow-hidden">
          {selectedOrder && (
            <>
              <DialogHeader className="sr-only">
                <DialogTitle>Order Details #{selectedOrder._id}</DialogTitle>
              </DialogHeader>
              <div className="bg-primary p-6 text-primary-foreground">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <p className="text-[10px] uppercase font-bold tracking-[0.2em] opacity-70">Sales Receipt</p>
                    <h3 className="text-3xl font-black mt-1">₹{selectedOrder.totalAmount}</h3>
                  </div>
                  <Badge className="bg-white/20 hover:bg-white/30 border-none text-white font-bold">
                    {selectedOrder.paymentMethod}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-6 text-[10px]">
                  <div>
                    <p className="font-bold opacity-50 uppercase mb-1">Order ID</p>
                    <p className="font-mono text-xs">#{selectedOrder._id.toUpperCase()}</p>
                  </div>
                  <div>
                    <p className="font-bold opacity-50 uppercase mb-1">Transaction Date</p>
                    <p className="text-xs">{format(new Date(selectedOrder.createdAt), 'dd MMMM yyyy, HH:mm')}</p>
                  </div>
                </div>
              </div>
              
              <ScrollArea className="max-h-[400px]">
                <div className="p-6 space-y-6">
                  <div>
                    <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-4">Purchased Items</h4>
                    <div className="space-y-4">
                      {selectedOrder.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-start pb-4 border-b border-dashed last:border-0">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold">{item.name}</p>
                              {item.isQuickAdd && <Badge className="h-3 text-[8px] px-1 bg-amber-500">Quick</Badge>}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {item.quantity} {item.unitType} @ ₹{item.price}
                            </p>
                          </div>
                          <p className="font-bold text-sm">₹{(item.price * item.quantity).toFixed(2)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </ScrollArea>

              <div className="p-6 bg-muted/30 border-t flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-white border flex items-center justify-center">
                    <User className="w-4 h-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">Seller</p>
                    <p className="text-xs font-bold">{selectedOrder.seller.name}</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" className="h-8 text-[10px] font-bold uppercase" onClick={() => window.print()}>
                  Print Receipt
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default History;
