import { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  DollarSign, 
  Vote, 
  Calendar,
  Download,
  Search,
  Filter,
  RefreshCw,
  Activity,
  Target,
  Award
} from 'lucide-react';
import { 
  getVotingStats, 
  getContestantAnalytics, 
  getPaymentsByDateRange,
  exportContestantsToCSV,
  exportPaymentsToCSV,
  searchContestants
} from '../lib/database-api';

interface AnalyticsData {
  totalContestants: number;
  totalVotes: number;
  totalRevenue: number;
  totalPayments: number;
  averageVotesPerContestant: number;
  topContestant: any;
  recentActivity: any[];
}

export default function AnalyticsDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });
  const [filteredPayments, setFilteredPayments] = useState<any[]>([]);
  const [searchResults, setSearchResults] = useState<any[]>([]);

  useEffect(() => {
    loadAnalytics();
  }, []);

  useEffect(() => {
    if (dateRange.start && dateRange.end) {
      loadFilteredPayments();
    }
  }, [dateRange]);

  async function loadAnalytics() {
    try {
      const stats = await getVotingStats();
      setAnalytics(stats);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  }

  async function loadFilteredPayments() {
    try {
      const payments = await getPaymentsByDateRange(dateRange.start, dateRange.end);
      setFilteredPayments(payments);
    } catch (error) {
      console.error('Error loading filtered payments:', error);
    }
  }

  async function handleSearch() {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const results = await searchContestants(searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Error searching contestants:', error);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-slate-900 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <BarChart3 className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Analytics Unavailable</h2>
          <p className="text-slate-600 mb-4">Unable to load analytics data</p>
          <button
            onClick={loadAnalytics}
            className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition font-medium"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Analytics Dashboard</h1>
              <p className="text-slate-600">Comprehensive insights into your voting platform</p>
            </div>
            <div className="flex space-x-4">
              <button
                onClick={() => exportData('contestants')}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>Export Contestants</span>
              </button>
              <button
                onClick={() => exportData('payments')}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>Export Payments</span>
              </button>
              <button
                onClick={loadAnalytics}
                className="px-4 py-2 bg-slate-600 hover:bg-slate-700 text-white rounded-lg transition flex items-center space-x-2"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-100 p-3 rounded-lg">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-slate-600 text-sm">Total Contestants</p>
                <p className="text-3xl font-bold text-slate-900">{analytics.totalContestants}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center space-x-3">
              <div className="bg-green-100 p-3 rounded-lg">
                <Vote className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-slate-600 text-sm">Total Votes</p>
                <p className="text-3xl font-bold text-slate-900">{analytics.totalVotes.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center space-x-3">
              <div className="bg-purple-100 p-3 rounded-lg">
                <DollarSign className="w-6 h-6 text-purple-600" />
              </div>
              <div>
                <p className="text-slate-600 text-sm">Total Revenue</p>
                <p className="text-3xl font-bold text-slate-900">${analytics.totalRevenue.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center space-x-3">
              <div className="bg-amber-100 p-3 rounded-lg">
                <Activity className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <p className="text-slate-600 text-sm">Total Payments</p>
                <p className="text-3xl font-bold text-slate-900">{analytics.totalPayments}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Top Performer */}
        {analytics.topContestant && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-2xl p-8 mb-8">
            <div className="flex items-center space-x-3 mb-4">
              <Award className="w-8 h-8 text-amber-600" />
              <h2 className="text-2xl font-bold text-slate-900">Top Performer</h2>
            </div>
            <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8">
              <img
                src={analytics.topContestant.photo_url}
                alt={analytics.topContestant.name}
                className="w-32 h-32 rounded-full object-cover shadow-xl border-4 border-white"
              />
              <div className="flex-1 text-center md:text-left">
                <h3 className="text-3xl font-bold text-slate-900 mb-2">{analytics.topContestant.name}</h3>
                <p className="text-slate-700 mb-4">{analytics.topContestant.description}</p>
                <div className="flex items-center justify-center md:justify-start space-x-2">
                  <TrendingUp className="w-6 h-6 text-amber-600" />
                  <span className="text-4xl font-bold text-amber-600">{analytics.topContestant.votes}</span>
                  <span className="text-lg text-slate-600">votes</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Search and Filters */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Search */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center space-x-2">
              <Search className="w-5 h-5" />
              <span>Search Contestants</span>
            </h3>
            <div className="flex space-x-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or description..."
                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
              />
              <button
                onClick={handleSearch}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition"
              >
                Search
              </button>
            </div>
            
            {searchResults.length > 0 && (
              <div className="mt-4 space-y-2">
                <h4 className="font-medium text-slate-900">Search Results:</h4>
                {searchResults.map((contestant) => (
                  <div key={contestant.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <p className="font-medium text-slate-900">{contestant.name}</p>
                      <p className="text-sm text-slate-600">{contestant.votes} votes</p>
                    </div>
                    <img
                      src={contestant.photo_url}
                      alt={contestant.name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Date Range Filter */}
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center space-x-2">
              <Filter className="w-5 h-5" />
              <span>Payment Date Range</span>
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Start Date</label>
                <input
                  type="date"
                  value={dateRange.start}
                  onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">End Date</label>
                <input
                  type="date"
                  value={dateRange.end}
                  onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="mt-4 p-3 bg-slate-50 rounded-lg">
              <p className="text-sm text-slate-600">
                <strong>{filteredPayments.length}</strong> payments in selected range
              </p>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center space-x-2">
            <Calendar className="w-5 h-5" />
            <span>Recent Activity</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Voter</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Candidate</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Votes</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {analytics.recentActivity.slice(0, 10).map((payment) => (
                  <tr key={payment.id}>
                    <td className="px-4 py-3 text-sm text-slate-900">
                      {payment.voter_email || payment.voter_phone || 'Anonymous'}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900">{payment.candidate_name}</td>
                    <td className="px-4 py-3 text-sm font-medium text-green-600">${payment.amount_usd}</td>
                    <td className="px-4 py-3 text-sm text-slate-900">{payment.votes}</td>
                    <td className="px-4 py-3 text-sm text-slate-500">
                      {new Date(payment.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}



