import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save, Store, Info, Plus, Trash2, X, Edit2, Search } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import api from '../lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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

const Settings: React.FC = () => {
  const [settings, setSettings] = useState<any>({
    shopName: '',
    smallProductThreshold: 10,
    currency: 'INR',
    quickModePrices: [1, 2, 5, 10, 20]
  });
  const [originalSettings, setOriginalSettings] = useState<any>({});
  const [categories, setCategories] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const [, setLoading] = useState(true);
  const [newPrice, setNewPrice] = useState('');

  useEffect(() => {
    fetchSettings();
    fetchCategories();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data } = await api.get('/settings');
      setSettings(data);
      setOriginalSettings(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCategories = async () => {
    try {
      const { data } = await api.get('/categories?limit=1000');
      const categoriesData = data.categories || data;
      setCategories(Array.isArray(categoriesData) ? categoriesData : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/settings', settings);
      alert('Settings updated');
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/categories', categoryForm);
      setCategoryForm({ name: '', description: '' });
      setIsAddCategoryOpen(false);
      fetchCategories();
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put(`/categories/${editingCategory._id}`, categoryForm);
      setEditingCategory(null);
      setCategoryForm({ name: '', description: '' });
      fetchCategories();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditCategory = (category: any) => {
    setEditingCategory(category);
    setCategoryForm({ name: category.name, description: category.description || '' });
  };

  const isSettingsChanged = () => {
    return JSON.stringify(settings) !== JSON.stringify(originalSettings);
  };

  const handleDeleteCategory = async (id: string) => {
    if (window.confirm('Delete category?')) {
      try {
        await api.delete(`/categories/${id}`);
        fetchCategories();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleAddQuickPrice = () => {
    const price = Number(newPrice);
    if (settings.quickModePrices.length >= 10) {
      alert('Maximum 10 quick mode prices allowed.');
      return;
    }
    if (price <= 0) {
      alert('Price must be greater than 0.');
      return;
    }
    if (price > settings.smallProductThreshold) {
      alert(`Price must be within threshold (≤ ₹${settings.smallProductThreshold}).`);
      return;
    }
    if (settings.quickModePrices.includes(price)) {
      alert('Price already exists.');
      return;
    }
    
    setSettings({
      ...settings,
      quickModePrices: [...settings.quickModePrices, price].sort((a, b) => a - b)
    });
    setNewPrice('');
  };

  const handleRemoveQuickPrice = (price: number) => {
    setSettings({
      ...settings,
      quickModePrices: settings.quickModePrices.filter((p: number) => p !== price)
    });
  };

  const filteredCategories = categories.filter(cat => 
    cat.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight flex items-center">
          <SettingsIcon className="w-8 h-8 mr-3 text-primary" />
          Settings
        </h2>
        <p className="text-muted-foreground">Manage your shop configuration and categories</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* General Settings Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Store className="w-5 h-5 mr-2" />
              Shop Configuration
            </CardTitle>
            <CardDescription>Configure your shop's global parameters</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="shopName">Shop Name</Label>
                  <Input
                    id="shopName"
                    value={settings.shopName}
                    onChange={e => setSettings({...settings, shopName: e.target.value})}
                    placeholder="Enter shop name"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="threshold">Small Product Threshold (₹)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">₹</span>
                    <Input
                      id="threshold"
                      type="number"
                      className="pl-8"
                      value={settings.smallProductThreshold}
                      onChange={e => setSettings({...settings, smallProductThreshold: Number(e.target.value)})}
                      min="1"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center">
                    <Info className="w-3 h-3 mr-1" />
                    Products priced below this will be categorized as "Small Items"
                  </p>
                </div>
              </div>
              
              <div className="space-y-4 pt-4 border-t">
                <div>
                  <Label>Quick Mode Price Buttons (₹)</Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Customize price buttons for Quick Mode (Max 10 buttons, must be within threshold)
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {settings.quickModePrices.map((price: number) => (
                    <Badge key={price} variant="secondary" className="px-3 py-1.5 text-sm font-bold">
                      ₹{price}
                      <button 
                        type="button"
                        onClick={() => handleRemoveQuickPrice(price)}
                        className="ml-2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    placeholder="Add new price"
                    value={newPrice}
                    onChange={e => setNewPrice(e.target.value)}
                    min="1"
                    step="0.5"
                  />
                  <Button
                    type="button"
                    onClick={handleAddQuickPrice}
                    variant="secondary"
                    className="shrink-0"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  {settings.quickModePrices.length}/10 buttons used
                </p>
              </div>
              
              <Button 
                type="submit" 
                className="w-full"
                disabled={!isSettingsChanged()}
              >
                <Save className="w-4 h-4 mr-2" />
                Save Settings
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Categories Management Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Categories</CardTitle>
                <CardDescription>Manage product categories and their properties</CardDescription>
              </div>
              <Dialog open={isAddCategoryOpen} onOpenChange={setIsAddCategoryOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Category
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{editingCategory ? 'Edit Category' : 'Add New Category'}</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={editingCategory ? handleUpdateCategory : handleAddCategory} className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label htmlFor="catName">Category Name</Label>
                      <Input
                        id="catName"
                        required
                        value={categoryForm.name}
                        onChange={e => setCategoryForm({...categoryForm, name: e.target.value})}
                        placeholder="Enter category name"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="catDesc">Description (Optional)</Label>
                      <Input
                        id="catDesc"
                        value={categoryForm.description}
                        onChange={e => setCategoryForm({...categoryForm, description: e.target.value})}
                        placeholder="Enter description"
                      />
                    </div>
                    <Button type="submit" className="w-full">
                      {editingCategory ? 'Update Category' : 'Add Category'}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search categories..."
                  className="pl-9"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Small Products</TableHead>
                      <TableHead>Count</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCategories.map((category) => (
                      <TableRow key={category._id}>
                        <TableCell className="font-medium">{category.name}</TableCell>
                        <TableCell>
                          <Badge variant={category.hasSmallProducts ? "default" : "secondary"}>
                            {category.hasSmallProducts ? 'Yes' : 'No'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-muted-foreground text-sm">
                            {category.smallProductCount || 0} items
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditCategory(category)}
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive"
                              onClick={() => handleDeleteCategory(category._id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredCategories.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                          No categories found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100 bg-gray-50/50">
              <h3 className="font-bold flex items-center">
                <Plus className="w-4 h-4 mr-2 text-primary" />
                Add Category
              </h3>
            </div>
            <form onSubmit={handleAddCategory} className="p-6 space-y-4">
              <input
                type="text"
                placeholder="Category Name"
                className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm"
                value={newCat.name}
                required
                onChange={e => setNewCat({...newCat, name: e.target.value})}
              />
              <textarea
                placeholder="Description (Optional)"
                className="w-full px-4 py-2 border border-gray-200 rounded-lg text-sm h-24 resize-none"
                value={newCat.description}
                onChange={e => setNewCat({...newCat, description: e.target.value})}
              />
              <button
                type="submit"
                className="w-full py-2 bg-gray-900 text-white rounded-lg text-sm font-bold hover:bg-gray-800"
              >
                Create Category
              </button>
            </form>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-gray-100 bg-gray-50/50">
              <h3 className="font-bold">Existing Categories</h3>
            </div>
            <div className="p-6 space-y-2">
              {categories.map(cat => (
                <div key={cat._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl group">
                  <div>
                    <p className="text-sm font-bold text-gray-900">{cat.name}</p>
                    {cat.description && <p className="text-[10px] text-gray-500">{cat.description}</p>}
                  </div>
                  <button 
                    onClick={() => handleDeleteCategory(cat._id)}
                    className="p-1.5 text-gray-300 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
