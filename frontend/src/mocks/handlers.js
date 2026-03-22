import { http, HttpResponse } from 'msw';

export const handlers = [
  // Auth endpoints
  http.post('http://localhost:3000/api/auth/login', async ({ request }) => {
  const body = await request.json();
  
  // Check for admin login
  if (body.email === 'admin@neobank.com' && body.password === 'admin123') {
    return HttpResponse.json({
      user: {
        id: '3',
        fullName: 'Admin User',
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@neobank.com',
        role: 'admin',
        kycStatus: 'verified',
        avatar: null,
        createdAt: new Date().toISOString(),
      },
      accessToken: 'mock-admin-access-token-12345',
      refreshToken: 'mock-admin-refresh-token-12345',
    });
  }
  
  // Check for demo user
  if (body.email === 'demo@neobank.com' && body.password === 'password123') {
    return HttpResponse.json({
      user: {
        id: '1',
        fullName: 'Demo User',
        firstName: 'Demo',
        lastName: 'User',
        email: 'demo@neobank.com',
        role: 'user',
        kycStatus: 'verified',
        avatar: null,
        createdAt: new Date().toISOString(),
      },
      accessToken: 'mock-access-token-12345',
      refreshToken: 'mock-refresh-token-12345',
    });
  }
  
  // Default response for any other credentials (for testing)
  return HttpResponse.json({
    user: {
      id: '1',
      fullName: 'Test User',
      firstName: 'Test',
      lastName: 'User',
      email: body.email,
      role: 'user',
      kycStatus: 'pending',
      avatar: null,
      createdAt: new Date().toISOString(),
    },
    accessToken: 'mock-access-token-' + Math.random().toString(36).substring(7),
    refreshToken: 'mock-refresh-token-' + Math.random().toString(36).substring(7),
  });
}),

  http.post('http://localhost:3000/api/auth/register', () => {
    return HttpResponse.json({
      user: {
        id: '2',
        fullName: 'New User',
        firstName: 'New',
        lastName: 'User',
        email: 'new@example.com',
        role: 'user',
        kycStatus: 'not_started',
        avatar: null,
        createdAt: new Date().toISOString(),
      },
      accessToken: 'mock-access-token-67890',
      refreshToken: 'mock-refresh-token-67890',
    });
  }),

  http.post('http://localhost:3000/api/auth/logout', () => {
    return HttpResponse.json({ success: true });
  }),

  http.post('http://localhost:3000/api/auth/refresh', () => {
    return HttpResponse.json({
      accessToken: 'mock-access-token-refreshed-12345',
    });
  }),

  http.post('http://localhost:3000/api/auth/change-password', () => {
    return HttpResponse.json({ success: true });
  }),

  http.post('http://localhost:3000/api/auth/forgot-password', () => {
    return HttpResponse.json({ success: true });
  }),

  http.post('http://localhost:3000/api/auth/reset-password', () => {
    return HttpResponse.json({ success: true });
  }),

  // Accounts endpoints
  http.get('http://localhost:3000/api/accounts', () => {
    return HttpResponse.json([
      {
        id: 'acc1',
        accountNo: '1234567890123456',
        type: 'savings',
        balance: 12500.50,
        status: 'active',
        ifsc: 'NEOB0001234',
        sortCode: '12-34-56',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'acc2',
        accountNo: '9876543210987654',
        type: 'current',
        balance: 8750.25,
        status: 'active',
        ifsc: 'NEOB0001234',
        sortCode: '12-34-56',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'acc3',
        accountNo: '5678901234567890',
        type: 'fixed deposit',
        balance: 50000.00,
        status: 'active',
        ifsc: 'NEOB0001234',
        sortCode: '12-34-56',
        createdAt: new Date().toISOString(),
      },
    ]);
  }),

  http.get('http://localhost:3000/api/accounts/summary', () => {
    return HttpResponse.json({
      totalBalance: 71250.75,
      monthlySpend: 3250.50,
      activeAccounts: 3,
      pendingPayments: 2,
    });
  }),

  http.get('http://localhost:3000/api/accounts/:id', ({ params }) => {
    const { id } = params;
    return HttpResponse.json({
      id,
      accountNo: '1234567890123456',
      type: 'savings',
      balance: 12500.50,
      status: 'active',
      ifsc: 'NEOB0001234',
      sortCode: '12-34-56',
      createdAt: new Date().toISOString(),
    });
  }),

  http.post('http://localhost:3000/api/accounts', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      id: 'acc4',
      ...body,
      accountNo: '1111222233334444',
      status: 'active',
      createdAt: new Date().toISOString(),
    });
  }),

  // Transactions endpoints
  http.get('http://localhost:3000/api/transactions', ({ request }) => {
    const url = new URL(request.url);
    const limit = parseInt(url.searchParams.get('limit') || '20');
    const page = parseInt(url.searchParams.get('page') || '1');
    
    const allTransactions = [
      {
        id: 'txn1',
        description: 'Grocery Store',
        amount: 85.75,
        type: 'debit',
        status: 'completed',
        createdAt: new Date().toISOString(),
        category: 'shopping',
        referenceNo: 'REF123456',
      },
      {
        id: 'txn2',
        description: 'Salary Credit',
        amount: 3500.00,
        type: 'credit',
        status: 'completed',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        category: 'income',
        referenceNo: 'REF789012',
      },
      {
        id: 'txn3',
        description: 'Restaurant',
        amount: 45.50,
        type: 'debit',
        status: 'completed',
        createdAt: new Date(Date.now() - 172800000).toISOString(),
        category: 'dining',
        referenceNo: 'REF345678',
      },
      {
        id: 'txn4',
        description: 'Online Transfer',
        amount: 200.00,
        type: 'debit',
        status: 'pending',
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        category: 'transfer',
        referenceNo: 'REF901234',
      },
      {
        id: 'txn5',
        description: 'Interest Credit',
        amount: 12.35,
        type: 'credit',
        status: 'completed',
        createdAt: new Date(Date.now() - 259200000).toISOString(),
        category: 'interest',
        referenceNo: 'REF567890',
      },
    ];

    const start = (page - 1) * limit;
    const end = start + limit;
    const paginatedData = allTransactions.slice(start, end);

    return HttpResponse.json({
      data: paginatedData,
      pagination: {
        page,
        totalPages: Math.ceil(allTransactions.length / limit),
        totalItems: allTransactions.length,
      },
    });
  }),

  http.get('http://localhost:3000/api/transactions/:id', ({ params }) => {
    const { id } = params;
    return HttpResponse.json({
      id,
      description: 'Grocery Store',
      amount: 85.75,
      type: 'debit',
      status: 'completed',
      createdAt: new Date().toISOString(),
      category: 'shopping',
      referenceNo: 'REF123456',
    });
  }),

  http.get('http://localhost:3000/api/transactions/statement', ({ request }) => {
  const url = new URL(request.url);
  const accountId = url.searchParams.get('accountId');
  const month = url.searchParams.get('month');
  
  return new HttpResponse(
    'date,description,amount,type\n2024-01-01,Grocery Store,85.75,debit\n2024-01-02,Salary Credit,3500.00,credit',
    {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename=statement.csv',
      },
    }
  );
}),

  // Payments endpoints
  http.post('http://localhost:3000/api/payments/transfer', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      id: 'pay1',
      ...body,
      status: 'completed',
      referenceNo: 'PAY' + Math.random().toString(36).substring(7).toUpperCase(),
      createdAt: new Date().toISOString(),
    });
  }),

  http.post('http://localhost:3000/api/payments/bill-pay', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      id: 'bill1',
      ...body,
      status: 'scheduled',
      referenceNo: 'BILL' + Math.random().toString(36).substring(7).toUpperCase(),
      scheduledDate: new Date(Date.now() + 86400000).toISOString(),
      createdAt: new Date().toISOString(),
    });
  }),

  http.get('http://localhost:3000/api/payments/history', () => {
    return HttpResponse.json([
      {
        id: 'pay1',
        type: 'transfer',
        toAccount: '••••4242',
        amount: 250.00,
        status: 'completed',
        createdAt: new Date().toISOString(),
        referenceNo: 'PAYABC123',
      },
      {
        id: 'pay2',
        type: 'bill',
        biller: 'Electricity Company',
        amount: 85.50,
        status: 'completed',
        createdAt: new Date(Date.now() - 172800000).toISOString(),
        referenceNo: 'BILLXYZ789',
      },
    ]);
  }),

  // Cards endpoints
  http.get('http://localhost:3000/api/cards', () => {
    return HttpResponse.json([
      {
        id: 'card1',
        cardNumber: '4111111111111111',
        cardholderName: 'Demo User',
        expiryMonth: '12',
        expiryYear: '25',
        cvv: '123',
        type: 'debit',
        status: 'active',
        frozen: false,
        dailyLimit: 1000,
        monthlyLimit: 5000,
        spentToday: 85.75,
        spentThisMonth: 1250.50,
        linkedAccountId: 'acc1',
      },
      {
        id: 'card2',
        cardNumber: '5555555555554444',
        cardholderName: 'Demo User',
        expiryMonth: '09',
        expiryYear: '24',
        cvv: '456',
        type: 'credit',
        status: 'active',
        frozen: true,
        dailyLimit: 2000,
        monthlyLimit: 10000,
        spentToday: 0,
        spentThisMonth: 3500.00,
        linkedAccountId: 'acc2',
        creditLimit: 5000,
      },
    ]);
  }),

  http.post('http://localhost:3000/api/cards/issue', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      id: 'card3',
      ...body,
      cardNumber: '378282246310005',
      cardholderName: 'Demo User',
      expiryMonth: '12',
      expiryYear: '26',
      cvv: '789',
      status: 'active',
      frozen: false,
      dailyLimit: 1000,
      monthlyLimit: 5000,
      spentToday: 0,
      spentThisMonth: 0,
      createdAt: new Date().toISOString(),
    });
  }),

  http.patch('http://localhost:3000/api/cards/:id/freeze', async ({ params }) => {
    const { id } = params;
    return HttpResponse.json({
      id,
      frozen: true,
      status: 'updated',
    });
  }),

  http.patch('http://localhost:3000/api/cards/:id/limit', async ({ params, request }) => {
    const { id } = params;
    const body = await request.json();
    return HttpResponse.json({
      id,
      ...body,
      status: 'updated',
    });
  }),

  http.get('http://localhost:3000/api/cards/:id/transactions', ({ params }) => {
    const { id } = params;
    return HttpResponse.json([
      {
        id: 'cardtxn1',
        cardId: id,
        merchant: 'Amazon',
        amount: 45.99,
        type: 'debit',
        date: new Date().toISOString(),
        category: 'shopping',
      },
      {
        id: 'cardtxn2',
        cardId: id,
        merchant: 'Starbucks',
        amount: 5.75,
        type: 'debit',
        date: new Date(Date.now() - 86400000).toISOString(),
        category: 'dining',
      },
    ]);
  }),

  // Loans endpoints
  http.get('http://localhost:3000/api/loans', () => {
    return HttpResponse.json([
      {
        id: 'loan1',
        type: 'personal',
        amount: 10000,
        interestRate: 10.5,
        tenureMonths: 24,
        status: 'active',
        disbursedAt: new Date(Date.now() - 7776000000).toISOString(),
        nextEmiDate: new Date().toISOString(),
        nextEmiAmount: 463.50,
        paidAmount: 1854.00,
        remainingAmount: 8146.00,
      },
      {
        id: 'loan2',
        type: 'auto',
        amount: 25000,
        interestRate: 8.75,
        tenureMonths: 36,
        status: 'approved',
        disbursedAt: null,
      },
    ]);
  }),

  http.post('http://localhost:3000/api/loans/apply', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      id: 'loan3',
      ...body,
      status: 'pending',
      appliedAt: new Date().toISOString(),
    });
  }),

  http.get('http://localhost:3000/api/loans/:id/schedule', ({ params }) => {
    const { id } = params;
    const schedule = [];
    for (let i = 1; i <= 24; i++) {
      schedule.push({
        id: `emi${i}`,
        loanId: id,
        installmentNo: i,
        dueDate: new Date(Date.now() + i * 30 * 86400000).toISOString(),
        emiAmount: 463.50,
        principal: 350.00,
        interest: 113.50,
        balance: 10000 - (i * 350),
        status: i <= 4 ? 'paid' : i === 5 ? 'due' : 'upcoming',
      });
    }
    return HttpResponse.json(schedule);
  }),

  http.post('http://localhost:3000/api/loans/:id/repay', async ({ params, request }) => {
    const { id } = params;
    const body = await request.json();
    return HttpResponse.json({
      id,
      ...body,
      status: 'completed',
      transactionId: 'txn' + Math.random().toString(36).substring(7),
      createdAt: new Date().toISOString(),
    });
  }),

  // User endpoints
  http.get('http://localhost:3000/api/users/me', () => {
    return HttpResponse.json({
      id: '1',
      fullName: 'Demo User',
      firstName: 'Demo',
      lastName: 'User',
      email: 'demo@neobank.com',
      phone: '+1234567890',
      address: '123 Main St, City, Country',
      role: 'user',
      kycStatus: 'verified',
      avatar: null,
      createdAt: new Date().toISOString(),
    });
  }),

  http.put('http://localhost:3000/api/users/me', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json({
      id: '1',
      ...body,
      updatedAt: new Date().toISOString(),
    });
  }),

  http.post('http://localhost:3000/api/users/me/avatar', async () => {
    return HttpResponse.json({
      avatar: '/mock-avatar.jpg',
    });
  }),

  // KYC endpoints
  http.post('http://localhost:3000/api/kyc/initiate', () => {
    return HttpResponse.json({
      status: 'pending',
      message: 'KYC initiated successfully',
    });
  }),

  http.patch('http://localhost:3000/api/kyc/:id/review', async ({ params, request }) => {
  const { id } = params;
  const body = await request.json();
  
  console.log('KYC Review:', { id, ...body });
  
  return HttpResponse.json({
    id,
    status: body.status,
    reason: body.reason || null,
    reviewedBy: 'admin@neobank.com',
    reviewedAt: new Date().toISOString(),
    message: body.status === 'approved' 
      ? 'KYC application approved successfully' 
      : 'KYC application rejected',
  });
}),

  http.post('http://localhost:3000/api/kyc/upload', async ({ request }) => {
    const formData = await request.formData();
    const type = formData.get('type');
    return HttpResponse.json({
      documentId: 'doc' + Math.random().toString(36).substring(7),
      type,
      status: 'uploaded',
      uploadedAt: new Date().toISOString(),
    });
  }),

  http.get('http://localhost:3000/api/kyc/status', () => {
    return HttpResponse.json({
      status: 'verified',
      submittedAt: new Date(Date.now() - 604800000).toISOString(),
      verifiedAt: new Date().toISOString(),
    });
  }),

  // Notifications endpoints
  http.get('http://localhost:3000/api/notifications', ({ request }) => {
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '20');
    
    const allNotifications = [
      {
        id: 'notif1',
        title: 'Welcome to NeoBank',
        message: 'Thank you for joining NeoBank. Explore our services!',
        type: 'info',
        read: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'notif2',
        title: 'Transaction Alert',
        message: 'Your payment of $85.75 was successful',
        type: 'success',
        read: true,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'notif3',
        title: 'KYC Verification',
        message: 'Your KYC has been verified successfully',
        type: 'success',
        read: false,
        createdAt: new Date(Date.now() - 172800000).toISOString(),
      },
      {
        id: 'notif4',
        title: 'Security Alert',
        message: 'New login from Chrome on Windows',
        type: 'warning',
        read: false,
        createdAt: new Date(Date.now() - 3600000).toISOString(),
      },
    ];

    const start = (page - 1) * limit;
    const end = start + limit;
    const paginatedData = allNotifications.slice(start, end);

    return HttpResponse.json({
      data: paginatedData,
      pagination: {
        page,
        totalPages: Math.ceil(allNotifications.length / limit),
        totalItems: allNotifications.length,
      },
    });
  }),

  http.get('http://localhost:3000/api/notifications/unread-count', () => {
    return HttpResponse.json(2);
  }),

  http.patch('http://localhost:3000/api/notifications/:id/read', () => {
    return HttpResponse.json({ success: true });
  }),

  http.patch('http://localhost:3000/api/notifications/read-all', () => {
    return HttpResponse.json({ success: true });
  }),

  // FX Rates endpoints
  http.get('http://localhost:3000/api/fx/rates', ({ request }) => {
    const url = new URL(request.url);
    const base = url.searchParams.get('base') || 'USD';
    
    const rates = {
      USD: 1.0000,
      EUR: 0.9234,
      GBP: 0.7890,
      JPY: 151.2345,
      CAD: 1.3567,
      AUD: 1.5234,
      CHF: 0.8912,
      CNY: 7.2345,
      INR: 83.4567,
    };

    // Filter rates if symbols are provided
    const symbols = url.searchParams.get('symbols')?.split(',');
    if (symbols && symbols.length > 0) {
      const filteredRates = {};
      symbols.forEach(symbol => {
        if (rates[symbol]) {
          filteredRates[symbol] = rates[symbol];
        }
      });
      return HttpResponse.json({
        base,
        rates: filteredRates,
        updatedAt: new Date().toISOString(),
      });
    }

    return HttpResponse.json({
      base,
      rates,
      updatedAt: new Date().toISOString(),
    });
  }),

  http.post('http://localhost:3000/api/fx/convert', async ({ request }) => {
    const body = await request.json();
    const rate = 0.9234; // Mock EUR/USD rate
    return HttpResponse.json({
      from: body.from,
      to: body.to,
      amount: body.amount,
      convertedAmount: body.amount * rate,
      rate,
      fee: 2.50,
      total: body.amount * rate - 2.50,
    });
  }),

  http.get('http://localhost:3000/api/fx/history', () => {
    const history = [];
    for (let i = 30; i >= 0; i--) {
      history.push({
        date: new Date(Date.now() - i * 86400000).toISOString().split('T')[0],
        rate: 0.92 + Math.random() * 0.02,
      });
    }
    return HttpResponse.json(history);
  }),

  http.get('http://localhost:3000/api/fx/currencies', () => {
    return HttpResponse.json([
      { code: 'USD', name: 'US Dollar', symbol: '$' },
      { code: 'EUR', name: 'Euro', symbol: '€' },
      { code: 'GBP', name: 'British Pound', symbol: '£' },
      { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
      { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
      { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
      { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
      { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
      { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
    ]);
  }),

  // Admin endpoints
 // Admin endpoints - FIXED to return arrays directly
http.get('http://localhost:3000/api/admin/users', () => {
  return HttpResponse.json([
    {
      id: '1',
      fullName: 'Demo User',
      email: 'demo@neobank.com',
      role: 'user',
      kycStatus: 'verified',
      isActive: true,
      accountCount: 3,
      createdAt: new Date().toISOString(),
      avatar: null,
    },
    {
      id: '2',
      fullName: 'John Smith',
      email: 'john@example.com',
      role: 'user',
      kycStatus: 'pending',
      isActive: true,
      accountCount: 1,
      createdAt: new Date(Date.now() - 604800000).toISOString(),
      avatar: null,
    },
    {
      id: '3',
      fullName: 'Jane Doe',
      email: 'jane@example.com',
      role: 'admin',
      kycStatus: 'verified',
      isActive: true,
      accountCount: 2,
      createdAt: new Date(Date.now() - 1209600000).toISOString(),
      avatar: null,
    },
  ]);
}),

http.get('http://localhost:3000/api/admin/kyc/pending', () => {
  return HttpResponse.json([
    {
      id: 'kyc1',
      user: {
        id: '2',
        fullName: 'John Smith',
        email: 'john@example.com',
      },
      documents: {
        idFront: 'https://images.unsplash.com/photo-1579783483458-83d02161294e?w=400',
        idBack: 'https://images.unsplash.com/photo-1579783483458-83d02161294e?w=400',
      },
      submittedAt: new Date(Date.now() - 172800000).toISOString(),
    },
  ]);
}),

http.get('http://localhost:3000/api/admin/audit/logs', () => {
  const events = ['login', 'logout', 'transfer', 'profile_update', 'kyc_submit'];
  const actors = ['system', 'john@example.com', 'jane@example.com'];
  const targets = ['user:1', 'account:acc1', 'transaction:txn1'];
  
  const logs = [];
  for (let i = 1; i <= 20; i++) {
    logs.push({
      id: `log${i}`,
      eventType: events[Math.floor(Math.random() * events.length)],
      actor: actors[Math.floor(Math.random() * actors.length)],
      target: targets[Math.floor(Math.random() * targets.length)],
      ipAddress: `192.168.1.${Math.floor(Math.random() * 255)}`,
      timestamp: new Date(Date.now() - i * 3600000).toISOString(),
    });
  }
  return HttpResponse.json(logs);
}),

http.get('http://localhost:3000/api/admin/fraud/alerts', () => {
  return HttpResponse.json([
    {
      id: 'fraud1',
      title: 'Unusual Transaction Pattern',
      description: 'Multiple high-value transactions detected from new location',
      riskScore: 85,
      amount: 3500.00,
      timestamp: new Date().toISOString(),
      status: 'new',
    },
    {
      id: 'fraud2',
      title: 'Suspicious Login Attempt',
      description: 'Login attempt from unrecognized device',
      riskScore: 65,
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      status: 'reviewing',
    },
  ]);
}),
];