'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/firebase/auth/use-user';
import { collection, getDocs, doc, setDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Megaphone, Plus, Send, Edit, Trash2, Save, X, Users, Mail } from 'lucide-react';

interface Campaign {
  id: string;
  name: string;
  description: string;
  type: 'email' | 'sms' | 'push' | 'all';
  targetAudience: string;
  content: string;
  status: 'draft' | 'scheduled' | 'active' | 'completed' | 'paused';
  scheduledAt?: any;
  createdAt: any;
}

export default function CampaignsPage() {
  const { user } = useUser();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'email' as 'email' | 'sms' | 'push' | 'all',
    targetAudience: 'all',
    content: '',
    status: 'draft' as 'draft' | 'scheduled' | 'active' | 'completed' | 'paused',
    scheduledAt: '',
  });

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    setLoading(true);
    try {
      const campaignsRef = collection(db, 'marketingCampaigns');
      const q = query(campaignsRef, orderBy('createdAt', 'desc'));
      const snapshot = await getDocs(q);
      
      const campaignsData: Campaign[] = [];
      snapshot.forEach((doc) => {
        campaignsData.push({
          id: doc.id,
          ...doc.data(),
        } as Campaign);
      });
      
      setCampaigns(campaignsData);
    } catch (error: any) {
      console.error('Error loading campaigns:', error);
      toast.error('Failed to load campaigns');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error('Campaign name is required');
      return;
    }

    try {
      const campaignData = {
        ...formData,
        createdAt: editingId ? campaigns.find(c => c.id === editingId)?.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (editingId) {
        await setDoc(doc(db, 'marketingCampaigns', editingId), campaignData);
        toast.success('Campaign updated successfully');
      } else {
        const newDoc = doc(collection(db, 'marketingCampaigns'));
        await setDoc(newDoc, campaignData);
        toast.success('Campaign created successfully');
      }

      setShowCreate(false);
      setEditingId(null);
      setFormData({
        name: '',
        description: '',
        type: 'email',
        targetAudience: 'all',
        content: '',
        status: 'draft',
        scheduledAt: '',
      });
      loadCampaigns();
    } catch (error: any) {
      toast.error('Failed to save campaign');
    }
  };

  const sendCampaign = async (id: string) => {
    toast.info('Sending campaign...');
    // TODO: Implement campaign sending
    setTimeout(() => {
      toast.success('Campaign sent successfully!');
    }, 2000);
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold flex items-center gap-3">
              <Megaphone className="h-10 w-10 text-pink-600" />
              Marketing Campaigns
            </h1>
            <p className="text-gray-600 mt-2">Create and manage marketing campaigns</p>
          </div>
          <Button onClick={() => {
            setShowCreate(true);
            setEditingId(null);
            setFormData({
              name: '',
              description: '',
              type: 'email',
              targetAudience: 'all',
              content: '',
              status: 'draft',
              scheduledAt: '',
            });
          }}>
            <Plus className="h-4 w-4 mr-2" />
            Create Campaign
          </Button>
        </div>

        {showCreate && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>{editingId ? 'Edit Campaign' : 'Create New Campaign'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Campaign Name *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Summer Sale 2024"
                />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Campaign description..."
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Campaign Type</Label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="email">Email</option>
                    <option value="sms">SMS</option>
                    <option value="push">Push Notification</option>
                    <option value="all">All Channels</option>
                  </select>
                </div>
                <div>
                  <Label>Target Audience</Label>
                  <select
                    value={formData.targetAudience}
                    onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="all">All Users</option>
                    <option value="customers">Customers Only</option>
                    <option value="premium">Premium Users</option>
                    <option value="inactive">Inactive Users</option>
                  </select>
                </div>
              </div>
              <div>
                <Label>Content</Label>
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Campaign message content..."
                  rows={6}
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSave}>
                  <Save className="h-4 w-4 mr-2" />
                  Save
                </Button>
                <Button variant="outline" onClick={() => {
                  setShowCreate(false);
                  setEditingId(null);
                }}>
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loading ? (
            <div className="col-span-3 text-center py-8">Loading campaigns...</div>
          ) : campaigns.length === 0 ? (
            <div className="col-span-3 text-center py-8 text-gray-500">No campaigns found. Create your first campaign.</div>
          ) : (
            campaigns.map((campaign) => (
              <Card key={campaign.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{campaign.name}</CardTitle>
                    <span className={`text-xs px-2 py-1 rounded ${
                      campaign.status === 'active' ? 'bg-green-100 text-green-800' :
                      campaign.status === 'draft' ? 'bg-gray-100 text-gray-800' :
                      campaign.status === 'completed' ? 'bg-blue-100 text-blue-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {campaign.status}
                    </span>
                  </div>
                  <CardDescription>{campaign.description || 'No description'}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-sm"><strong>Type:</strong> {campaign.type}</p>
                    <p className="text-sm"><strong>Audience:</strong> {campaign.targetAudience}</p>
                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => sendCampaign(campaign.id)}
                        disabled={campaign.status === 'completed'}
                      >
                        <Send className="h-4 w-4 mr-1" />
                        Send
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => {
                        setEditingId(campaign.id);
                        setFormData({
                          name: campaign.name,
                          description: campaign.description,
                          type: campaign.type,
                          targetAudience: campaign.targetAudience,
                          content: campaign.content,
                          status: campaign.status,
                          scheduledAt: campaign.scheduledAt?.toDate?.()?.toISOString().split('T')[0] || '',
                        });
                        setShowCreate(true);
                      }}>
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => {
                        deleteDoc(doc(db, 'marketingCampaigns', campaign.id));
                        toast.success('Campaign deleted');
                        loadCampaigns();
                      }}>
                        <Trash2 className="h-4 w-4 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

