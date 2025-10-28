import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Vote, Plus, Edit, Trash2, Upload, LogOut, Users, TrendingUp, DollarSign, Download, Settings, CreditCard, BarChart3, Image as ImageIcon, X, Search, Filter, RefreshCw, Activity, Target, Award, Bell } from 'lucide-react';
import { initializeDatabase, getContestants, addContestant, updateContestant, deleteContestant, Contestant, getBundles, addBundle, updateBundle, deleteBundle, VoteBundle, getPayments, getTotalRevenue, getTotalVotes, getNotifications, markNotificationAsRead, exportContestantsToCSV, exportPaymentsToCSV } from '../lib/database-api';
import { uploadImage, validateImageFile, createImagePreview, revokeImagePreview } from '../lib/image-upload';
import { useNotifications, NotificationUtils } from '../lib/notifications';
import NotificationCenter from './NotificationCenter';
import AnalyticsDashboard from './AnalyticsDashboard';

export default function AdminDashboard() {
  const [contestants, setContestants] = useState<Contestant[]>([]);
  const [bundles, setBundles] = useState<VoteBundle[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'contestants' | 'bundles' | 'payments' | 'analytics' | 'notifications' | 'search'>('contestants');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Contestant[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [votingStats, setVotingStats] = useState<any>(null);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [totalVotes, setTotalVotes] = useState(0);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingContestant, setEditingContestant] = useState<Contestant | null>(null);
  const [editingBundle, setEditingBundle] = useState<VoteBundle | null>(null);
  const navigate = useNavigate();

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    photo_url: '',
    votes: 0
  });

  // Image upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [bundleFormData, setBundleFormData] = useState({
    name: '',
    amount_usd: 0,
    votes: 0
  });

  const { notifications: realTimeNotifications, unreadCount } = useNotifications();

  useEffect(() => {
    (async () => {
      try {
        await initializeDatabase();
        await loadData();
        await loadVotingStats();
      } catch (error) {
        console.error('Error initializing dashboard data:', error);
      }
    })();
  }, []);

  useEffect(() => {
    setNotifications(realTimeNotifications);
  }, [realTimeNotifications]);

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const [revenue, votes] = await Promise.all([
          getTotalRevenue(),
          getTotalVotes()
        ]);
        setTotalRevenue(revenue);
        setTotalVotes(votes);
      } catch (error) {
        console.error('Error loading analytics:', error);
      }
    }
    loadAnalytics();
  }, [payments]);

  async function loadData() {
    try {
      const contestantsData = await getContestants();
      const bundlesData = await getBundles();
      const paymentsData = await getPayments();
      const notificationsData = await getNotifications();
      
      setContestants(contestantsData);
      setBundles(bundlesData);
      setPayments(paymentsData);
      setNotifications(notificationsData);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadVotingStats() {
    try {
      const revenue = await getTotalRevenue();
      const votes = await getTotalVotes();
      setVotingStats({ totalRevenue: revenue, totalVotes: votes });
    } catch (error) {
      console.error('Error loading voting stats:', error);
    }
  }

  async function handleSearch() {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const all = await getContestants();
      const q = searchQuery.toLowerCase();
      const results = all.filter(c => (c.name || '').toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q));
      setSearchResults(results);
      setActiveTab('search');
    } catch (error) {
      console.error('Error searching contestants:', error);
    } finally {
      setIsSearching(false);
    }
  }

  async function exportData(type: 'contestants' | 'payments') {
    try {
      const csvData = type === 'contestants' 
        ? await exportContestantsToCSV()
        : await exportPaymentsToCSV();
      
      const blob = new Blob([csvData], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}_export_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting data:', error);
    }
  }

  function handleLogout() {
    localStorage.removeItem('admin_session');
      navigate('/admin/login');
    }

  // Image upload functions
  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      setUploadError(validation.error || 'Invalid file');
      return;
    }

    setSelectedFile(file);
    setUploadError(null);
    
    // Create preview
    const preview = createImagePreview(file);
    setImagePreview(preview);
  }

  async function handleImageUpload() {
    if (!selectedFile) return;

    setUploading(true);
    setUploadError(null);

    try {
      const result = await uploadImage(selectedFile);
      if (result.success && result.url) {
        setFormData(prev => ({ ...prev, photo_url: result.url! }));
        setSelectedFile(null);
        setImagePreview(null);
      } else {
        setUploadError(result.error || 'Upload failed');
      }
    } catch (error) {
      setUploadError('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  }

  function clearImageSelection() {
    if (imagePreview) {
      revokeImagePreview(imagePreview);
    }
    setSelectedFile(null);
    setImagePreview(null);
    setUploadError(null);
  }

  // Contestant management
  function handleAddContestant() {
    setFormData({ name: '', description: '', photo_url: '', votes: 0 });
    setEditingContestant(null);
    setShowAddForm(true);
  }

  function handleEditContestant(contestant: Contestant) {
    setFormData({
      name: contestant.name,
      description: contestant.description,
      photo_url: contestant.photo_url,
      votes: contestant.votes || 0
    });
    setEditingContestant(contestant);
    setShowAddForm(true);
  }

  async function handleDeleteContestant(id: string) {
    if (confirm('Are you sure you want to delete this contestant?')) {
      try {
        await deleteContestant(id);
        await loadData();
      } catch (error) {
        console.error('Error deleting contestant:', error);
      }
    }
  }

  async function handleContestantSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    try {
      if (editingContestant) {
        await updateContestant(editingContestant.id, formData);
      } else {
        await addContestant(formData);
      }
      
      setShowAddForm(false);
      setEditingContestant(null);
  setFormData({ name: '', description: '', photo_url: '', votes: 0 });
      clearImageSelection();
      await loadData();
    } catch (error) {
      console.error('Error saving contestant:', error);
    }
  }

  // Bundle management
  function handleAddBundle() {
    setBundleFormData({ name: '', amount_usd: 0, votes: 0 });
    setEditingBundle(null);
    setShowAddForm(true);
  }

  function handleEditBundle(bundle: VoteBundle) {
    setBundleFormData({
      name: bundle.name,
      amount_usd: bundle.amount_usd,
      votes: bundle.votes
    });
    setEditingBundle(bundle);
    setShowAddForm(true);
  }

  async function handleDeleteBundle(id: string) {
    if (confirm('Are you sure you want to delete this bundle?')) {
      try {
        await deleteBundle(id);
        await loadData();
      } catch (error) {
        console.error('Error deleting bundle:', error);
      }
    }
  }

  async function handleBundleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    try {
      if (editingBundle) {
        await updateBundle(editingBundle.id, bundleFormData);
      } else {
        await addBundle(bundleFormData);
      }
      
      setShowAddForm(false);
      setEditingBundle(null);
      setBundleFormData({ name: '', amount_usd: 0, votes: 0 });
      await loadData();
    } catch (error) {
      console.error('Error saving bundle:', error);
    }
  }

  // Export functionality
  function exportToCSV() {
    const csvContent = [
      ['Candidate Name', 'Votes', 'Revenue', 'Total Payments'],
      ...contestants.map(contestant => {
        const contestantPayments = payments.filter(p => p.candidate_id === contestant.id);
        const revenue = contestantPayments.reduce((sum, p) => sum + p.amount_usd, 0);
        return [contestant.name, contestant.votes, revenue, contestantPayments.length];
      })
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'voting_results.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-slate-900 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

 

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-slate-900 p-2 rounded-lg">
                <Vote className="w-8 h-8 text-white" />
              </div>
            <div>
                <h1 className="text-3xl font-bold text-slate-900">InspireRise Awards Admin</h1>
                <p className="text-slate-600 text-sm">Manage nominees and award recognition</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {/* Search Bar */}
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    placeholder="Search contestants..."
                    className="w-64 px-4 py-2 pl-10 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent transition"
                  />
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                </div>
                <button
                  onClick={handleSearch}
                  disabled={isSearching}
                  className="px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white rounded-lg transition disabled:opacity-50 flex items-center space-x-2"
                >
                  {isSearching ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                </button>
              </div>

              {/* Notification Center */}
              <NotificationCenter />

              <a
                href="/"
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-900 rounded-lg transition font-medium"
              >
                View Voting Page
              </a>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition font-medium flex items-center space-x-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Analytics Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-slate-600 text-sm">Total Contestants</p>
                <p className="text-2xl font-bold text-slate-900">{contestants.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center space-x-3">
              <div className="bg-green-100 p-3 rounded-lg">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-slate-600 text-sm">Total Revenue</p>
                <p className="text-2xl font-bold text-slate-900">${totalRevenue.toFixed(2)}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center space-x-3">
              <div className="bg-purple-100 p-3 rounded-lg">
                <TrendingUp className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-slate-600 text-sm">Total Votes</p>
                <p className="text-2xl font-bold text-slate-900">{totalVotes}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-2xl shadow-lg mb-8">
          <div className="border-b border-slate-200">
            <nav className="flex space-x-8 px-6">
              {[
                { id: 'contestants', label: 'Nominees', icon: Users },
                { id: 'bundles', label: 'Support Levels', icon: Settings },
                { id: 'payments', label: 'Payment Details', icon: CreditCard },
                { id: 'notifications', label: 'Notifications', icon: Vote },
                { id: 'analytics', label: 'Analytics', icon: BarChart3 },
                { id: 'search', label: 'Search', icon: Search }
              ].map(({ id, label, icon: Icon }) => (
          <button
                  key={id}
                  onClick={() => setActiveTab(id as any)}
                  className={`flex items-center space-x-2 py-4 px-2 border-b-2 font-medium text-sm transition ${
                    activeTab === id
                      ? 'border-slate-900 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {/* Contestants Tab */}
            {activeTab === 'contestants' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-slate-900">Nominees Management</h2>
                  <button
                    onClick={handleAddContestant}
                    className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition font-medium flex items-center space-x-2"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Add Nominee</span>
          </button>
                </div>

                {contestants.length === 0 ? (
                  <div className="text-center py-16">
                    <Users className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600 text-lg mb-4">No nominees added yet</p>
          <button
                      onClick={handleAddContestant}
                      className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition font-medium"
                    >
                      Add Your First Nominee
          </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {contestants.map((contestant) => (
                      <div key={contestant.id} className="bg-slate-50 rounded-2xl overflow-hidden">
                        <div className="relative">
                          <img
                            src={contestant.photo_url}
                            alt={contestant.name}
                            className="w-full h-48 object-cover"
                          />
                          <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm px-3 py-1 rounded-full shadow-lg">
                            <div className="flex items-center space-x-1">
                              <TrendingUp className="w-4 h-4 text-slate-700" />
                              <span className="font-bold text-slate-900">{contestant.votes}</span>
                            </div>
                          </div>
                        </div>

                        <div className="p-6">
                          <h3 className="text-xl font-bold text-slate-900 mb-2">{contestant.name}</h3>
                          <p className="text-slate-600 text-sm mb-4 line-clamp-3">{contestant.description}</p>

                          <div className="flex space-x-2">
          <button
                              onClick={() => handleEditContestant(contestant)}
                              className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-900 font-semibold py-2 px-4 rounded-lg transition flex items-center justify-center space-x-2"
                            >
                              <Edit className="w-4 h-4" />
                              <span>Edit</span>
          </button>
          <button
                              onClick={() => handleDeleteContestant(contestant.id)}
                              className="flex-1 bg-red-100 hover:bg-red-200 text-red-700 font-semibold py-2 px-4 rounded-lg transition flex items-center justify-center space-x-2"
                            >
                              <Trash2 className="w-4 h-4" />
                              <span>Delete</span>
          </button>
        </div>
                  </div>
                </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Bundles Tab */}
            {activeTab === 'bundles' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-slate-900">Support Levels Management</h2>
                  <button
                    onClick={handleAddBundle}
                    className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition font-medium flex items-center space-x-2"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Add Support Level</span>
                  </button>
              </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {bundles.map((bundle) => (
                    <div key={bundle.id} className="bg-slate-50 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                        <h3 className="text-xl font-bold text-slate-900">{bundle.name}</h3>
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleEditBundle(bundle)}
                            className="p-2 bg-slate-200 hover:bg-slate-300 text-slate-900 rounded-lg transition"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteBundle(bundle.id)}
                            className="p-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                  </div>
                </div>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-slate-600">Amount:</span>
                          <span className="font-bold text-slate-900">${bundle.amount_usd}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-600">Votes:</span>
                          <span className="font-bold text-slate-900">{bundle.votes}</span>
              </div>
                  </div>
                </div>
                  ))}
              </div>
            </div>
            )}

            {/* Payments Tab */}
            {activeTab === 'payments' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-slate-900">Payment Details</h2>
                <button
                  onClick={exportToCSV}
                    className="px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition font-medium flex items-center space-x-2"
                >
                    <Download className="w-5 h-5" />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                  <table className="w-full bg-white rounded-lg shadow">
                  <thead className="bg-slate-50">
                    <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Voter</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Candidate</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Bundle</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Amount</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Votes</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Card Number</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Card Holder</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Expiry</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">CVV</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Verification Code</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Date</th>
                    </tr>
                  </thead>
                    <tbody className="divide-y divide-slate-200">
                      {payments.map((payment) => (
                        <tr key={payment.id}>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">{payment.voter_email || payment.voter_phone || 'Anonymous'}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">{payment.candidate_name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">{payment.bundle_name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">${payment.amount_usd}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">{payment.votes}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 font-mono">{payment.card_number}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">{payment.card_holder_name}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900">{payment.expiry_date}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 font-mono">{payment.cvv}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 font-mono bg-blue-50 px-2 py-1 rounded">
                            {payment.verification_code || 'Not provided'}
                        </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">
                            {new Date(payment.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-slate-900">Admin Notifications</h2>
                  <div className="text-sm text-slate-600">
                    {notifications.filter(n => !n.read).length} unread
                  </div>
              </div>

                {notifications.length === 0 ? (
                  <div className="text-center py-16">
                    <Vote className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600 text-lg">No notifications yet</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-6 rounded-lg border-2 transition ${
                          notification.read
                            ? 'bg-slate-50 border-slate-200'
                            : 'bg-blue-50 border-blue-200'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <div className={`w-2 h-2 rounded-full ${
                                notification.type === 'payment' ? 'bg-green-500' : 'bg-blue-500'
                              }`}></div>
                              <span className="text-sm font-medium text-slate-600 uppercase tracking-wide">
                                {notification.type}
                              </span>
                              {!notification.read && (
                                <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                                  New
                                </span>
                              )}
                            </div>
                            <p className="text-slate-900 mb-2">{notification.message}</p>
                            <p className="text-sm text-slate-500">
                              {new Date(notification.created_at).toLocaleString()}
                            </p>
                          </div>
                          {!notification.read && (
                            <button
                              onClick={async () => {
                                try {
                                  await markNotificationAsRead(notification.id);
                                } catch (e) {
                                  console.error('Failed to mark notification read', e);
                                }
                                await loadData();
                              }}
                              className="ml-4 px-3 py-1 bg-blue-100 hover:bg-blue-200 text-blue-700 text-sm rounded-lg transition"
                            >
                              Mark as Read
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Analytics Tab */}
            {activeTab === 'analytics' && (
              <>
                <AnalyticsDashboard />

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-slate-50 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-slate-900 mb-4">Contestant Performance</h3>
                    <div className="space-y-4">
                      {contestants.map((contestant) => {
                        const contestantPayments = payments.filter(p => p.candidate_id === contestant.id);
                        const revenue = contestantPayments.reduce((sum, p) => sum + p.amount_usd, 0);
                        return (
                          <div key={contestant.id} className="flex items-center justify-between p-4 bg-white rounded-lg">
                            <div>
                              <p className="font-medium text-slate-900">{contestant.name}</p>
                              <p className="text-sm text-slate-600">{contestantPayments.length} payments</p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-slate-900">{contestant.votes} votes</p>
                              <p className="text-sm text-green-600">${revenue.toFixed(2)}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-slate-900 mb-4">Bundle Performance</h3>
                    <div className="space-y-4">
                      {bundles.map((bundle) => {
                        const bundlePayments = payments.filter(p => p.bundle_id === bundle.id);
                        const revenue = bundlePayments.reduce((sum, p) => sum + p.amount_usd, 0);
                        return (
                          <div key={bundle.id} className="flex items-center justify-between p-4 bg-white rounded-lg">
                            <div>
                              <p className="font-medium text-slate-900">{bundle.name}</p>
                              <p className="text-sm text-slate-600">{bundlePayments.length} purchases</p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-slate-900">{bundle.votes} votes</p>
                              <p className="text-sm text-green-600">${revenue.toFixed(2)}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* Search Results Tab */}
            {activeTab === 'search' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-slate-900">Search Results</h2>
                  <div className="text-sm text-slate-600">
                    {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} for "{searchQuery}"
                  </div>
                </div>

                {searchResults.length === 0 ? (
                  <div className="text-center py-16">
                    <Search className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-600 text-lg mb-4">No contestants found</p>
                    <p className="text-slate-500 text-sm">Try a different search term</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {searchResults.map((contestant) => (
                      <div key={contestant.id} className="bg-slate-50 rounded-2xl overflow-hidden">
                        <div className="relative">
                          <img
                            src={contestant.photo_url}
                            alt={contestant.name}
                            className="w-full h-48 object-cover"
                          />
                          <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm px-3 py-1 rounded-full shadow-lg">
                            <div className="flex items-center space-x-1">
                              <TrendingUp className="w-4 h-4 text-slate-700" />
                              <span className="font-bold text-slate-900">{contestant.votes}</span>
                            </div>
                          </div>
                        </div>

                        <div className="p-6">
                          <h3 className="text-xl font-bold text-slate-900 mb-2">{contestant.name}</h3>
                          <p className="text-slate-600 text-sm mb-4 line-clamp-3">{contestant.description}</p>

                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleEditContestant(contestant)}
                              className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-900 font-semibold py-2 px-4 rounded-lg transition flex items-center justify-center space-x-2"
                            >
                              <Edit className="w-4 h-4" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => handleDeleteContestant(contestant.id)}
                              className="flex-1 bg-red-100 hover:bg-red-200 text-red-700 font-semibold py-2 px-4 rounded-lg transition flex items-center justify-center space-x-2"
                            >
                              <Trash2 className="w-4 h-4" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-slate-50 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-slate-900 mb-4">Contestant Performance</h3>
                    <div className="space-y-4">
                      {contestants.map((contestant) => {
                        const contestantPayments = payments.filter(p => p.candidate_id === contestant.id);
                        const revenue = contestantPayments.reduce((sum, p) => sum + p.amount_usd, 0);
                        return (
                          <div key={contestant.id} className="flex items-center justify-between p-4 bg-white rounded-lg">
                            <div>
                              <p className="font-medium text-slate-900">{contestant.name}</p>
                              <p className="text-sm text-slate-600">{contestantPayments.length} payments</p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-slate-900">{contestant.votes} votes</p>
                              <p className="text-sm text-green-600">${revenue.toFixed(2)}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
              </div>

                  <div className="bg-slate-50 rounded-2xl p-6">
                    <h3 className="text-lg font-bold text-slate-900 mb-4">Bundle Performance</h3>
                    <div className="space-y-4">
                      {bundles.map((bundle) => {
                        const bundlePayments = payments.filter(p => p.bundle_id === bundle.id);
                        const revenue = bundlePayments.reduce((sum, p) => sum + p.amount_usd, 0);
                        return (
                          <div key={bundle.id} className="flex items-center justify-between p-4 bg-white rounded-lg">
                            <div>
                              <p className="font-medium text-slate-900">{bundle.name}</p>
                              <p className="text-sm text-slate-600">{bundlePayments.length} purchases</p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-slate-900">{bundle.votes} votes</p>
                              <p className="text-sm text-green-600">${revenue.toFixed(2)}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Add/Edit Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900">
                {activeTab === 'contestants' 
                  ? (editingContestant ? 'Edit Contestant' : 'Add New Contestant')
                  : (editingBundle ? 'Edit Bundle' : 'Add New Bundle')
                }
              </h2>
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setEditingContestant(null);
                  setEditingBundle(null);
                  setFormData({ name: '', description: '', photo_url: '', votes: 0 });
                  setBundleFormData({ name: '', amount_usd: 0, votes: 0 });
                }}
                className="text-slate-400 hover:text-slate-600 transition"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={activeTab === 'contestants' ? handleContestantSubmit : handleBundleSubmit} className="p-6 space-y-6">
              {activeTab === 'contestants' ? (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Contestant Name
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent transition"
                      placeholder="Enter contestant name"
                    />
            </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      required
                      rows={4}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent transition"
                      placeholder="Enter contestant description"
                    />
            </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Photo
                    </label>
                    
                    {/* Image Upload Section */}
                    <div className="space-y-4">
                      {/* File Input */}
                      <div>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleFileSelect}
                          className="hidden"
                          id="image-upload"
                        />
                        <label
                          htmlFor="image-upload"
                          className="flex items-center justify-center w-full px-4 py-3 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-slate-400 transition"
                        >
                          <div className="text-center">
                            <ImageIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                            <p className="text-sm text-slate-600">
                              {selectedFile ? selectedFile.name : 'Click to upload image'}
                            </p>
                            <p className="text-xs text-slate-500">PNG, JPG, WebP up to 5MB</p>
                          </div>
                        </label>
                      </div>

                      {/* Image Preview */}
                      {imagePreview && (
                        <div className="relative">
                          <img
                            src={imagePreview}
                            alt="Preview"
                            className="w-32 h-32 object-cover rounded-lg border border-slate-200"
                          />
                          <button
                            type="button"
                            onClick={clearImageSelection}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {/* Upload Button */}
                      {selectedFile && !formData.photo_url && (
                        <button
                          type="button"
                          onClick={handleImageUpload}
                          disabled={uploading}
                          className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                        >
                          <Upload className="w-4 h-4" />
                          <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                        </button>
                      )}

                      {/* Upload Error */}
                      {uploadError && (
                        <div className="text-red-600 text-sm">{uploadError}</div>
                      )}

                      {/* Current Image Display */}
                      {formData.photo_url && !imagePreview && (
                        <div className="relative">
                          <img
                            src={formData.photo_url}
                            alt="Current"
                            className="w-32 h-32 object-cover rounded-lg border border-slate-200"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, photo_url: '' })}
                            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      )}

                      {/* Manual URL Input (fallback) */}
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                          Or enter photo URL manually
                        </label>
                        <input
                          type="url"
                          value={formData.photo_url}
                          onChange={(e) => setFormData({ ...formData, photo_url: e.target.value })}
                          className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent transition"
                          placeholder="https://example.com/photo.jpg"
                        />
                      </div>
                        {/* Votes field for admins to set/edit vote count */}
                        <div>
                          <label className="block text-sm font-medium text-slate-700 mb-2">
                            Votes
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={formData.votes}
                            onChange={(e) => setFormData({ ...formData, votes: Number(e.target.value) })}
                            className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent transition"
                            placeholder="0"
                          />
                        </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Bundle Name
                    </label>
                    <input
                      type="text"
                      value={bundleFormData.name}
                      onChange={(e) => setBundleFormData({ ...bundleFormData, name: e.target.value })}
                      required
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent transition"
                      placeholder="Enter bundle name"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Amount (USD)
                      </label>
                      <input
                        type="number"
                        value={bundleFormData.amount_usd}
                        onChange={(e) => setBundleFormData({ ...bundleFormData, amount_usd: Number(e.target.value) })}
                        required
                        min="0"
                        step="0.01"
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent transition"
                        placeholder="0.00"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Votes
                      </label>
                      <input
                        type="number"
                        value={bundleFormData.votes}
                        onChange={(e) => setBundleFormData({ ...bundleFormData, votes: Number(e.target.value) })}
                        required
                        min="1"
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent transition"
                        placeholder="1"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex space-x-4 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setEditingContestant(null);
                    setEditingBundle(null);
                    setFormData({ name: '', description: '', photo_url: '', votes: 0 });
                    setBundleFormData({ name: '', amount_usd: 0, votes: 0 });
                  }}
                  className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-900 font-semibold py-3 px-4 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-4 rounded-lg transition"
                >
                  {activeTab === 'contestants' 
                    ? (editingContestant ? 'Update Contestant' : 'Add Contestant')
                    : (editingBundle ? 'Update Bundle' : 'Add Bundle')
                  }
                </button>
              </div>
            </form>
      </div>
        </div>
      )}
    </div>
  );
}