import { useState, useEffect } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import FormanceService, { type Balance, type Transaction } from './services/formance';
import './App.css';

function App() {
  const [selectedUser, setSelectedUser] = useState('users:eric');
  const [balance, setBalance] = useState<Balance[]>([]);
  const [cashPoolBalance, setCashPoolBalance] = useState<Balance[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);

  // Transfer form state
  const [transferRecipient, setTransferRecipient] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [activeTab, setActiveTab] = useState<'send' | 'pay' | 'cashin' | 'cashout' | 'alltx' | 'recent'>('send');
  const [showSettings, setShowSettings] = useState(false);

  // Merchant payment state
  const [selectedMerchant, setSelectedMerchant] = useState('');
  const [merchantAmount, setMerchantAmount] = useState('');

  // Transaction filter state
  const [transactionFilter, setTransactionFilter] = useState<string>('all');

  // Agent cash-in state
  const [selectedProvince, setSelectedProvince] = useState('');
  const [cashInAmount, setCashInAmount] = useState('');

  // Agent cash-out state
  const [selectedCashOutProvince, setSelectedCashOutProvince] = useState('');
  const [cashOutAmount, setCashOutAmount] = useState('');

  // All transactions filter state
  const [allTxAccountFilter, setAllTxAccountFilter] = useState<string>('all');

  // Format amount input with thousand separators
  const formatAmountInput = (value: string) => {
    // Remove all non-digit characters
    const digits = value.replace(/\D/g, '');
    if (!digits) return '';

    // Format with thousand separators
    return new Intl.NumberFormat('fr-FR').format(parseInt(digits));
  };

  const handleTransferAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const digits = value.replace(/\D/g, '');
    setTransferAmount(digits);
  };

  const handleMerchantAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const digits = value.replace(/\D/g, '');
    setMerchantAmount(digits);
  };

  const handleCashInAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const digits = value.replace(/\D/g, '');
    setCashInAmount(digits);
  };

  const handleCashOutAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const digits = value.replace(/\D/g, '');
    setCashOutAmount(digits);
  };

  useEffect(() => {
    loadUserData();
    loadTransactions();
    loadCashPoolBalance();
  }, [selectedUser]);

  const loadUserData = async () => {
    try {
      const balances = await FormanceService.getAccountBalances(selectedUser);
      setBalance(balances);
    } catch (error) {
      console.error('Error loading balance:', error);
    }
  };

  const loadTransactions = async () => {
    try {
      const txs = await FormanceService.getTransactions(10);
      setTransactions(txs);
    } catch (error) {
      console.error('Error loading transactions:', error);
    }
  };

  const loadCashPoolBalance = async () => {
    try {
      const balances = await FormanceService.getAccountBalances('cash_pool');
      setCashPoolBalance(balances);
    } catch (error) {
      console.error('Error loading cash pool balance:', error);
    }
  };

  const handleP2PTransfer = async () => {
    setLoading(true);
    try {
      const amount = Math.floor(parseFloat(transferAmount));
      await FormanceService.p2pTransfer(selectedUser, transferRecipient, amount);
      toast.success('Transfer successful!', {
        duration: 3000,
        position: 'top-center',
        style: {
          background: '#10B981',
          color: '#fff',
          fontWeight: '600',
        },
      });
      setTransferRecipient('');
      setTransferAmount('');
      loadUserData();
      loadTransactions();
      loadCashPoolBalance();
    } catch (error: any) {
      console.error('Transfer failed:', error);
      const errorMessage = error?.response?.data?.errorMessage || error?.response?.data?.error || '';
      const isInsufficientFunds = errorMessage.toLowerCase().includes('insufficient') ||
                                   errorMessage.toLowerCase().includes('balance');

      toast.error(isInsufficientFunds ? 'Insufficient funds. Please check your balance.' : 'Transfer failed. Please try again.', {
        duration: 4000,
        position: 'top-center',
        style: {
          background: '#EF4444',
          color: '#fff',
          fontWeight: '600',
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMerchantPayment = async () => {
    setLoading(true);
    try {
      const amount = Math.floor(parseFloat(merchantAmount));
      await FormanceService.merchantPayment(selectedUser, selectedMerchant, amount);
      toast.success('Payment successful!', {
        duration: 3000,
        position: 'top-center',
        style: {
          background: '#10B981',
          color: '#fff',
          fontWeight: '600',
        },
      });
      setSelectedMerchant('');
      setMerchantAmount('');
      loadUserData();
      loadTransactions();
      loadCashPoolBalance();
    } catch (error: any) {
      console.error('Payment failed:', error);
      const errorMessage = error?.response?.data?.errorMessage || error?.response?.data?.error || '';
      const isInsufficientFunds = errorMessage.toLowerCase().includes('insufficient') ||
                                   errorMessage.toLowerCase().includes('balance');

      toast.error(isInsufficientFunds ? 'Insufficient funds. Please check your balance.' : 'Payment failed. Please try again.', {
        duration: 4000,
        position: 'top-center',
        style: {
          background: '#EF4444',
          color: '#fff',
          fontWeight: '600',
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAgentCashIn = async () => {
    setLoading(true);
    try {
      const amount = Math.floor(parseFloat(cashInAmount));
      const agentId = `agents:${selectedProvince.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_')}`;

      console.log('Cash-in request:', { agentId, user: selectedUser, amount });

      await FormanceService.agentCashIn(agentId, selectedUser, amount);
      toast.success('Cash-in successful!', {
        duration: 3000,
        position: 'top-center',
        style: {
          background: '#10B981',
          color: '#fff',
          fontWeight: '600',
        },
      });
      setSelectedProvince('');
      setCashInAmount('');
      loadUserData();
      loadTransactions();
      loadCashPoolBalance();
    } catch (error: any) {
      console.error('Cash-in failed - Full error:', error);
      console.error('Error response:', error?.response);
      console.error('Error data:', error?.response?.data);

      const errorMessage = error?.response?.data?.errorMessage ||
                          error?.response?.data?.error ||
                          error?.response?.data?.details ||
                          error?.message ||
                          '';

      const displayMessage = errorMessage
        ? `Cash-in failed: ${errorMessage}`
        : 'Cash-in failed. Please try again.';

      toast.error(displayMessage, {
        duration: 5000,
        position: 'top-center',
        style: {
          background: '#EF4444',
          color: '#fff',
          fontWeight: '600',
          maxWidth: '500px',
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAgentCashOut = async () => {
    setLoading(true);
    try {
      const amount = Math.floor(parseFloat(cashOutAmount));
      const agentId = `agents:${selectedCashOutProvince.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_')}`;

      console.log('Cash-out request:', { agentId, user: selectedUser, amount });

      await FormanceService.agentCashOut(agentId, selectedUser, amount);
      toast.success('Cash-out successful!', {
        duration: 3000,
        position: 'top-center',
        style: {
          background: '#10B981',
          color: '#fff',
          fontWeight: '600',
        },
      });
      setSelectedCashOutProvince('');
      setCashOutAmount('');
      loadUserData();
      loadTransactions();
      loadCashPoolBalance();
    } catch (error: any) {
      console.error('Cash-out failed - Full error:', error);
      console.error('Error response:', error?.response);
      console.error('Error data:', error?.response?.data);

      const errorMessage = error?.response?.data?.errorMessage ||
                          error?.response?.data?.error ||
                          error?.response?.data?.details ||
                          error?.message ||
                          '';

      const displayMessage = errorMessage
        ? `Cash-out failed: ${errorMessage}`
        : 'Cash-out failed. Please try again.';

      toast.error(displayMessage, {
        duration: 5000,
        position: 'top-center',
        style: {
          background: '#EF4444',
          color: '#fff',
          fontWeight: '600',
          maxWidth: '500px',
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const formatAmount = (amount: number, asset: string) => {
    const precision = asset.split('/')[1] || '0';
    const divisor = Math.pow(10, parseInt(precision));
    const value = amount / divisor;
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const formatCurrency = (amount: number) => {
    return `${formatAmount(amount, 'GNF/0')} GNF`;
  };

  const handleDeleteAllTransactions = async () => {
    const confirmed = confirm(
      'Are you sure you want to reset the ledger? This will:\n' +
      '1. Stop and remove all Docker containers\n' +
      '2. Delete all transaction data\n' +
      '3. Recreate the ledger with initial balances\n\n' +
      'This process will take about 15 seconds.\n\n' +
      'This action cannot be undone.'
    );

    if (!confirmed) return;

    setLoading(true);
    const loadingToast = toast.loading('Resetting ledger...', {
      position: 'top-center',
      style: {
        background: '#133E94',
        color: '#fff',
        fontWeight: '600',
      },
    });

    try {
      await FormanceService.deleteLedger();
      toast.success('Ledger reset successfully! The page will reload.', {
        id: loadingToast,
        duration: 2000,
        style: {
          background: '#10B981',
          color: '#fff',
          fontWeight: '600',
        },
      });
      setTimeout(() => window.location.reload(), 2000);
    } catch (error) {
      console.error('Failed to reset ledger:', error);
      toast.error('Failed to reset ledger. Please try again.', {
        id: loadingToast,
        duration: 4000,
        style: {
          background: '#EF4444',
          color: '#fff',
          fontWeight: '600',
        },
      });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#D3EFFE] to-white">
      <Toaster />
      {/* Header */}
      <header className="bg-white p-6 shadow-lg border-b-4 border-[#133E94]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <img src="/kulu-logo.png" alt="Kulu" className="h-16" />
            <div className="text-sm font-semibold text-[#133E94]">Powered by Formance</div>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="px-4 py-2 text-[#133E94] hover:bg-[#D3EFFE] rounded-lg font-medium transition-colors"
              title="Settings"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            <select
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              className="bg-[#133E94] text-white px-4 py-2 rounded-lg font-medium"
              data-testid="user-select"
            >
              <option value="users:eric">Eric</option>
              <option value="users:sid">Sid</option>
              <option value="users:utkarsh">Utkarsh</option>
              <option value="users:farid">Farid</option>
            </select>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-8">
        {/* Balance Card */}
        <div className="card bg-gradient-to-r from-[#133E94] to-[#58AFEB] text-white">
          <h2 className="text-lg font-semibold opacity-90 mb-2">Total Balance</h2>
          <div className="text-5xl font-black italic mb-4">
            {balance.length > 0 ? formatCurrency(balance[0]?.balance || 0) : '0 GNF'}
          </div>
          <p className="text-sm opacity-75 italic">Kulu, c'est pour tout le monde !</p>
        </div>

        {/* Settings Section */}
        {showSettings && (
          <div className="card border-2 border-[#58AFEB]">
            <h3 className="text-xl font-bold text-[#133E94] mb-4">Settings</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg">
                <div>
                  <p className="font-semibold text-gray-800">Cash Pool Balance</p>
                  <p className="text-sm text-gray-600">Available funds for cash-in operations</p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-[#133E94]">
                    {new Intl.NumberFormat('fr-FR').format(cashPoolBalance[0]?.balance || 0)} GNF
                  </p>
                </div>
              </div>
              <div className="flex justify-between items-center p-4 bg-red-50 rounded-lg">
                <div>
                  <p className="font-semibold text-gray-800">Reset Ledger</p>
                  <p className="text-sm text-gray-600">Delete all transactions and reset balances</p>
                </div>
                <button
                  onClick={handleDeleteAllTransactions}
                  disabled={loading}
                  className="px-6 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? 'Resetting...' : 'Reset Ledger'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions Tabs */}
        <div className="card">
          <div className="flex gap-2 mb-6 pb-3 border-b-2 border-[#D3EFFE] overflow-x-auto">
            <button
              onClick={() => setActiveTab('send')}
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg whitespace-nowrap transition-all ${
                activeTab === 'send'
                  ? 'bg-[#133E94] text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Send Money
            </button>
            <button
              onClick={() => setActiveTab('pay')}
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg whitespace-nowrap transition-all ${
                activeTab === 'pay'
                  ? 'bg-[#133E94] text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Pay Merchant
            </button>
            <button
              onClick={() => setActiveTab('cashin')}
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg whitespace-nowrap transition-all ${
                activeTab === 'cashin'
                  ? 'bg-[#133E94] text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Cash-In
            </button>
            <button
              onClick={() => setActiveTab('cashout')}
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg whitespace-nowrap transition-all ${
                activeTab === 'cashout'
                  ? 'bg-[#133E94] text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Cash-Out
            </button>
            <button
              onClick={() => setActiveTab('alltx')}
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg whitespace-nowrap transition-all ${
                activeTab === 'alltx'
                  ? 'bg-[#133E94] text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Accounts
            </button>
            <button
              onClick={() => setActiveTab('recent')}
              className={`px-5 py-2.5 text-sm font-semibold rounded-lg whitespace-nowrap transition-all ${
                activeTab === 'recent'
                  ? 'bg-[#133E94] text-white shadow-lg'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Transactions
            </button>
          </div>

          {/* Send Money Form */}
          {activeTab === 'send' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#133E94] mb-2">
                      Recipient
                    </label>
                    <select
                      value={transferRecipient}
                      onChange={(e) => setTransferRecipient(e.target.value)}
                      className="input-field"
                      data-testid="recipient-select"
                    >
                      <option value="">Select recipient...</option>
                      {['users:eric', 'users:sid', 'users:utkarsh', 'users:farid']
                        .filter(user => user !== selectedUser)
                        .map(user => (
                          <option key={user} value={user}>
                            {user.split(':')[1].charAt(0).toUpperCase() + user.split(':')[1].slice(1)}
                          </option>
                        ))
                      }
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#133E94] mb-2">
                      Amount (GNF)
                    </label>
                    <input
                      type="text"
                      value={formatAmountInput(transferAmount)}
                      onChange={handleTransferAmountChange}
                      placeholder="0"
                      className="input-field text-right font-semibold text-lg"
                      inputMode="numeric"
                      data-testid="transfer-amount"
                    />
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500">
                    Fee: 1% (min 500 GNF) · Transaction is instant and secure
                  </p>
                  <button
                    onClick={handleP2PTransfer}
                    disabled={loading || !transferRecipient || !transferAmount}
                    className="btn-primary px-8 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Processing...' : 'Send Money'}
                  </button>
                </div>
              </div>

              {/* Recent Transactions for this tab */}
              <div className="border-t-2 border-[#D3EFFE] pt-4">
                <h4 className="text-md font-bold text-[#133E94] mb-3">Recent Transactions</h4>
                <div className="space-y-2">
                  {transactions.length === 0 ? (
                    <p className="text-gray-500 text-center py-4 text-sm">No transactions yet</p>
                  ) : (
                    transactions.slice(0, 3).map((tx) => {
                      const userPostings = tx.postings.filter(
                        p => p.source === selectedUser || p.destination === selectedUser
                      );
                      const totalIn = userPostings.filter(p => p.destination === selectedUser).reduce((sum, p) => sum + p.amount, 0);
                      const totalOut = userPostings.filter(p => p.source === selectedUser).reduce((sum, p) => sum + p.amount, 0);
                      const netAmount = totalIn - totalOut;
                      const isIncoming = netAmount > 0;

                      const mainPosting = tx.postings.find(
                        p => (p.source === selectedUser || p.destination === selectedUser) &&
                             p.destination !== 'platform_fees' &&
                             p.destination !== 'platform_commission'
                      );
                      const otherParty = mainPosting ? (mainPosting.source === selectedUser ? mainPosting.destination : mainPosting.source) : '';

                      let otherPartyName = '';
                      if (otherParty.includes('users:')) {
                        otherPartyName = otherParty.split(':')[1].charAt(0).toUpperCase() + otherParty.split(':')[1].slice(1);
                      } else if (otherParty.includes('merchants:')) {
                        const merchantId = otherParty.split(':')[1];
                        otherPartyName = merchantId === 'topaz' ? 'Topaz' : merchantId === 'top_guinee' ? 'Top Guinée' : merchantId.replace('_', ' ');
                      } else if (otherParty.includes('agents:')) {
                        const agentId = otherParty.split(':')[1];
                        otherPartyName = agentId.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ') + ' Agent';
                      } else {
                        otherPartyName = otherParty.replace('_', ' ');
                      }

                      let description = '';
                      if (tx.metadata?.transaction_type === 'p2p_transfer') {
                        description = isIncoming ? `From ${otherPartyName}` : `To ${otherPartyName}`;
                      } else if (tx.metadata?.transaction_type === 'initial_balance') {
                        description = 'Initial balance';
                      } else if (tx.metadata?.transaction_type === 'merchant_payment') {
                        description = `Payment to ${otherPartyName}`;
                      } else if (tx.metadata?.transaction_type === 'agent_cashin') {
                        description = `Cash-in via ${otherPartyName}`;
                      } else if (tx.metadata?.transaction_type === 'agent_cashout') {
                        description = `Cash-out via ${otherPartyName}`;
                      } else {
                        description = isIncoming ? `From ${otherPartyName}` : `To ${otherPartyName}`;
                      }

                      const balanceAfterTx = tx.postCommitVolumes?.[selectedUser]?.['GNF/0']?.balance || 0;

                      // Find all fee postings from this account
                      const feePostings = tx.postings.filter(
                        p => p.source === selectedUser &&
                             (p.destination === 'platform_fees' ||
                              p.destination === 'platform_commission' ||
                              p.destination.startsWith('agents:'))
                      );
                      const totalCommission = feePostings.reduce((sum, p) => sum + p.amount, 0);

                      return (
                        <div key={tx.id} className="p-3 bg-[#D3EFFE] bg-opacity-20 rounded-lg">
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="text-sm font-semibold text-[#133E94]">{description}</p>
                              <p className="text-xs text-gray-500">
                                {new Date(tx.timestamp).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className={`text-sm font-bold ${isIncoming ? 'text-green-600' : 'text-[#133E94]'}`}>
                                {isIncoming ? '+' : ''}{formatCurrency(Math.abs(netAmount))}
                              </p>
                              <p className="text-xs text-gray-500">
                                Balance: {formatCurrency(balanceAfterTx)}
                              </p>
                            </div>
                          </div>
                          {feePostings.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-gray-300 space-y-1">
                              {feePostings.map((posting, idx) => {
                                const percentage = totalCommission > 0 ? (posting.amount / totalCommission * 100) : 0;
                                let destinationName = '';
                                if (posting.destination === 'platform_fees') {
                                  destinationName = 'Platform';
                                } else if (posting.destination === 'platform_commission') {
                                  destinationName = 'Platform';
                                } else if (posting.destination.startsWith('agents:')) {
                                  const agentId = posting.destination.split(':')[1];
                                  destinationName = agentId.charAt(0).toUpperCase() + agentId.slice(1) + ' Agent';
                                }

                                return (
                                  <div key={idx} className="flex justify-between text-xs text-gray-600">
                                    <span className="text-left">
                                      Commission {feePostings.length > 1 && percentage < 100 ? `(${destinationName} ${percentage.toFixed(0)}%)` : ''}:
                                    </span>
                                    <span className="text-right">-{formatCurrency(posting.amount)}</span>
                                  </div>
                                );
                              })}
                              {feePostings.length > 1 && (
                                <div className="flex justify-between text-xs text-gray-700 font-semibold pt-1 border-t border-gray-400">
                                  <span className="text-left">Total:</span>
                                  <span className="text-right">-{formatCurrency(totalCommission)}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'pay' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#133E94] mb-2">
                      Merchant
                    </label>
                    <select
                      value={selectedMerchant}
                      onChange={(e) => setSelectedMerchant(e.target.value)}
                      className="input-field"
                      data-testid="merchant-select"
                    >
                      <option value="">Select merchant...</option>
                      <option value="merchants:topaz">Topaz</option>
                      <option value="merchants:top_guinee">Top Guinée</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#133E94] mb-2">
                      Amount (GNF)
                    </label>
                    <input
                      type="text"
                      value={formatAmountInput(merchantAmount)}
                      onChange={handleMerchantAmountChange}
                      placeholder="0"
                      className="input-field text-right font-semibold text-lg"
                      inputMode="numeric"
                      data-testid="merchant-amount"
                    />
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500">
                    Commission: 2.5% · Payment is instant and secure
                  </p>
                  <button
                    onClick={handleMerchantPayment}
                    disabled={loading || !selectedMerchant || !merchantAmount}
                    className="btn-primary px-8 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Processing...' : 'Pay Merchant'}
                  </button>
                </div>
              </div>

              {/* Recent Transactions for this tab */}
              <div className="border-t-2 border-[#D3EFFE] pt-4">
                <h4 className="text-md font-bold text-[#133E94] mb-3">Recent Transactions</h4>
                <div className="space-y-2">
                  {transactions.length === 0 ? (
                    <p className="text-gray-500 text-center py-4 text-sm">No transactions yet</p>
                  ) : (
                    transactions.slice(0, 3).map((tx) => {
                      const userPostings = tx.postings.filter(
                        p => p.source === selectedUser || p.destination === selectedUser
                      );
                      const totalIn = userPostings.filter(p => p.destination === selectedUser).reduce((sum, p) => sum + p.amount, 0);
                      const totalOut = userPostings.filter(p => p.source === selectedUser).reduce((sum, p) => sum + p.amount, 0);
                      const netAmount = totalIn - totalOut;
                      const isIncoming = netAmount > 0;

                      const mainPosting = tx.postings.find(
                        p => (p.source === selectedUser || p.destination === selectedUser) &&
                             p.destination !== 'platform_fees' &&
                             p.destination !== 'platform_commission'
                      );
                      const otherParty = mainPosting ? (mainPosting.source === selectedUser ? mainPosting.destination : mainPosting.source) : '';

                      let otherPartyName = '';
                      if (otherParty.includes('users:')) {
                        otherPartyName = otherParty.split(':')[1].charAt(0).toUpperCase() + otherParty.split(':')[1].slice(1);
                      } else if (otherParty.includes('merchants:')) {
                        const merchantId = otherParty.split(':')[1];
                        otherPartyName = merchantId === 'topaz' ? 'Topaz' : merchantId === 'top_guinee' ? 'Top Guinée' : merchantId.replace('_', ' ');
                      } else if (otherParty.includes('agents:')) {
                        const agentId = otherParty.split(':')[1];
                        otherPartyName = agentId.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ') + ' Agent';
                      } else {
                        otherPartyName = otherParty.replace('_', ' ');
                      }

                      let description = '';
                      if (tx.metadata?.transaction_type === 'p2p_transfer') {
                        description = isIncoming ? `From ${otherPartyName}` : `To ${otherPartyName}`;
                      } else if (tx.metadata?.transaction_type === 'initial_balance') {
                        description = 'Initial balance';
                      } else if (tx.metadata?.transaction_type === 'merchant_payment') {
                        description = `Payment to ${otherPartyName}`;
                      } else if (tx.metadata?.transaction_type === 'agent_cashin') {
                        description = `Cash-in via ${otherPartyName}`;
                      } else if (tx.metadata?.transaction_type === 'agent_cashout') {
                        description = `Cash-out via ${otherPartyName}`;
                      } else {
                        description = isIncoming ? `From ${otherPartyName}` : `To ${otherPartyName}`;
                      }

                      const balanceAfterTx = tx.postCommitVolumes?.[selectedUser]?.['GNF/0']?.balance || 0;

                      // Find all fee postings from this account
                      const feePostings = tx.postings.filter(
                        p => p.source === selectedUser &&
                             (p.destination === 'platform_fees' ||
                              p.destination === 'platform_commission' ||
                              p.destination.startsWith('agents:'))
                      );
                      const totalCommission = feePostings.reduce((sum, p) => sum + p.amount, 0);

                      return (
                        <div key={tx.id} className="p-3 bg-[#D3EFFE] bg-opacity-20 rounded-lg">
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="text-sm font-semibold text-[#133E94]">{description}</p>
                              <p className="text-xs text-gray-500">
                                {new Date(tx.timestamp).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className={`text-sm font-bold ${isIncoming ? 'text-green-600' : 'text-[#133E94]'}`}>
                                {isIncoming ? '+' : ''}{formatCurrency(Math.abs(netAmount))}
                              </p>
                              <p className="text-xs text-gray-500">
                                Balance: {formatCurrency(balanceAfterTx)}
                              </p>
                            </div>
                          </div>
                          {feePostings.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-gray-300 space-y-1">
                              {feePostings.map((posting, idx) => {
                                const percentage = totalCommission > 0 ? (posting.amount / totalCommission * 100) : 0;
                                let destinationName = '';
                                if (posting.destination === 'platform_fees') {
                                  destinationName = 'Platform';
                                } else if (posting.destination === 'platform_commission') {
                                  destinationName = 'Platform';
                                } else if (posting.destination.startsWith('agents:')) {
                                  const agentId = posting.destination.split(':')[1];
                                  destinationName = agentId.charAt(0).toUpperCase() + agentId.slice(1) + ' Agent';
                                }

                                return (
                                  <div key={idx} className="flex justify-between text-xs text-gray-600">
                                    <span className="text-left">
                                      Commission {feePostings.length > 1 && percentage < 100 ? `(${destinationName} ${percentage.toFixed(0)}%)` : ''}:
                                    </span>
                                    <span className="text-right">-{formatCurrency(posting.amount)}</span>
                                  </div>
                                );
                              })}
                              {feePostings.length > 1 && (
                                <div className="flex justify-between text-xs text-gray-700 font-semibold pt-1 border-t border-gray-400">
                                  <span className="text-left">Total:</span>
                                  <span className="text-right">-{formatCurrency(totalCommission)}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'cashin' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#133E94] mb-2">
                      Province
                    </label>
                    <select
                      value={selectedProvince}
                      onChange={(e) => setSelectedProvince(e.target.value)}
                      className="input-field"
                      data-testid="agent-select"
                    >
                      <option value="">Select province...</option>
                      <option value="Conakry">Conakry</option>
                      <option value="Kindia">Kindia</option>
                      <option value="Boké">Boké</option>
                      <option value="Labé">Labé</option>
                      <option value="Mamou">Mamou</option>
                      <option value="Faranah">Faranah</option>
                      <option value="Kankan">Kankan</option>
                      <option value="Nzérékoré">Nzérékoré</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#133E94] mb-2">
                      Amount (GNF)
                    </label>
                    <input
                      type="text"
                      value={formatAmountInput(cashInAmount)}
                      onChange={handleCashInAmountChange}
                      placeholder="0"
                      className="input-field text-right font-semibold text-lg"
                      inputMode="numeric"
                      data-testid="cashin-amount"
                    />
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500">
                    Commission: 0.5% · Cash-in is instant and secure
                  </p>
                  <button
                    onClick={handleAgentCashIn}
                    disabled={loading || !selectedProvince || !cashInAmount}
                    className="btn-primary px-8 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Processing...' : 'Cash In'}
                  </button>
                </div>
              </div>

              {/* Recent Transactions for this tab */}
              <div className="border-t-2 border-[#D3EFFE] pt-4">
                <h4 className="text-md font-bold text-[#133E94] mb-3">Recent Transactions</h4>
                <div className="space-y-2">
                  {transactions.length === 0 ? (
                    <p className="text-gray-500 text-center py-4 text-sm">No transactions yet</p>
                  ) : (
                    transactions.slice(0, 3).map((tx) => {
                      const userPostings = tx.postings.filter(
                        p => p.source === selectedUser || p.destination === selectedUser
                      );
                      const totalIn = userPostings.filter(p => p.destination === selectedUser).reduce((sum, p) => sum + p.amount, 0);
                      const totalOut = userPostings.filter(p => p.source === selectedUser).reduce((sum, p) => sum + p.amount, 0);
                      const netAmount = totalIn - totalOut;
                      const isIncoming = netAmount > 0;

                      const mainPosting = tx.postings.find(
                        p => (p.source === selectedUser || p.destination === selectedUser) &&
                             p.destination !== 'platform_fees' &&
                             p.destination !== 'platform_commission'
                      );
                      const otherParty = mainPosting ? (mainPosting.source === selectedUser ? mainPosting.destination : mainPosting.source) : '';

                      let otherPartyName = '';
                      if (otherParty.includes('users:')) {
                        otherPartyName = otherParty.split(':')[1].charAt(0).toUpperCase() + otherParty.split(':')[1].slice(1);
                      } else if (otherParty.includes('merchants:')) {
                        const merchantId = otherParty.split(':')[1];
                        otherPartyName = merchantId === 'topaz' ? 'Topaz' : merchantId === 'top_guinee' ? 'Top Guinée' : merchantId.replace('_', ' ');
                      } else if (otherParty.includes('agents:')) {
                        const agentId = otherParty.split(':')[1];
                        otherPartyName = agentId.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ') + ' Agent';
                      } else {
                        otherPartyName = otherParty.replace('_', ' ');
                      }

                      let description = '';
                      if (tx.metadata?.transaction_type === 'p2p_transfer') {
                        description = isIncoming ? `From ${otherPartyName}` : `To ${otherPartyName}`;
                      } else if (tx.metadata?.transaction_type === 'initial_balance') {
                        description = 'Initial balance';
                      } else if (tx.metadata?.transaction_type === 'merchant_payment') {
                        description = `Payment to ${otherPartyName}`;
                      } else if (tx.metadata?.transaction_type === 'agent_cashin') {
                        description = `Cash-in via ${otherPartyName}`;
                      } else if (tx.metadata?.transaction_type === 'agent_cashout') {
                        description = `Cash-out via ${otherPartyName}`;
                      } else {
                        description = isIncoming ? `From ${otherPartyName}` : `To ${otherPartyName}`;
                      }

                      const balanceAfterTx = tx.postCommitVolumes?.[selectedUser]?.['GNF/0']?.balance || 0;

                      // Find all fee postings from this account
                      const feePostings = tx.postings.filter(
                        p => p.source === selectedUser &&
                             (p.destination === 'platform_fees' ||
                              p.destination === 'platform_commission' ||
                              p.destination.startsWith('agents:'))
                      );
                      const totalCommission = feePostings.reduce((sum, p) => sum + p.amount, 0);

                      return (
                        <div key={tx.id} className="p-3 bg-[#D3EFFE] bg-opacity-20 rounded-lg">
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="text-sm font-semibold text-[#133E94]">{description}</p>
                              <p className="text-xs text-gray-500">
                                {new Date(tx.timestamp).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className={`text-sm font-bold ${isIncoming ? 'text-green-600' : 'text-[#133E94]'}`}>
                                {isIncoming ? '+' : ''}{formatCurrency(Math.abs(netAmount))}
                              </p>
                              <p className="text-xs text-gray-500">
                                Balance: {formatCurrency(balanceAfterTx)}
                              </p>
                            </div>
                          </div>
                          {feePostings.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-gray-300 space-y-1">
                              {feePostings.map((posting, idx) => {
                                const percentage = totalCommission > 0 ? (posting.amount / totalCommission * 100) : 0;
                                let destinationName = '';
                                if (posting.destination === 'platform_fees') {
                                  destinationName = 'Platform';
                                } else if (posting.destination === 'platform_commission') {
                                  destinationName = 'Platform';
                                } else if (posting.destination.startsWith('agents:')) {
                                  const agentId = posting.destination.split(':')[1];
                                  destinationName = agentId.charAt(0).toUpperCase() + agentId.slice(1) + ' Agent';
                                }

                                return (
                                  <div key={idx} className="flex justify-between text-xs text-gray-600">
                                    <span className="text-left">
                                      Commission {feePostings.length > 1 && percentage < 100 ? `(${destinationName} ${percentage.toFixed(0)}%)` : ''}:
                                    </span>
                                    <span className="text-right">-{formatCurrency(posting.amount)}</span>
                                  </div>
                                );
                              })}
                              {feePostings.length > 1 && (
                                <div className="flex justify-between text-xs text-gray-700 font-semibold pt-1 border-t border-gray-400">
                                  <span className="text-left">Total:</span>
                                  <span className="text-right">-{formatCurrency(totalCommission)}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Agent Cash-Out Form */}
          {activeTab === 'cashout' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#133E94] mb-2">
                      Province
                    </label>
                    <select
                      value={selectedCashOutProvince}
                      onChange={(e) => setSelectedCashOutProvince(e.target.value)}
                      className="input-field"
                      data-testid="cashout-agent-select"
                    >
                      <option value="">Select province...</option>
                      <option value="Conakry">Conakry</option>
                      <option value="Kindia">Kindia</option>
                      <option value="Boké">Boké</option>
                      <option value="Labé">Labé</option>
                      <option value="Mamou">Mamou</option>
                      <option value="Faranah">Faranah</option>
                      <option value="Kankan">Kankan</option>
                      <option value="Nzérékoré">Nzérékoré</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#133E94] mb-2">
                      Amount (GNF)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={formatAmountInput(cashOutAmount)}
                        onChange={handleCashOutAmountChange}
                        placeholder="0"
                        className="input-field text-right font-semibold text-lg flex-1"
                        inputMode="numeric"
                        data-testid="cashout-amount"
                      />
                      <button
                        type="button"
                        onClick={() => setCashOutAmount(Math.floor((balance[0]?.balance || 0) / 1.005).toString())}
                        className="px-4 py-2 text-sm font-semibold bg-[#58AFEB] text-white rounded-lg hover:bg-[#133E94] transition-colors whitespace-nowrap"
                      >
                        MAX
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 text-right">
                      Max: {formatCurrency(Math.floor((balance[0]?.balance || 0) / 1.005))} GNF
                    </p>
                  </div>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500">
                    Commission: 0.5% · Cash-out is instant and secure
                  </p>
                  <button
                    onClick={handleAgentCashOut}
                    disabled={loading || !selectedCashOutProvince || !cashOutAmount}
                    className="btn-primary px-8 py-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'Processing...' : 'Cash Out'}
                  </button>
                </div>
              </div>

              {/* Recent Transactions for this tab */}
              <div className="border-t-2 border-[#D3EFFE] pt-4">
                <h4 className="text-md font-bold text-[#133E94] mb-3">Recent Transactions</h4>
                <div className="space-y-2">
                  {transactions.length === 0 ? (
                    <p className="text-gray-500 text-center py-4 text-sm">No transactions yet</p>
                  ) : (
                    transactions.slice(0, 3).map((tx) => {
                      const userPostings = tx.postings.filter(
                        p => p.source === selectedUser || p.destination === selectedUser
                      );
                      const totalIn = userPostings.filter(p => p.destination === selectedUser).reduce((sum, p) => sum + p.amount, 0);
                      const totalOut = userPostings.filter(p => p.source === selectedUser).reduce((sum, p) => sum + p.amount, 0);
                      const netAmount = totalIn - totalOut;
                      const isIncoming = netAmount > 0;

                      const mainPosting = tx.postings.find(
                        p => (p.source === selectedUser || p.destination === selectedUser) &&
                             p.destination !== 'platform_fees' &&
                             p.destination !== 'platform_commission'
                      );
                      const otherParty = mainPosting ? (mainPosting.source === selectedUser ? mainPosting.destination : mainPosting.source) : '';

                      let otherPartyName = '';
                      if (otherParty.includes('users:')) {
                        otherPartyName = otherParty.split(':')[1].charAt(0).toUpperCase() + otherParty.split(':')[1].slice(1);
                      } else if (otherParty.includes('merchants:')) {
                        const merchantId = otherParty.split(':')[1];
                        otherPartyName = merchantId === 'topaz' ? 'Topaz' : merchantId === 'top_guinee' ? 'Top Guinée' : merchantId.replace('_', ' ');
                      } else if (otherParty.includes('agents:')) {
                        const agentId = otherParty.split(':')[1];
                        otherPartyName = agentId.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ') + ' Agent';
                      } else {
                        otherPartyName = otherParty.replace('_', ' ');
                      }

                      let description = '';
                      if (tx.metadata?.transaction_type === 'p2p_transfer') {
                        description = isIncoming ? `From ${otherPartyName}` : `To ${otherPartyName}`;
                      } else if (tx.metadata?.transaction_type === 'initial_balance') {
                        description = 'Initial balance';
                      } else if (tx.metadata?.transaction_type === 'merchant_payment') {
                        description = `Payment to ${otherPartyName}`;
                      } else if (tx.metadata?.transaction_type === 'agent_cashin') {
                        description = `Cash-in via ${otherPartyName}`;
                      } else if (tx.metadata?.transaction_type === 'agent_cashout') {
                        description = `Cash-out via ${otherPartyName}`;
                      } else {
                        description = isIncoming ? `From ${otherPartyName}` : `To ${otherPartyName}`;
                      }

                      const balanceAfterTx = tx.postCommitVolumes?.[selectedUser]?.['GNF/0']?.balance || 0;

                      // Find all fee postings from this account
                      const feePostings = tx.postings.filter(
                        p => p.source === selectedUser &&
                             (p.destination === 'platform_fees' ||
                              p.destination === 'platform_commission' ||
                              p.destination.startsWith('agents:'))
                      );
                      const totalCommission = feePostings.reduce((sum, p) => sum + p.amount, 0);

                      return (
                        <div key={tx.id} className="p-3 bg-[#D3EFFE] bg-opacity-20 rounded-lg">
                          <div className="flex justify-between items-center">
                            <div>
                              <p className="text-sm font-semibold text-[#133E94]">{description}</p>
                              <p className="text-xs text-gray-500">
                                {new Date(tx.timestamp).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className={`text-sm font-bold ${isIncoming ? 'text-green-600' : 'text-[#133E94]'}`}>
                                {isIncoming ? '+' : ''}{formatCurrency(Math.abs(netAmount))}
                              </p>
                              <p className="text-xs text-gray-500">
                                Balance: {formatCurrency(balanceAfterTx)}
                              </p>
                            </div>
                          </div>
                          {feePostings.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-gray-300 space-y-1">
                              {feePostings.map((posting, idx) => {
                                const percentage = totalCommission > 0 ? (posting.amount / totalCommission * 100) : 0;
                                let destinationName = '';
                                if (posting.destination === 'platform_fees') {
                                  destinationName = 'Platform';
                                } else if (posting.destination === 'platform_commission') {
                                  destinationName = 'Platform';
                                } else if (posting.destination.startsWith('agents:')) {
                                  const agentId = posting.destination.split(':')[1];
                                  destinationName = agentId.charAt(0).toUpperCase() + agentId.slice(1) + ' Agent';
                                }

                                return (
                                  <div key={idx} className="flex justify-between text-xs text-gray-600">
                                    <span className="text-left">
                                      Commission {feePostings.length > 1 && percentage < 100 ? `(${destinationName} ${percentage.toFixed(0)}%)` : ''}:
                                    </span>
                                    <span className="text-right">-{formatCurrency(posting.amount)}</span>
                                  </div>
                                );
                              })}
                              {feePostings.length > 1 && (
                                <div className="flex justify-between text-xs text-gray-700 font-semibold pt-1 border-t border-gray-400">
                                  <span className="text-left">Total:</span>
                                  <span className="text-right">-{formatCurrency(totalCommission)}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* All Transactions Tab */}
          {activeTab === 'alltx' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <p className="text-sm text-gray-600">View transactions for any account in the system</p>
                <select
                  value={allTxAccountFilter}
                  onChange={(e) => setAllTxAccountFilter(e.target.value)}
                  className="px-3 py-2 border-2 border-[#D3EFFE] rounded-lg focus:outline-none focus:border-[#58AFEB] transition-colors"
                >
                  <option value="all">All Accounts</option>
                  <optgroup label="Users">
                    <option value="users:eric">Eric</option>
                    <option value="users:sid">Sid</option>
                    <option value="users:utkarsh">Utkarsh</option>
                    <option value="users:farid">Farid</option>
                  </optgroup>
                  <optgroup label="Merchants">
                    <option value="merchants:topaz">Topaz</option>
                    <option value="merchants:top_guinee">Top Guinée</option>
                  </optgroup>
                  <optgroup label="System Accounts">
                    <option value="diwalgui">Diwalgui</option>
                    <option value="cash_pool">Cash Pool</option>
                    <option value="platform_fees">Platform Fees</option>
                    <option value="platform_commission">Platform Commission</option>
                  </optgroup>
                  <optgroup label="Agents">
                    <option value="agents:conakry">Conakry Agent</option>
                    <option value="agents:kindia">Kindia Agent</option>
                    <option value="agents:boké">Boké Agent</option>
                    <option value="agents:labé">Labé Agent</option>
                    <option value="agents:mamou">Mamou Agent</option>
                    <option value="agents:faranah">Faranah Agent</option>
                    <option value="agents:kankan">Kankan Agent</option>
                    <option value="agents:nzérékoré">Nzérékoré Agent</option>
                  </optgroup>
                </select>
              </div>
              <div className="space-y-3">
                {transactions.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No transactions yet</p>
                ) : (() => {
                  const filteredTxs = transactions.filter(tx => {
                    if (allTxAccountFilter === 'all') return true;
                    // Check if the selected account is involved in any posting
                    return tx.postings.some(
                      p => p.source === allTxAccountFilter || p.destination === allTxAccountFilter
                    );
                  });

                  if (filteredTxs.length === 0) {
                    return <p className="text-gray-500 text-center py-8">No transactions for this account</p>;
                  }

                  return filteredTxs.map((tx) => {
                    const viewAccount = allTxAccountFilter === 'all' ? selectedUser : allTxAccountFilter;

                    // Calculate net impact on viewed account's balance
                    const userPostings = tx.postings.filter(
                      p => p.source === viewAccount || p.destination === viewAccount
                    );
                    const totalIn = userPostings
                      .filter(p => p.destination === viewAccount)
                      .reduce((sum, p) => sum + p.amount, 0);
                    const totalOut = userPostings
                      .filter(p => p.source === viewAccount)
                      .reduce((sum, p) => sum + p.amount, 0);
                    const netAmount = totalIn - totalOut;
                    const isIncoming = netAmount > 0;

                    // Find all fee postings from this account
                    const feePostings = tx.postings.filter(
                      p => p.source === viewAccount &&
                           (p.destination === 'platform_fees' ||
                            p.destination === 'platform_commission' ||
                            p.destination.startsWith('agents:'))
                    );

                    // Calculate total commission
                    const totalCommission = feePostings.reduce((sum, p) => sum + p.amount, 0);

                    // Get the other party in the transaction
                    const mainPosting = tx.postings.find(
                      p => (p.source === viewAccount || p.destination === viewAccount) &&
                           p.destination !== 'platform_fees' &&
                           p.destination !== 'platform_commission'
                    );

                    const otherParty = mainPosting
                      ? (mainPosting.source === viewAccount ? mainPosting.destination : mainPosting.source)
                      : '';

                    // Format the name based on the account type
                    let otherPartyName = '';
                    if (otherParty.includes('users:')) {
                      otherPartyName = otherParty.split(':')[1].charAt(0).toUpperCase() + otherParty.split(':')[1].slice(1);
                    } else if (otherParty.includes('merchants:')) {
                      const merchantId = otherParty.split(':')[1];
                      if (merchantId === 'topaz') {
                        otherPartyName = 'Topaz';
                      } else if (merchantId === 'top_guinee') {
                        otherPartyName = 'Top Guinée';
                      } else {
                        otherPartyName = merchantId.replace('_', ' ');
                      }
                    } else if (otherParty.includes('agents:')) {
                      const agentId = otherParty.split(':')[1];
                      otherPartyName = agentId.split('_').map(word =>
                        word.charAt(0).toUpperCase() + word.slice(1)
                      ).join(' ') + ' Agent';
                    } else {
                      otherPartyName = otherParty.replace('_', ' ');
                    }

                    // Generate description
                    let description = '';
                    if (tx.metadata?.transaction_type === 'p2p_transfer') {
                      description = isIncoming ? `Received from ${otherPartyName}` : `Sent to ${otherPartyName}`;
                    } else if (tx.metadata?.transaction_type === 'initial_balance') {
                      description = 'Initial balance';
                    } else if (tx.metadata?.transaction_type === 'merchant_payment') {
                      description = isIncoming ? `Payment from ${otherPartyName}` : `Payment to ${otherPartyName}`;
                    } else if (tx.metadata?.transaction_type === 'agent_cashin') {
                      description = `Cash-in via ${otherPartyName}`;
                    } else if (tx.metadata?.transaction_type === 'agent_cashout') {
                      description = `Cash-out via ${otherPartyName}`;
                    } else {
                      description = isIncoming ? `From ${otherPartyName}` : `To ${otherPartyName}`;
                    }

                    // Get balance after this transaction from postCommitVolumes
                    const balanceAfterTx = (tx as any).postCommitVolumes?.[viewAccount]?.['GNF/0']?.balance || 0;

                    return (
                      <div
                        key={tx.id}
                        className="p-4 bg-[#D3EFFE] bg-opacity-30 rounded-lg hover:bg-opacity-50 transition-colors"
                      >
                        <div className="flex justify-between items-start mb-2">
                          <div className="text-left flex-1">
                            <p className="font-semibold text-[#133E94]">
                              {description}
                            </p>
                            <p className="text-sm text-gray-600">
                              {new Date(tx.timestamp).toLocaleDateString('fr-FR', {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                          <div className="text-right flex flex-col items-end space-y-1">
                            <p className={`font-bold ${isIncoming ? 'text-green-600' : 'text-[#133E94]'}`}>
                              {isIncoming ? '+' : ''}{formatCurrency(Math.abs(netAmount))}
                            </p>
                            {balanceAfterTx > 0 && (
                              <p className="text-xs text-gray-500">
                                Balance: {formatCurrency(balanceAfterTx)}
                              </p>
                            )}
                          </div>
                        </div>
                        {feePostings.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-gray-200 space-y-1">
                            {feePostings.map((posting, idx) => {
                              const percentage = totalCommission > 0 ? (posting.amount / totalCommission * 100) : 0;
                              let destinationName = '';
                              if (posting.destination === 'platform_fees') {
                                destinationName = 'Platform';
                              } else if (posting.destination === 'platform_commission') {
                                destinationName = 'Platform';
                              } else if (posting.destination.startsWith('agents:')) {
                                const agentId = posting.destination.split(':')[1];
                                destinationName = agentId.charAt(0).toUpperCase() + agentId.slice(1) + ' Agent';
                              }

                              return (
                                <div key={idx} className="flex justify-between text-xs text-gray-600">
                                  <span className="text-left">
                                    Commission {feePostings.length > 1 && percentage < 100 ? `(${destinationName} ${percentage.toFixed(0)}%)` : ''}:
                                  </span>
                                  <span className="text-right">-{formatCurrency(posting.amount)}</span>
                                </div>
                              );
                            })}
                            {feePostings.length > 1 && (
                              <div className="flex justify-between text-sm text-gray-700 font-semibold pt-1 border-t border-gray-300">
                                <span className="text-left">Total Commission:</span>
                                <span className="text-right">-{formatCurrency(totalCommission)}</span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}

          {/* Recent Transactions Tab */}
          {activeTab === 'recent' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <p className="text-sm text-gray-600">Your recent transactions</p>
                <select
                  value={transactionFilter}
                  onChange={(e) => setTransactionFilter(e.target.value)}
                  className="px-3 py-2 text-sm border-2 border-[#D3EFFE] rounded-lg focus:outline-none focus:border-[#58AFEB] transition-colors"
                >
                  <option value="all">All Transactions</option>
                  <option value="p2p_transfer">P2P Transfers</option>
                  <option value="merchant_payment">Merchant Payments</option>
                  <option value="agent_cashin">Agent Cash-In</option>
                  <option value="agent_cashout">Agent Cash-Out</option>
                  <option value="initial_balance">Initial Balance</option>
                </select>
              </div>
              <div className="space-y-3">
            {transactions.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No transactions yet</p>
            ) : (() => {
              const filteredTxs = transactions.filter(tx => {
                if (transactionFilter === 'all') return true;
                return tx.metadata?.transaction_type === transactionFilter;
              });

              if (filteredTxs.length === 0) {
                return <p className="text-gray-500 text-center py-8">No transactions match this filter</p>;
              }

              return filteredTxs.slice(0, 5).map((tx) => {
                // Calculate net impact on selected user's balance
                const userPostings = tx.postings.filter(
                  p => p.source === selectedUser || p.destination === selectedUser
                );
                const totalIn = userPostings
                  .filter(p => p.destination === selectedUser)
                  .reduce((sum, p) => sum + p.amount, 0);
                const totalOut = userPostings
                  .filter(p => p.source === selectedUser)
                  .reduce((sum, p) => sum + p.amount, 0);
                const netAmount = totalIn - totalOut;
                const isIncoming = netAmount > 0;

                // Find all fee postings from this account
                const feePostings = tx.postings.filter(
                  p => p.source === selectedUser &&
                       (p.destination === 'platform_fees' ||
                        p.destination === 'platform_commission' ||
                        p.destination.startsWith('agents:'))
                );

                // Calculate total commission
                const totalCommission = feePostings.reduce((sum, p) => sum + p.amount, 0);

                // Get the other party in the transaction
                const mainPosting = tx.postings.find(
                  p => (p.source === selectedUser || p.destination === selectedUser) &&
                       p.destination !== 'platform_fees' &&
                       p.destination !== 'platform_commission'
                );

                const otherParty = mainPosting
                  ? (mainPosting.source === selectedUser ? mainPosting.destination : mainPosting.source)
                  : '';

                // Format the name based on the account type
                let otherPartyName = '';
                if (otherParty.includes('users:')) {
                  otherPartyName = otherParty.split(':')[1].charAt(0).toUpperCase() + otherParty.split(':')[1].slice(1);
                } else if (otherParty.includes('merchants:')) {
                  const merchantId = otherParty.split(':')[1];
                  if (merchantId === 'topaz') {
                    otherPartyName = 'Topaz';
                  } else if (merchantId === 'top_guinee') {
                    otherPartyName = 'Top Guinée';
                  } else {
                    otherPartyName = merchantId.replace('_', ' ');
                  }
                } else if (otherParty.includes('agents:')) {
                  const agentId = otherParty.split(':')[1];
                  // Format province name: boké -> Boké, conakry -> Conakry
                  otherPartyName = agentId.split('_').map(word =>
                    word.charAt(0).toUpperCase() + word.slice(1)
                  ).join(' ') + ' Agent';
                } else {
                  otherPartyName = otherParty.replace('_', ' ');
                }

                // Generate description
                let description = '';
                if (tx.metadata?.transaction_type === 'p2p_transfer') {
                  description = isIncoming ? `Received from ${otherPartyName}` : `Sent to ${otherPartyName}`;
                } else if (tx.metadata?.transaction_type === 'initial_balance') {
                  description = 'Initial balance';
                } else if (tx.metadata?.transaction_type === 'merchant_payment') {
                  description = isIncoming ? `Payment from ${otherPartyName}` : `Payment to ${otherPartyName}`;
                } else if (tx.metadata?.transaction_type === 'agent_cashin') {
                  description = `Cash-in via ${otherPartyName}`;
                } else {
                  description = isIncoming ? `From ${otherPartyName}` : `To ${otherPartyName}`;
                }

                // Get balance after this transaction from postCommitVolumes
                const balanceAfterTx = (tx as any).postCommitVolumes?.[selectedUser]?.['GNF/0']?.balance || 0;

                return (
                  <div
                    key={tx.id}
                    className="p-4 bg-[#D3EFFE] bg-opacity-30 rounded-lg hover:bg-opacity-50 transition-colors"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="text-left flex-1">
                        <p className="font-semibold text-[#133E94]">
                          {description}
                        </p>
                        <p className="text-sm text-gray-600">
                          {new Date(tx.timestamp).toLocaleDateString('fr-FR', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <div className="text-right flex flex-col items-end space-y-1">
                        <p className={`font-bold ${isIncoming ? 'text-green-600' : 'text-[#133E94]'}`}>
                          {isIncoming ? '+' : ''}{formatCurrency(Math.abs(netAmount))}
                        </p>
                        <p className="text-xs text-gray-500">
                          Balance: {formatCurrency(balanceAfterTx)}
                        </p>
                      </div>
                    </div>
                    {feePostings.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-gray-200 space-y-1">
                        {feePostings.map((posting, idx) => {
                          const percentage = totalCommission > 0 ? (posting.amount / totalCommission * 100) : 0;
                          let destinationName = '';
                          if (posting.destination === 'platform_fees') {
                            destinationName = 'Platform';
                          } else if (posting.destination === 'platform_commission') {
                            destinationName = 'Platform';
                          } else if (posting.destination.startsWith('agents:')) {
                            const agentId = posting.destination.split(':')[1];
                            destinationName = agentId.charAt(0).toUpperCase() + agentId.slice(1) + ' Agent';
                          }

                          return (
                            <div key={idx} className="flex justify-between text-xs text-gray-600">
                              <span className="text-left">
                                Commission {feePostings.length > 1 && percentage < 100 ? `(${destinationName} ${percentage.toFixed(0)}%)` : ''}:
                              </span>
                              <span className="text-right">-{formatCurrency(posting.amount)}</span>
                            </div>
                          );
                        })}
                        {feePostings.length > 1 && (
                          <div className="flex justify-between text-sm text-gray-700 font-semibold pt-1 border-t border-gray-300">
                            <span className="text-left">Total Commission:</span>
                            <span className="text-right">-{formatCurrency(totalCommission)}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              });
            })()}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#133E94] text-white text-center py-6 mt-12">
        <p className="font-semibold italic">Kulu, c'est pour tout le monde !</p>
        <p className="text-sm opacity-75 mt-2">Demo powered by Formance Open Source Stack</p>
      </footer>
    </div>
  );
}

export default App;
