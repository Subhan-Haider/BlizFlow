'use client';

type CRMMetrics = any;
const generateCRMSummary = async (m: any) => "";
type BusinessMetrics = any;
const generateBusinessSummary = async (m: any) => "";
type ExpenseMetrics = any;
const generateExpenseSummary = async (m: any) => "";
type InventoryMetrics = any;
const generateInventorySummary = async (m: any) => "";
const handleGenerateAISummary = async () => { };



import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { useCollection } from '@/firebase/firestore/use-collection';
import { addDoc, collection, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Package, AlertTriangle, TrendingUp, Eye, EyeOff, Upload, X, Image as ImageIcon, Bot, Loader2, Zap, Edit, ExternalLink, MoreVertical, Star, DollarSign, Mail, Search, Filter } from 'lucide-react';
import { toast } from 'sonner';
import ReactMarkdown from 'react-markdown';
import roleService from '@/services/roleService';
import { FeatureLock } from '@/components/FeatureLock';

import { uploadImage } from '@/lib/utils/imageUpload';
import { Switch } from '@/components/ui/switch';


export default function InventoryPage() {
  return (
    <FeatureLock feature="inventory" featureName="Inventory">
      <InventoryContent />
    </FeatureLock>
  );
}

function ProductForm({
  name, setName,
  barcode, setBarcode,
  sku, setSku,
  price, setPrice,
  quantity, setQuantity,
  category, setCategory,
  imageUrls, setImageUrls,
  description, setDescription,
  sellInPOS, setSellInPOS,
  featured, setFeatured,
  uploadingImage,
  handleImageUpload,
  handleRemoveImage,
  minOrderQuantity, setMinOrderQuantity,
  maxOrderQuantity, setMaxOrderQuantity,
  buyPrice, setBuyPrice,
  purchaseSource, setPurchaseSource,
  purchaseLink, setPurchaseLink,
  purchaseEmail, setPurchaseEmail,
  lowStockThreshold, setLowStockThreshold,
  supplierPhone, setSupplierPhone,
  shelfLocation, setShelfLocation,
  weight, setWeight,
  unit, setUnit,
  taxPercentage, setTaxPercentage,
  processingFee, setProcessingFee,
  isRewriting, onRewriteField,
  variants, setVariants
}: any) {
  const [urlInput, setUrlInput] = useState('');

  const calculateTotalBuyCost = () => {
    const cost = parseFloat(buyPrice || '0') || 0;
    const tax = parseFloat(taxPercentage || '0') || 0;
    const fee = parseFloat(processingFee || '0') || 0;
    return cost + (cost * (tax / 100)) + fee;
  };
  return (
    <div className="space-y-4 py-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="barcode">Barcode</Label>
          <Input
            id="barcode"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            placeholder="Scan or enter barcode"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sku">SKU</Label>
          <Input
            id="sku"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="Product SKU (optional)"
          />
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="name">Product Name *</Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
            onClick={() => onRewriteField('name', name)}
            disabled={isRewriting === 'name' || !name}
          >
            {isRewriting === 'name' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Bot className="h-3 w-3 mr-1" />}
            AI Rewrite
          </Button>
        </div>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Product name"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="buyPrice" className="text-blue-600 dark:text-blue-400 font-semibold">Buy Cost ($)</Label>
          <Input
            id="buyPrice"
            type="number"
            step="0.01"
            value={buyPrice}
            onChange={(e) => setBuyPrice(e.target.value)}
            placeholder="0.00 (Base Cost)"
            className="border-blue-200 focus:ring-blue-500"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="price" className="text-green-600 dark:text-green-400 font-semibold">Sell Price ($) *</Label>
          <Input
            id="price"
            type="number"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
            className="border-green-200 focus:ring-green-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="taxPercentage">Tax (%)</Label>
          <Input
            id="taxPercentage"
            type="number"
            step="0.1"
            value={taxPercentage}
            onChange={(e) => setTaxPercentage(e.target.value)}
            placeholder="0"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="processingFee">Processing Fee ($)</Label>
          <Input
            id="processingFee"
            type="number"
            step="0.01"
            value={processingFee}
            onChange={(e) => setProcessingFee(e.target.value)}
            placeholder="0.00"
          />
        </div>
      </div>

      {(parseFloat(taxPercentage) > 0 || parseFloat(processingFee) > 0) && (
        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800 text-sm">
          <div className="flex justify-between items-center font-bold text-blue-900 dark:text-blue-100">
            <span>Total Buy Cost (per unit):</span>
            <span>${calculateTotalBuyCost().toFixed(2)}</span>
          </div>
          <p className="text-[10px] text-blue-600 dark:text-blue-400 mt-1">
            Base: ${parseFloat(buyPrice || '0').toFixed(2)} + Tax: ${(parseFloat(buyPrice || '0') * (parseFloat(taxPercentage || '0') / 100)).toFixed(2)} + Fee: ${parseFloat(processingFee || '0').toFixed(2)}
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="quantity">Stock Quantity *</Label>
          <div className="flex gap-2">
            <Input
              id="quantity"
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="0"
              className={`flex-1 ${variants?.length > 0 ? 'bg-gray-100 cursor-not-allowed' : ''}`}
              disabled={variants?.length > 0}
              title={variants?.length > 0 ? "Quantity is calculated from models" : ""}
            />
            <Select value={unit || 'pcs'} onValueChange={setUnit}>
              <SelectTrigger className="w-[100px]">
                <SelectValue placeholder="Unit" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pcs">Pcs</SelectItem>
                <SelectItem value="box">Box</SelectItem>
                <SelectItem value="kg">Kg</SelectItem>
                <SelectItem value="lb">Lb</SelectItem>
                <SelectItem value="ml">Ml</SelectItem>
                <SelectItem value="oz">Oz</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="purchaseSource">Supplier Name</Label>
          <Input
            id="purchaseSource"
            value={purchaseSource}
            onChange={(e) => setPurchaseSource(e.target.value)}
            placeholder="e.g. Alibaba, Local Wholesaler"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="purchaseLink">Purchase Link (URL)</Label>
          <Input
            id="purchaseLink"
            value={purchaseLink}
            onChange={(e) => setPurchaseLink(e.target.value)}
            placeholder="https://..."
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="purchaseEmail">Supplier Email</Label>
          <Input
            id="purchaseEmail"
            type="email"
            value={purchaseEmail}
            onChange={(e) => setPurchaseEmail(e.target.value)}
            placeholder="supplier@example.com"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="supplierPhone">Supplier Phone</Label>
          <Input
            id="supplierPhone"
            value={supplierPhone}
            onChange={(e) => setSupplierPhone(e.target.value)}
            placeholder="+1 (555) 000-0000"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="shelfLocation">Shelf/Warehouse Location</Label>
          <Input
            id="shelfLocation"
            value={shelfLocation}
            onChange={(e) => setShelfLocation(e.target.value)}
            placeholder="A-12-3"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="weight">Weight (kg/lb)</Label>
          <Input
            id="weight"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            placeholder="0.5"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="lowStockThreshold">Low Stock Alert at</Label>
          <Input
            id="lowStockThreshold"
            type="number"
            value={lowStockThreshold}
            onChange={(e) => setLowStockThreshold(e.target.value)}
            placeholder="10"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="minOrderQuantity">Min Order Qty (Bulk)</Label>
          <Input
            id="minOrderQuantity"
            type="number"
            min="1"
            value={minOrderQuantity}
            onChange={(e) => setMinOrderQuantity(e.target.value)}
            placeholder="1"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="maxOrderQuantity">Max Buy Limit</Label>
          <Input
            id="maxOrderQuantity"
            type="number"
            min="1"
            value={maxOrderQuantity}
            onChange={(e) => setMaxOrderQuantity(e.target.value)}
            placeholder="No limit"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="category" className="font-semibold">Category</Label>
        <div className="flex flex-col gap-2">
          <Select
            value={typeof category === 'string' && ['Trending', 'New Arrivals', 'Featured', 'Promotions', 'Uncategorized'].includes(category) ? category : (category ? 'Custom' : 'Uncategorized')}
            onValueChange={(val) => {
              if (val === 'Custom') {
                setCategory('');
              } else {
                setCategory(val);
              }
            }}
          >
            <SelectTrigger id="category" className="w-full">
              <SelectValue placeholder="Select a category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Trending">Trending</SelectItem>
              <SelectItem value="New Arrivals">New Arrivals</SelectItem>
              <SelectItem value="Featured">Featured</SelectItem>
              <SelectItem value="Promotions">Promotions</SelectItem>
              <SelectItem value="Uncategorized">Uncategorized</SelectItem>
              <SelectItem value="Custom">Custom (Type your own)...</SelectItem>
            </SelectContent>
          </Select>
          {typeof category === 'string' && !['Trending', 'New Arrivals', 'Featured', 'Promotions', 'Uncategorized'].includes(category) && (
            <Input
              id="category-custom"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Type custom category name (e.g. Shoes)"
              autoFocus
            />
          )}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="productImage">Product Image</Label>

        {/* Image Previews */}
        {imageUrls.length > 0 && (
          <div className="grid grid-cols-2 gap-2 mb-4">
            {imageUrls.map((url: string, index: number) => (
              <div key={index} className="relative aspect-square border rounded-lg overflow-hidden bg-gray-100">
                <img
                  src={url}
                  alt={`Product preview ${index + 1}`}
                  className="w-full h-full object-cover"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute top-1 right-1 h-6 w-6 rounded-full"
                  onClick={() => handleRemoveImage(index)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* File Upload */}
        <div className="flex gap-2">
          <Label
            htmlFor="imageFile"
            className="flex-1 cursor-pointer"
          >
            <div className="flex items-center justify-center gap-2 px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors">
              {uploadingImage ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm text-gray-600">Uploading...</span>
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 text-gray-600" />
                  <span className="text-sm text-gray-600">Choose Image from Computer</span>
                </>
              )}
            </div>
            <input
              id="imageFile"
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
              disabled={uploadingImage}
            />
          </Label>
        </div>

        {/* Or URL Input */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t"></span>
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2 text-muted-foreground">Or</span>
          </div>
        </div>

        <div className="flex gap-2">
          <Input
            id="imageUrl"
            type="url"
            placeholder="Paste image URL here"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                if (urlInput.trim()) {
                  setImageUrls([...imageUrls, urlInput.trim()]);
                  setUrlInput('');
                  toast.success('Image URL added!');
                }
              }
            }}
            disabled={uploadingImage}
            className="flex-1"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => {
              if (urlInput.trim()) {
                setImageUrls([...imageUrls, urlInput.trim()]);
                setUrlInput('');
                toast.success('Image URL added!');
              }
            }}
            disabled={uploadingImage || !urlInput.trim()}
            className="shrink-0"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="description">Description</Label>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
            onClick={() => onRewriteField('description', description, name)}
            disabled={isRewriting === 'description'}
          >
            {isRewriting === 'description' ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Bot className="h-3 w-3 mr-1" />}
            {description ? 'AI Rewrite' : 'AI Generate'}
          </Button>
        </div>
        <Textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Product description (optional)"
          rows={4}
        />
      </div>
      <div className="flex items-center justify-between p-3 border rounded-lg bg-gray-50 dark:bg-gray-900/50">
        <div className="space-y-0.5">
          <Label htmlFor="sellInPOS" className="text-sm font-semibold">Sell in POS</Label>
          <p className="text-xs text-muted-foreground">Make this product available in your Point of Sale system</p>
        </div>
        <Switch
          id="sellInPOS"
          checked={sellInPOS}
          onCheckedChange={setSellInPOS}
        />
      </div>

      <div className="flex items-center justify-between p-3 border rounded-lg bg-blue-50/50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800">
        <div className="space-y-0.5">
          <Label htmlFor="featured" className="text-sm font-semibold text-blue-900 dark:text-blue-100 flex items-center gap-2">
            <Star className="h-3.5 w-3.5 fill-blue-500 text-blue-500" />
            Featured Highlight
          </Label>
          <p className="text-xs text-blue-700/70 dark:text-blue-300/70">Showcase this in the "Top Products" banner on your store</p>
        </div>
        <Switch
          id="featured"
          checked={featured}
          onCheckedChange={setFeatured}
        />
      </div>

      <div className="space-y-4 pt-4 border-t border-gray-200 dark:border-gray-800">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="text-base font-bold">Product Models / Variations</Label>
            <p className="text-xs text-muted-foreground">Add multiple models like different sizes or phone versions</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setVariants([...variants, {
              id: Date.now().toString(),
              name: '',
              quantity: 0,
              sku: '',
              barcode: '',
              price: price || '0',
              buyPrice: buyPrice || '0',
              minOrderQuantity: 1,
              maxOrderQuantity: ''
            }])}
            className="border-blue-200 hover:bg-blue-50 text-blue-600"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Model
          </Button>
        </div>

        {variants.length > 0 ? (
          <div className="space-y-3">
            {variants.map((variant: any, index: number) => (
              <div key={variant.id} className="bg-gray-50 dark:bg-gray-900/50 p-4 rounded-xl border border-gray-200 dark:border-gray-800 transition-all hover:border-blue-300 dark:hover:border-blue-700 shadow-sm">
                <div className="grid grid-cols-12 gap-3 items-start">
                  <div className="col-span-11 grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase font-bold text-gray-500">Model Name</Label>
                      <Input
                        placeholder="e.g. iPhone 15 Pro Max"
                        value={variant.name}
                        onChange={(e) => {
                          const newVariants = [...variants];
                          newVariants[index].name = e.target.value;
                          setVariants(newVariants);
                        }}
                        className="h-9 text-sm border-gray-300 focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase font-bold text-gray-500">SKU</Label>
                      <Input
                        placeholder="Model SKU"
                        value={variant.sku}
                        onChange={(e) => {
                          const newVariants = [...variants];
                          newVariants[index].sku = e.target.value;
                          setVariants(newVariants);
                        }}
                        className="h-9 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase font-bold text-gray-500">Barcode</Label>
                      <Input
                        placeholder="Model Barcode"
                        value={variant.barcode}
                        onChange={(e) => {
                          const newVariants = [...variants];
                          newVariants[index].barcode = e.target.value;
                          setVariants(newVariants);
                        }}
                        className="h-9 text-sm"
                      />
                    </div>
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-100 rounded-full"
                      onClick={() => {
                        const newVariants = variants.filter((_: any, i: number) => i !== index);
                        setVariants(newVariants);
                        const total = newVariants.reduce((sum: any, v: any) => sum + (v.quantity || 0), 0);
                        setQuantity(total.toString());
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3 pt-3 border-t border-gray-200 dark:border-gray-800">
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold text-gray-500">Stock Level</Label>
                    <Input
                      type="number"
                      placeholder="0"
                      value={variant.quantity}
                      onChange={(e) => {
                        const newVariants = [...variants];
                        newVariants[index].quantity = parseInt(e.target.value) || 0;
                        setVariants(newVariants);
                        const total = newVariants.reduce((sum, v) => sum + (v.quantity || 0), 0);
                        setQuantity(total.toString());
                      }}
                      className="h-9 text-sm font-bold text-blue-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold text-gray-500">Buy Cost ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={variant.buyPrice}
                      onChange={(e) => {
                        const newVariants = [...variants];
                        newVariants[index].buyPrice = e.target.value;
                        setVariants(newVariants);
                      }}
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold text-gray-500">Sell Price ($)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={variant.price}
                      onChange={(e) => {
                        const newVariants = [...variants];
                        newVariants[index].price = e.target.value;
                        setVariants(newVariants);
                      }}
                      className="h-9 text-sm"
                    />
                  </div>
                </div>

                {/* Min / Max Order Qty per variant */}
                <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-dashed border-gray-200 dark:border-gray-700">
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold text-gray-500">Min Order Qty</Label>
                    <Input
                      type="number"
                      min="1"
                      placeholder="1"
                      value={variant.minOrderQuantity ?? 1}
                      onChange={(e) => {
                        const newVariants = [...variants];
                        newVariants[index].minOrderQuantity = parseInt(e.target.value) || 1;
                        setVariants(newVariants);
                      }}
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] uppercase font-bold text-gray-500">Max Buy Limit</Label>
                    <Input
                      type="number"
                      min="1"
                      placeholder="No limit"
                      value={variant.maxOrderQuantity ?? ''}
                      onChange={(e) => {
                        const newVariants = [...variants];
                        newVariants[index].maxOrderQuantity = e.target.value ? parseInt(e.target.value) : '';
                        setVariants(newVariants);
                      }}
                      className="h-9 text-sm"
                    />
                  </div>
                </div>
              </div>
            ))}
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-100 dark:border-blue-800 text-[10px] text-blue-600 dark:text-blue-400 space-y-1">
              <p className="font-bold flex items-center gap-1">
                <Package className="h-3 w-3" />
                Advanced Variation Control
              </p>
              <p className="italic">
                Note: Individual models can have their own unique pricing, SKUs, and stock levels. Total stock is auto-calculated.
              </p>
            </div>
          </div>
        ) : (
          <div
            className="flex flex-col items-center justify-center py-8 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-dashed border-gray-300 dark:border-gray-700 cursor-pointer hover:bg-gray-100 transition-colors"
            onClick={() => setVariants([...variants, {
              id: Date.now().toString(),
              name: '',
              quantity: 0,
              sku: '',
              barcode: '',
              price: price || '0',
              buyPrice: buyPrice || '0',
              minOrderQuantity: 1,
              maxOrderQuantity: ''
            }])}
          >
            <Plus className="h-6 w-6 text-gray-400 mb-2" />
            <p className="text-xs text-muted-foreground italic">
              No models added. Click to add different variations.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function InventoryContent() {
  const { user } = useUser();
  const [ownerId, setOwnerId] = useState<string | null>(null);

  // Get owner ID (for staff, use ownerId; for owner, use own uid)
  useEffect(() => {
    const getOwnerId = async () => {
      if (!user) return;
      const userRole = await roleService.getUserRole(user.uid);
      const id = userRole === 'owner' ? user.uid : (await roleService.getOwnerId(user.uid)) || user.uid;
      setOwnerId(id);
    };
    getOwnerId();
  }, [user]);

  const { data: products, loading } = useCollection(
    ownerId ? `users/${ownerId}/inventory` : null,
    { limitCount: 50 } // Reduced for 60-80% less data loaded
  );

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState('');
  const [sku, setSku] = useState('');
  const [price, setPrice] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [category, setCategory] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [description, setDescription] = useState('');
  const [purchaseSource, setPurchaseSource] = useState('');
  const [purchaseLink, setPurchaseLink] = useState('');
  const [purchaseEmail, setPurchaseEmail] = useState('');
  const [sellInPOS, setSellInPOS] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [minOrderQuantity, setMinOrderQuantity] = useState('1');
  const [maxOrderQuantity, setMaxOrderQuantity] = useState('');

  const [lowStockThreshold, setLowStockThreshold] = useState('10');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [shelfLocation, setShelfLocation] = useState('');
  const [weight, setWeight] = useState('');
  const [unit, setUnit] = useState('pcs');
  const [taxPercentage, setTaxPercentage] = useState('0');
  const [processingFee, setProcessingFee] = useState('0');
  const [variants, setVariants] = useState<any[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Edit State
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  // AI Rewrite State
  const [isRewriting, setIsRewriting] = useState<'name' | 'description' | null>(null);

  const handleRewriteField = async (field: 'name' | 'description', currentValue: string, productName?: string) => {
    if (!currentValue && field === 'name') {
      toast.error('Please enter a product name first');
      return;
    }

    setIsRewriting(field);
    try {
      const text = currentValue.trim().replace(/[ \t]{2,}/g, ' ');
      if (field === 'name') {
        setName(text);
      } else if (text) {
        setDescription(text.replace(/^This product is perfect for /i, 'Ideal for '));
      } else {
        const item = (productName || name).trim();
        if (!item) return toast.error('Please enter a product name first');
        setDescription('Interested in ' + item + '? Contact us for details and availability.');
      }
      toast.success(text ? 'Existing wording preserved.' : 'Description added.');
    } catch (error) {
      console.error('Error rewriting:', error);
      toast.error('Failed to rewrite. Please try again.');
    } finally {
      setIsRewriting(null);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (max 10MB before optimization)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image size must be less than 10MB');
      return;
    }

    setUploadingImage(true);

    try {
      // Show optimization message for large files
      if (file.size > 1024 * 1024) {
        toast.info('Optimizing image for faster upload...', { duration: 2000 });
      }

      // Use unified upload function (prioritizes cloud storage: Google Drive/OneDrive, falls back to Firebase)
      const result = await uploadImage(file, {
        path: `products/${user.uid}/`,
        optimization: {
          maxWidth: 1200,
          maxHeight: 1200,
          quality: 0.65,
          maxSizeKB: 250,
        },
        showProgress: true,
        onProgress: (progress) => {
          console.log(`Upload progress: ${progress.toFixed(0)}%`);
        },
      });

      if (result.success && result.url) {
        setImageUrls(prev => [...prev, result.url!]);
        const provider = result.storageProvider === 'google-drive' ? 'Google Drive' : 'browser storage';
        toast.success(`Image saved to ${provider}! (${result.optimizedSize || result.originalSize})`);
      } else {
        throw new Error(result.error || 'Failed to upload image');
      }
    } catch (error: any) {
      console.error('Error uploading image:', error);
      toast.error(error.message || 'Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemoveImage = (index: number) => {
    setImageUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleAddProduct = async () => {
    if (!user || !name || !price || !quantity) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSaving(true);
    try {
      // Get owner ID (for staff, use ownerId; for owner, use own uid)
      const userRole = await roleService.getUserRole(user.uid);
      const ownerId = userRole === 'owner' ? user.uid : (await roleService.getOwnerId(user.uid)) || user.uid;

      await addDoc(collection(db, `users/${ownerId}/inventory`), {
        name,
        barcode: barcode || null,
        sku: sku || `SKU-${Date.now()}`,
        price: parseFloat(price),
        buyPrice: buyPrice ? parseFloat(buyPrice) : 0,
        quantity: parseInt(quantity),
        category: category || 'Uncategorized',
        imageUrls: imageUrls.length > 0 ? imageUrls : [],
        imageUrl: imageUrls[0] || null, // Keep legacy field for compatibility
        description: description || null,
        purchaseSource: purchaseSource || null,
        purchaseLink: purchaseLink || null,
        purchaseEmail: purchaseEmail || null,
        visibleToCustomers: true,
        sellInPOS: sellInPOS,
        featured: featured,
        minOrderQuantity: minOrderQuantity ? parseInt(minOrderQuantity) : 1,
        maxOrderQuantity: maxOrderQuantity ? parseInt(maxOrderQuantity) : null,
        lowStockThreshold: lowStockThreshold ? parseInt(lowStockThreshold) : 10,
        supplierPhone: supplierPhone || null,
        shelfLocation: shelfLocation || null,
        weight: weight || null,
        unit: unit || 'pcs',
        taxPercentage: parseFloat(taxPercentage || '0'),
        processingFee: parseFloat(processingFee || '0'),
        variants: variants || [],
        createdAt: new Date().toISOString(),
        createdBy: user.uid,
      });

      toast.success('Product added successfully!');
      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error adding product:', error);
      toast.error('Failed to add product');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateProduct = async () => {
    if (!user || !ownerId || !editingProduct || !name || !price || !quantity) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsSaving(true);
    try {
      await updateDoc(doc(db, `users/${ownerId}/inventory`, editingProduct.id), {
        name,
        barcode: barcode || null,
        sku: sku || editingProduct.sku,
        price: parseFloat(price),
        buyPrice: buyPrice ? parseFloat(buyPrice) : 0,
        quantity: parseInt(quantity),
        category: category || 'Uncategorized',
        imageUrls: imageUrls.length > 0 ? imageUrls : [],
        imageUrl: imageUrls[0] || null,
        description: description || null,
        purchaseSource: purchaseSource || null,
        purchaseLink: purchaseLink || null,
        purchaseEmail: purchaseEmail || null,
        sellInPOS: sellInPOS,
        featured: featured,
        minOrderQuantity: minOrderQuantity ? parseInt(minOrderQuantity) : 1,
        maxOrderQuantity: maxOrderQuantity ? parseInt(maxOrderQuantity) : null,
        lowStockThreshold: lowStockThreshold ? parseInt(lowStockThreshold) : 10,
        supplierPhone: supplierPhone || null,
        shelfLocation: shelfLocation || null,
        weight: weight || null,
        unit: unit || 'pcs',
        taxPercentage: parseFloat(taxPercentage || '0'),
        processingFee: parseFloat(processingFee || '0'),
        variants: variants || [],
        updatedAt: new Date().toISOString(),
      });

      toast.success('Product updated successfully!');
      setIsEditDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error updating product:', error);
      toast.error('Failed to update product');
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setName('');
    setBarcode('');
    setSku('');
    setPrice('');
    setBuyPrice('');
    setQuantity('');
    setCategory('');
    setImageUrls([]);
    setDescription('');
    setPurchaseSource('');
    setPurchaseLink('');
    setPurchaseEmail('');
    setSellInPOS(true);
    setFeatured(false);
    setMinOrderQuantity('1');
    setMaxOrderQuantity('');
    setLowStockThreshold('10');
    setSupplierPhone('');
    setShelfLocation('');
    setWeight('');
    setUnit('pcs');
    setTaxPercentage('0');
    setProcessingFee('0');
    setVariants([]);
    setEditingProduct(null);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!user || !ownerId) return;
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      await deleteDoc(doc(db, `users/${ownerId}/inventory`, productId));
      toast.success('Product deleted successfully!');
    } catch (error) {
      console.error('Error deleting product:', error);
      toast.error('Failed to delete product');
    }
  };

  const handleUpdateQuantity = async (productId: string, newQuantity: number) => {
    if (!user || !ownerId) return;
    try {
      await updateDoc(doc(db, `users/${ownerId}/inventory`, productId), {
        quantity: newQuantity,
      });
      toast.success('Quantity updated!');
    } catch (error) {
      console.error('Error updating quantity:', error);
      toast.error('Failed to update quantity');
    }
  };

  const handleToggleVisibility = async (productId: string, currentVisibility: boolean) => {
    if (!ownerId) return;
    try {
      await updateDoc(doc(db, `users/${ownerId}/inventory`, productId), {
        visibleToCustomers: !currentVisibility,
      });
      toast.success(`Product ${!currentVisibility ? 'shown to' : 'hidden from'} customers`);
    } catch (error) {
      console.error('Error updating visibility:', error);
      toast.error('Failed to update visibility');
    }
  };

  const lowStockProducts = products?.filter((p: any) => (p.quantity || 0) < (p.lowStockThreshold || 10)) || [];
  const outOfStockProducts = products?.filter((p: any) => (p.quantity || 0) === 0) || [];
  const totalValue = products?.reduce((sum: number, p: any) => sum + ((p.price || 0) * (p.quantity || 0)), 0) || 0;
  const totalInvestment = products?.reduce((sum: number, p: any) => sum + ((p.buyPrice || 0) * (p.quantity || 0)), 0) || 0;
  const potentialProfit = totalValue - totalInvestment;

  // Calculate categories
  const categories = new Set(products?.map((p: any) => p.category || 'Uncategorized') || []);
  const categoryCount = categories.size;

  // Find top category
  const categoryTotals: Record<string, number> = {};
  products?.forEach((p: any) => {
    const cat = p.category || 'Uncategorized';
    categoryTotals[cat] = (categoryTotals[cat] || 0) + ((p.price || 0) * (p.quantity || 0));
  });
  const topCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];

  const handleGenerateAISummary = async () => {
    if (!products || products.length === 0) {
      toast.error('No products to analyze. Please add products first.');
      return;
    }

    setIsGeneratingSummary(true);
    try {
      const inventoryMetrics: InventoryMetrics = {
        totalProducts: products.length,
        totalValue: totalValue,
        totalInvestment: totalInvestment,
        potentialProfit: potentialProfit,
        categoryCount: categoryCount,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
        topCategory: topCategory?.[0],
        topCategoryValue: topCategory?.[1],
        isBalanced: categoryCount > 3 && Object.values(categoryTotals).every(v => v < totalValue * 0.5),
      };
      const summary = await generateInventorySummary(inventoryMetrics);
      setAiSummary(summary);
    } catch (error: any) {
      console.error('Error generating inventory summary:', error);
      toast.error(error.message || 'Failed to generate inventory summary. Please check your AI API configuration.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto py-6 lg:py-8 px-4 sm:px-6 max-w-7xl">
        {/* Header Section */}
        <div className="mb-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">
                Inventory
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">Track stock, costs, and selling prices.</p>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
              <div className="relative min-w-40 flex-1 lg:w-60">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  aria-label="Search inventory"
                  placeholder="Search products, SKU, or model"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-10 pl-9"
                />
              </div>

              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger aria-label="Filter by category" className="h-10 w-36">
                  <Filter className="h-3 w-3 mr-2" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Categories</SelectItem>
                  {Array.from(categories).map((cat: string) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Dialog open={isDialogOpen} onOpenChange={(open) => {
                setIsDialogOpen(open);
                if (!open) {
                  // Reset form when dialog closes
                  setName('');
                  setBarcode('');
                  setSku('');
                  setPrice('');
                  setQuantity('');
                  setCategory('');
                  setImageUrls([]);
                  setDescription('');
                  setMinOrderQuantity('1');
                  setMaxOrderQuantity('');
                  setTaxPercentage('0');
                  setProcessingFee('0');
                  setVariants([]);
                }
              }}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add product
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Product</DialogTitle>
                    <DialogDescription>Add a new product to your inventory</DialogDescription>
                  </DialogHeader>
                  <div className="max-h-[70vh] overflow-y-auto px-1">
                    <ProductForm
                      name={name} setName={setName}
                      barcode={barcode} setBarcode={setBarcode}
                      sku={sku} setSku={setSku}
                      price={price} setPrice={setPrice}
                      quantity={quantity} setQuantity={setQuantity}
                      category={category} setCategory={setCategory}
                      imageUrls={imageUrls} setImageUrls={setImageUrls}
                      description={description} setDescription={setDescription}
                      sellInPOS={sellInPOS} setSellInPOS={setSellInPOS}
                      featured={featured} setFeatured={setFeatured}
                      uploadingImage={uploadingImage}
                      handleImageUpload={handleImageUpload}
                      handleRemoveImage={handleRemoveImage}
                      minOrderQuantity={minOrderQuantity} setMinOrderQuantity={setMinOrderQuantity}
                      maxOrderQuantity={maxOrderQuantity} setMaxOrderQuantity={setMaxOrderQuantity}
                      buyPrice={buyPrice} setBuyPrice={setBuyPrice}
                      purchaseSource={purchaseSource} setPurchaseSource={setPurchaseSource}
                      purchaseLink={purchaseLink} setPurchaseLink={setPurchaseLink}
                      purchaseEmail={purchaseEmail} setPurchaseEmail={setPurchaseEmail}
                      lowStockThreshold={lowStockThreshold} setLowStockThreshold={setLowStockThreshold}
                      supplierPhone={supplierPhone} setSupplierPhone={setSupplierPhone}
                      shelfLocation={shelfLocation} setShelfLocation={setShelfLocation}
                      weight={weight} setWeight={setWeight}
                      unit={unit} setUnit={setUnit}
                      taxPercentage={taxPercentage} setTaxPercentage={setTaxPercentage}
                      processingFee={processingFee} setProcessingFee={setProcessingFee}
                      isRewriting={isRewriting} onRewriteField={handleRewriteField}
                      variants={variants} setVariants={setVariants}
                    />
                    <Button onClick={handleAddProduct} disabled={isSaving || uploadingImage} className="w-full mt-6">
                      {isSaving ? 'Adding...' : 'Add Product'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>

              {/* Edit Dialog */}
              <Dialog open={isEditDialogOpen} onOpenChange={(open) => {
                setIsEditDialogOpen(open);
                if (!open) resetForm();
              }}>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Edit Product: {editingProduct?.name}</DialogTitle>
                    <DialogDescription>Update your product details</DialogDescription>
                  </DialogHeader>
                  <div className="max-h-[70vh] overflow-y-auto px-1">
                    <ProductForm
                      name={name} setName={setName}
                      sku={sku} setSku={setSku}
                      price={price} setPrice={setPrice}
                      quantity={quantity} setQuantity={setQuantity}
                      category={category} setCategory={setCategory}
                      imageUrls={imageUrls} setImageUrls={setImageUrls}
                      description={description} setDescription={setDescription}
                      sellInPOS={sellInPOS} setSellInPOS={setSellInPOS}
                      featured={featured} setFeatured={setFeatured}
                      uploadingImage={uploadingImage}
                      handleImageUpload={handleImageUpload}
                      handleRemoveImage={handleRemoveImage}
                      minOrderQuantity={minOrderQuantity} setMinOrderQuantity={setMinOrderQuantity}
                      maxOrderQuantity={maxOrderQuantity} setMaxOrderQuantity={setMaxOrderQuantity}
                      buyPrice={buyPrice} setBuyPrice={setBuyPrice}
                      purchaseSource={purchaseSource} setPurchaseSource={setPurchaseSource}
                      purchaseLink={purchaseLink} setPurchaseLink={setPurchaseLink}
                      purchaseEmail={purchaseEmail} setPurchaseEmail={setPurchaseEmail}
                      lowStockThreshold={lowStockThreshold} setLowStockThreshold={setLowStockThreshold}
                      supplierPhone={supplierPhone} setSupplierPhone={setSupplierPhone}
                      shelfLocation={shelfLocation} setShelfLocation={setShelfLocation}
                      weight={weight} setWeight={setWeight}
                      unit={unit} setUnit={setUnit}
                      taxPercentage={taxPercentage} setTaxPercentage={setTaxPercentage}
                      processingFee={processingFee} setProcessingFee={setProcessingFee}
                      isRewriting={isRewriting} onRewriteField={handleRewriteField}
                      variants={variants} setVariants={setVariants}
                    />
                    <Button onClick={handleUpdateProduct} disabled={isSaving || uploadingImage} className="w-full mt-6 bg-blue-600 hover:bg-blue-700">
                      {isSaving ? 'Saving Changes...' : 'Update Product'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <dl className="mb-4 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {[
            ['Products', String(products?.length ?? 0)],
            ['Stock cost', '$' + totalInvestment.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })],
            ['Retail value', '$' + totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })],
            ['Potential profit', '$' + potentialProfit.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0 rounded-xl border bg-card px-3 py-3 sm:px-4">
              <dt className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</dt>
              <dd className="mt-1 break-words text-lg font-semibold tabular-nums sm:text-xl">{loading ? '-' : value}</dd>
            </div>
          ))}
        </dl>

        {lowStockProducts.length > 0 && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-900 dark:text-amber-200">
            <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
            {lowStockProducts.length} {lowStockProducts.length === 1 ? 'product is' : 'products are'} low in stock
          </div>
        )}

        {/* Products List */}
        {loading ? (
          <Card className="bg-white dark:bg-gray-800/50 shadow-lg border-0">
            <CardContent className="py-12">
              <div className="flex flex-col items-center justify-center">
                <Package className="h-8 w-8 animate-pulse text-blue-600 dark:text-blue-400 mb-4" />
                <p className="text-center text-muted-foreground">Loading products...</p>
              </div>
            </CardContent>
          </Card>
        ) : !products || products.length === 0 ? (
          <Card className="bg-white dark:bg-gray-800/50 shadow-lg border-0">
            <CardContent className="py-16 text-center">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-blue-100 to-emerald-100 dark:from-blue-900/30 dark:to-emerald-900/30 rounded-full flex items-center justify-center">
                  <Package className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">No products in inventory</h3>
                <p className="text-muted-foreground mb-6">Get started by adding your first product</p>
                <Button onClick={() => setIsDialogOpen(true)} className="bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700 text-white shadow-lg">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Product
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {/* Search Results Count */}
            {(searchQuery || selectedCategory !== 'All') && (
              <div className="flex items-center justify-between px-1">
                <p className="text-sm text-muted-foreground">
                  Found <span className="font-semibold text-foreground">{
                    products.filter((p: any) => {
                      const matchesSearch = p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        p.sku?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        p.variants?.some((v: any) => v.name?.toLowerCase().includes(searchQuery.toLowerCase()) || v.sku?.toLowerCase().includes(searchQuery.toLowerCase()));
                      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
                      return matchesSearch && matchesCategory;
                    }).length
                  }</span> products
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
                  className="h-8 text-xs"
                >
                  Clear Filters
                </Button>
              </div>
            )}

            <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
              {products
                .filter((p: any) => {
                  const matchesSearch = p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    p.sku?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    p.variants?.some((v: any) => v.name?.toLowerCase().includes(searchQuery.toLowerCase()) || v.sku?.toLowerCase().includes(searchQuery.toLowerCase()));
                  const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
                  return matchesSearch && matchesCategory;
                })
                .map((product: any) => {
                  return (
                    <Card key={product.id} className="min-w-0 shadow-none">
                      <CardHeader className="p-4 pb-3">
                        <div className="flex items-start gap-3">
                          <div className="relative grid size-12 shrink-0 place-items-center overflow-hidden rounded-md border bg-muted">
                            <Package aria-hidden="true" className="size-4 text-muted-foreground" />
                            {(product.imageUrls?.[0] || product.imageUrl) && (
                              <img
                                src={product.imageUrls?.[0] || product.imageUrl}
                                alt=""
                                loading="lazy"
                                className="absolute inset-0 h-full w-full bg-muted object-cover"
                                onError={event => { event.currentTarget.hidden = true; }}
                              />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <CardTitle className="break-words text-sm font-semibold leading-snug">
                                  {product.name}
                                </CardTitle>
                                <CardDescription className="truncate text-sm">{product.sku || 'No SKU'}</CardDescription>
                              </div>
                              <div className="flex shrink-0 gap-0.5">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleToggleVisibility(product.id, product.visibleToCustomers !== false)}
                                  className="flex-shrink-0 h-8 w-8 p-0"
                                  title={product.visibleToCustomers !== false ? 'Visible to customers - Click to hide' : 'Hidden from customers - Click to show'}
                                >
                                  {product.visibleToCustomers !== false ? (
                                    <Eye className="h-4 w-4 text-green-600 dark:text-green-400" />
                                  ) : (
                                    <EyeOff className="h-4 w-4 text-gray-400" />
                                  )}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 text-muted-foreground"
                                  onClick={() => {
                                    setEditingProduct(product);
                                    setName(product.name);
                                    setBarcode(product.barcode || '');
                                    setSku(product.sku || '');
                                    setPrice(product.price?.toString() || '');
                                    setBuyPrice(product.buyPrice?.toString() || '');
                                    setQuantity(product.quantity?.toString() || '');
                                    setCategory(product.category || '');
                                    setImageUrls(product.imageUrls || (product.imageUrl ? [product.imageUrl] : []));
                                    setDescription(product.description || '');
                                    setPurchaseSource(product.purchaseSource || '');
                                    setPurchaseLink(product.purchaseLink || '');
                                    setPurchaseEmail(product.purchaseEmail || '');
                                    setLowStockThreshold(product.lowStockThreshold?.toString() || '10');
                                    setSupplierPhone(product.supplierPhone || '');
                                    setShelfLocation(product.shelfLocation || '');
                                    setWeight(product.weight || '');
                                    setUnit(product.unit || 'pcs');
                                    setTaxPercentage((product.taxPercentage || 0).toString());
                                    setProcessingFee((product.processingFee || 0).toString());
                                    setSellInPOS(product.sellInPOS !== false);
                                    setFeatured(product.featured === true);
                                    setMinOrderQuantity(product.minOrderQuantity?.toString() || '1');
                                    setMaxOrderQuantity(product.maxOrderQuantity?.toString() || '');
                                    setVariants(product.variants || []);
                                    setIsEditDialogOpen(true);
                                  }}
                                  title="Edit product" aria-label={`Edit ${product.name}`}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                            <div className="flex items-center mt-2 flex-wrap gap-1">
                              <Badge variant="outline" className="max-w-full break-words text-xs font-normal">
                                {product.category || 'Standard'}
                              </Badge>
                              {product.sellInPOS && (
                                <Badge variant="outline" className="border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-800 dark:text-emerald-300">
                                  POS
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3 px-4 pb-4 pt-0">
                        <dl className="grid grid-cols-2 gap-2 rounded-lg bg-muted/55 px-3 py-2">
                          <div>
                            <dt className="text-xs text-muted-foreground">Sell price</dt>
                            <dd className="font-semibold tabular-nums">{'$' + (product.price || 0).toFixed(2)}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-muted-foreground">In stock</dt>
                            <dd className={product.quantity < (product.lowStockThreshold ?? 10) ? 'font-semibold text-amber-700 dark:text-amber-300' : 'font-semibold'}>
                              {product.quantity || 0} <span className="text-xs font-normal text-muted-foreground">{product.unit || 'pcs'}</span>
                            </dd>
                          </div>
                        </dl>
                        <details className="rounded-lg border px-3 py-2">
                          <summary className="cursor-pointer text-xs font-medium">Cost and product details</summary>
                          <dl className="mt-3 grid grid-cols-3 gap-2 text-xs tabular-nums">
                            {[
                              ['Buy cost', product.buyPrice || 0],
                              ['Stock cost', (product.buyPrice || 0) * (product.quantity || 0)],
                              ['Profit per unit', (product.price || 0) - (product.buyPrice || 0)],
                            ].map(([label, value]) => (
                              <div key={label}>
                                <dt className="text-muted-foreground">{label}</dt>
                                <dd className="mt-1 font-medium">{'$' + Number(value).toFixed(2)}</dd>
                              </div>
                            ))}
                          </dl>

                          {product.variants && product.variants.length > 0 && (
                            <div className="space-y-1 mt-2 p-2 bg-gray-50 dark:bg-gray-900/30 rounded border border-gray-100 dark:border-gray-800">
                              <p className="text-[10px] uppercase font-bold text-gray-500 mb-1">Model Breakdown:</p>
                              {product.variants.map((v: any) => (
                                <div key={v.id} className="flex justify-between text-[11px] items-center">
                                  <div className="flex flex-col">
                                    <span className="text-muted-foreground truncate max-w-[120px]">{v.name}</span>
                                    {v.price && parseFloat(v.price) !== product.price && (
                                      <span className="text-[9px] text-green-600 font-bold">${parseFloat(v.price).toFixed(2)}</span>
                                    )}
                                  </div>
                                  <span className={`font-medium whitespace-nowrap ${v.quantity < 5 ? 'text-red-500 font-bold' : ''}`}>
                                    {v.quantity} {product.unit || 'pcs'}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {product.purchaseSource && (
                            <div className="flex flex-col gap-1.5 pt-1 border-t border-dashed border-gray-100 dark:border-gray-800">
                              <div className="flex justify-between items-center">
                                <span className="text-xs text-muted-foreground">Supplier:</span>
                                <span className="text-xs font-semibold">{product.purchaseSource}</span>
                              </div>
                              <div className="flex gap-2 justify-end">
                                {product.purchaseLink && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 px-2 text-[10px] text-blue-600 hover:text-blue-700"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      window.open(product.purchaseLink, '_blank');
                                    }}
                                  >
                                    <ExternalLink className="h-3 w-3 mr-1" />
                                    Buy Link
                                  </Button>
                                )}
                                {product.purchaseEmail && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 px-2 text-[10px] text-emerald-600 hover:text-emerald-700"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      window.location.href = `mailto:${product.purchaseEmail}?subject=Reorder: ${product.name}`;
                                    }}
                                  >
                                    <Mail className="h-3 w-3 mr-1" />
                                    Order Email
                                  </Button>
                                )}
                              </div>
                            </div>
                          )}
                        </details>
                        <div className="flex items-center justify-between gap-2 border-t pt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-muted-foreground"
                            onClick={() => {
                              // Find the first published page to preview
                              const previewUrl = `/store/${ownerId}`;
                              window.open(previewUrl, '_blank');
                            }}
                          >
                            <ExternalLink className="h-4 w-4 mr-1" />
                            Preview store
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={`Delete ${product.name}`}
                            onClick={() => handleDeleteProduct(product.id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20 border-red-200 dark:border-red-800"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
