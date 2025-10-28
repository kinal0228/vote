import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Vote, Shield, Mail, Phone, ArrowLeft, CheckCircle, AlertCircle, Clock, RefreshCw } from 'lucide-react';
import { updatePayment, getPayments, addNotification } from '../lib/database-api';
import { logSecurityEvent, rateLimiter } from '../lib/security';

type VerificationPageProps = {
  paymentId: string;
  onSuccess: () => void;
  onBack: () => void;
};

export default function VerificationPage({ paymentId, onSuccess, onBack }: VerificationPageProps) {
  const [verificationCode, setVerificationCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [payment, setPayment] = useState<any>(null);
  const [loadingPayment, setLoadingPayment] = useState(true);
  const [attempts, setAttempts] = useState(0);
  const [isRateLimited, setIsRateLimited] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    async function loadPayment() {
      try {
        const payments = await getPayments();
        const foundPayment = payments.find(p => p.id === paymentId);
        setPayment(foundPayment);
      } catch (error) {
        console.error('Error loading payment:', error);
      } finally {
        setLoadingPayment(false);
      }
    }
    loadPayment();
  }, [paymentId]);

  // Countdown timer effect
  useEffect(() => {
    if (timeRemaining > 0) {
      const timer = setTimeout(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            setIsRateLimited(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [timeRemaining]);

  if (loadingPayment) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-slate-900 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading payment details...</p>
        </div>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <Vote className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Payment Not Found</h2>
          <p className="text-slate-600 mb-4">The payment session has expired or is invalid.</p>
          <button
            onClick={() => navigate('/')}
            className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition font-medium"
          >
            Return to Voting
          </button>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Check rate limiting
      const rateLimitKey = `verification_${paymentId}`;
      if (!rateLimiter.isAllowed(rateLimitKey)) {
        setIsRateLimited(true);
        setTimeRemaining(300); // 5 minutes
        setError('Too many verification attempts. Please wait before trying again.');
        logSecurityEvent({
          type: 'error',
          details: 'Rate limit exceeded for verification attempts',
          severity: 'medium'
        });
        return;
      }

      // Validate verification code
      if (!verificationCode.trim()) {
        setError('Please enter a verification code');
        return;
      }

      if (verificationCode.length < 3) {
        setError('Verification code must be at least 3 characters');
        return;
      }

      setAttempts(prev => prev + 1);

      // Simulate verification delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Update payment with voter-provided verification code
      await updatePayment(paymentId, { 
        verification_code: verificationCode,
        verification_verified: true 
      });

      // Send notification to admin with voter-provided code
      await addNotification({
        type: 'verification',
        payment_id: paymentId,
        message: `Voter provided verification code: ${verificationCode} for payment by ${payment.voter_email || payment.voter_phone || 'Anonymous'}. Payment: $${payment.amount_usd} for ${payment.candidate_name}`,
        read: false
      });

      // Log successful verification
      logSecurityEvent({
        type: 'success',
        details: `Verification successful for payment ${paymentId}`,
        severity: 'low'
      });

      setSuccess(true);
      
      // Redirect after success
      setTimeout(() => {
        onSuccess();
      }, 3000);
    } catch (err: any) {
      setError('Verification failed. Please try again.');
      logSecurityEvent({
        type: 'error',
        details: `Verification failed for payment ${paymentId}: ${err.message}`,
        severity: 'medium'
      });
    } finally {
      setLoading(false);
    }
  }


  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 text-center">
          <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Verification Successful!</h2>
          <p className="text-slate-600 mb-6">
            Your vote has been successfully cast for <strong>{payment.candidate_name}</strong>
          </p>
          <div className="bg-slate-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-slate-600 mb-1">Vote Details</p>
            <p className="font-bold text-slate-900">{payment.bundle_name}</p>
            <p className="text-lg font-bold text-green-600">+{payment.votes} votes</p>
          </div>
          <p className="text-sm text-slate-500">Redirecting to voting page...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8">
        <div className="text-center mb-8">
          <div className="bg-blue-100 p-3 rounded-xl w-fit mx-auto mb-4">
            <Shield className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Verify Your Vote</h1>
          <p className="text-slate-600">
            Enter your verification code to complete the vote
          </p>
        </div>

        <div className="bg-slate-50 rounded-lg p-4 mb-6">
          <p className="text-sm text-slate-600 mb-1">Voting for</p>
          <p className="font-bold text-slate-900">{payment.candidate_name}</p>
          <p className="text-sm text-slate-600">
            {payment.bundle_name} - ${payment.amount_usd}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {isRateLimited && timeRemaining > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded-lg mb-6">
            <div className="flex items-center space-x-2">
              <Clock className="w-5 h-5" />
              <span>Please wait {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')} before trying again</span>
            </div>
          </div>
        )}

        {attempts > 0 && (
          <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg mb-6">
            <div className="flex items-center space-x-2">
              <RefreshCw className="w-5 h-5" />
              <span>Attempt {attempts} of 5</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Verification Code
            </label>
            <div className="relative">
              <input
                type="text"
                value={verificationCode}
                onChange={(e) => {
                  setVerificationCode(e.target.value);
                }}
                required
                maxLength={20}
                className="w-full px-4 py-3 text-center text-2xl font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                placeholder="Enter your code"
              />
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Enter your verification code (any format)
            </p>
          </div>

          <button
            type="submit"
                disabled={loading || verificationCode.length === 0}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
          >
            <Shield className="w-5 h-5" />
            <span>{loading ? 'Verifying...' : 'Verify & Complete Vote'}</span>
          </button>
        </form>


        <div className="mt-8 text-center">
          <button
            onClick={onBack}
            className="text-slate-600 hover:text-slate-900 transition font-medium flex items-center justify-center space-x-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Payment</span>
          </button>
        </div>
      </div>
    </div>
  );
}
