import { useState, useEffect } from 'react';
import { Vote, TrendingUp, Crown } from 'lucide-react';
import { getContestants, getBundles, addVotes, initializeDatabase, Contestant, VoteBundle } from '../lib/database-api';
import PaymentModal from './PaymentModal';

export default function VotingPage() {
  const [candidates, setCandidates] = useState<Contestant[]>([]);
  const [bundles, setBundles] = useState<VoteBundle[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedCandidate, setSelectedCandidate] = useState<Contestant | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        await initializeDatabase();
      } catch (e) {
        // ignore initialize errors for local/dev
      }
      await loadData();
    })();
  }, []);

  async function loadData() {
    try {
      const [contestants, voteBundles] = await Promise.all([getContestants(), getBundles()]);
      // Sort contestants by votes (descending)
      const sortedContestants = (contestants || []).sort((a, b) => (b.votes || 0) - (a.votes || 0));
      setCandidates(sortedContestants);
      setBundles(voteBundles || []);
    } catch (err) {
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  }

  function handleVoteClick(candidate: Contestant) {
    console.log('Vote clicked for candidate:', candidate?.id, candidate?.name);
    setSelectedCandidate(candidate);
    setShowPaymentModal(true);
  }

  function handlePaymentSuccess() {
    setShowPaymentModal(false);
    setSelectedCandidate(null);
    loadData(); // Reload to show updated vote counts
  }

  // Debug: log when modal opens so we can see available bundles and candidate
  useEffect(() => {
    if (showPaymentModal) {
      console.log('Opening PaymentModal for candidate:', selectedCandidate);
      console.log('Available bundles:', bundles);
    }
  }, [showPaymentModal]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-slate-900 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading candidates...</p>
        </div>
      </div>
    );
  }

  const topCandidate = candidates.length > 0 ? candidates[0] : null;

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
                <h1 className="text-3xl font-bold text-slate-900">InspireRise Global Awards</h1>
                <p className="text-slate-600 text-sm">Celebrate emerging entrepreneurs shaping the future</p>
              </div>
            </div>
            <div 
              className="w-3 h-3 bg-slate-400 hover:bg-slate-800 rounded-full cursor-pointer transition-all duration-300"
              onClick={() => window.location.href = '/admin/login'}
              title="Admin Access - Click here"
            >
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* About Section */}
        <div className="mb-16 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-2xl p-8 shadow-lg">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">About InspireRise Global Awards</h2>
            <p className="text-lg text-slate-700 max-w-4xl mx-auto">
              A pioneering recognition platform dedicated to celebrating and empowering emerging entrepreneurs who are shaping the future with innovation, creativity, and impact.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="text-center">
              <div className="bg-blue-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Our Mission</h3>
              <p className="text-sm text-slate-600">Recognize, promote, and empower rising entrepreneurs transforming ideas into enterprises that make a difference.</p>
            </div>

            <div className="text-center">
              <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Innovation</h3>
              <p className="text-sm text-slate-600">Celebrate creativity, resilience, and forward-thinking leadership that drives change across industries.</p>
            </div>

            <div className="text-center">
              <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Community</h3>
              <p className="text-sm text-slate-600">Connect people through recognition and shared inspiration, building a credible awards ecosystem.</p>
            </div>

            <div className="text-center">
              <div className="bg-amber-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Empowerment</h3>
              <p className="text-sm text-slate-600">Give a platform to those striving to make a difference and inspire the next generation of innovators.</p>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <h3 className="text-xl font-bold text-slate-900 mb-4 text-center">Our Core Values</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-start space-x-3">
                <div className="bg-blue-100 p-2 rounded-lg">
                  <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Integrity</h4>
                  <p className="text-sm text-slate-600">We uphold fairness and transparency in every process.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="bg-green-100 p-2 rounded-lg">
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Innovation</h4>
                  <p className="text-sm text-slate-600">We celebrate creativity, resilience, and forward-thinking leadership.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="bg-purple-100 p-2 rounded-lg">
                  <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Community</h4>
                  <p className="text-sm text-slate-600">We connect people through recognition and shared inspiration.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="bg-amber-100 p-2 rounded-lg">
                  <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Empowerment</h4>
                  <p className="text-sm text-slate-600">We give a platform to those striving to make a difference.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="text-center mt-8">
            <p className="text-slate-600 mb-4">
              <strong>Our Vision:</strong> To become the leading global awards platform for entrepreneurial excellence, inspiring a new generation of innovators, creators, and changemakers.
            </p>
            <p className="text-slate-600">
              Through our modern, technology-driven voting system, we give the public a voice in honoring the entrepreneurs who inspire progress. Our platform promotes fairness, credibility, and inclusion — ensuring that every vote truly counts and every success is celebrated.
            </p>
          </div>
        </div>

        {topCandidate && (
          <div className="mb-12 bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-2xl p-8 shadow-lg">
            <div className="flex items-center space-x-3 mb-4">
              <Crown className="w-8 h-8 text-amber-600" />
              <h2 className="text-2xl font-bold text-slate-900">Leading Entrepreneur</h2>
            </div>
            <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8">
              <img
                src={topCandidate.photo_url}
                alt={topCandidate.name}
                className="w-32 h-32 rounded-full object-cover shadow-xl border-4 border-white"
              />
              <div className="flex-1 text-center md:text-left">
                <h3 className="text-3xl font-bold text-slate-900 mb-2">{topCandidate.name}</h3>
                <p className="text-slate-700 mb-4">{topCandidate.description}</p>
                <div className="flex items-center justify-center md:justify-start space-x-2">
                  <TrendingUp className="w-6 h-6 text-amber-600" />
                  <span className="text-4xl font-bold text-amber-600">{topCandidate.votes}</span>
                  <span className="text-lg text-slate-600">votes</span>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Nominees for InspireRise Global Awards</h2>
          <p className="text-slate-600">Support the entrepreneurs who are transforming ideas into enterprises that make a difference</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {candidates.map((candidate) => (
            <div
              key={candidate.id}
              className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden group"
            >
              <div className="relative overflow-hidden">
                <img
                  src={candidate.photo_url}
                  alt={candidate.name}
                  className="w-full h-64 object-cover group-hover:scale-110 transition-transform duration-300"
                />
                <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-4 h-4 text-slate-700" />
                    <span className="font-bold text-slate-900">{candidate.votes}</span>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <h3 className="text-xl font-bold text-slate-900 mb-2">{candidate.name}</h3>
                <p className="text-slate-600 text-sm mb-6 line-clamp-3">{candidate.description}</p>

                <button
                  onClick={() => handleVoteClick(candidate)}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 flex items-center justify-center space-x-2 group"
                >
                  <Vote className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  <span>Support This Entrepreneur</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {candidates.length === 0 && (
          <div className="text-center py-16">
            <Vote className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-600 text-lg">No nominees available at the moment</p>
            <p className="text-slate-500 text-sm mt-2">Check back soon for the next round of InspireRise Global Awards</p>
          </div>
        )}
      </main>

      {showPaymentModal && selectedCandidate && (
        <PaymentModal
          candidate={selectedCandidate}
          bundles={bundles}
          onClose={() => setShowPaymentModal(false)}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
}
