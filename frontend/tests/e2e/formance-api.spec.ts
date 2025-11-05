import { test, expect } from '@playwright/test';

/**
 * Formance API Integration Tests
 * Tests that verify the Kulu demo properly integrates with Formance backend
 */

const FORMANCE_API = 'http://localhost/api/ledger/v2/kulu';

test.describe('Formance API Integration', () => {

  test('should connect to Formance API', async ({ request }) => {
    const response = await request.get('http://localhost/api/ledger/_info');
    expect(response.ok()).toBeTruthy();

    const data = await response.json();
    expect(data.data.server).toBe('ledger');
  });

  test('should retrieve Kulu ledger info', async ({ request }) => {
    const response = await request.get(`${FORMANCE_API}/_info`);
    expect(response.ok()).toBeTruthy();

    const data = await response.json();
    expect(data.data.name).toBe('kulu');
  });

  test('should get account balances for Alice', async ({ request }) => {
    const response = await request.get(`${FORMANCE_API}/aggregate/balances`, {
      params: { address: 'users:alice' }
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.data).toBeDefined();
  });

  test('should get account balances for Bob', async ({ request }) => {
    const response = await request.get(`${FORMANCE_API}/aggregate/balances`, {
      params: { address: 'users:bob' }
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.data).toBeDefined();
  });

  test('should retrieve transaction list', async ({ request }) => {
    const response = await request.get(`${FORMANCE_API}/transactions`, {
      params: { pageSize: 10 }
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(Array.isArray(data.cursor.data)).toBeTruthy();
  });

  test('should create a P2P transaction via API', async ({ request }) => {
    const transaction = {
      postings: [
        {
          source: 'users:alice',
          destination: 'users:bob',
          amount: 1000, // $10.00
          asset: 'USD/2'
        },
        {
          source: 'users:alice',
          destination: 'platform_fees',
          amount: 50, // $0.50 fee
          asset: 'USD/2'
        }
      ],
      metadata: {
        transaction_type: 'p2p_transfer',
        sender: 'users:alice',
        recipient: 'users:bob'
      }
    };

    const response = await request.post(`${FORMANCE_API}/transactions`, {
      data: transaction
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.data.id).toBeDefined();
    expect(data.data.postings.length).toBe(2);
  });

  test('should verify transaction has correct metadata', async ({ request }) => {
    const transaction = {
      postings: [
        {
          source: 'users:bob',
          destination: 'users:charlie',
          amount: 2500,
          asset: 'USD/2'
        }
      ],
      metadata: {
        transaction_type: 'test_transaction',
        test_run: true
      }
    };

    const response = await request.post(`${FORMANCE_API}/transactions`, {
      data: transaction
    });

    const data = await response.json();
    expect(data.data.metadata.transaction_type).toBe('test_transaction');
    expect(data.data.metadata.test_run).toBe(true);
  });

  test('should handle multiple postings in single transaction', async ({ request }) => {
    const transaction = {
      postings: [
        {
          source: 'users:charlie',
          destination: 'users:alice',
          amount: 5000,
          asset: 'USD/2'
        },
        {
          source: 'users:charlie',
          destination: 'platform_fees',
          amount: 75,
          asset: 'USD/2'
        },
        {
          source: 'users:charlie',
          destination: 'platform_commission',
          amount: 25,
          asset: 'USD/2'
        }
      ]
    };

    const response = await request.post(`${FORMANCE_API}/transactions`, {
      data: transaction
    });

    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.data.postings.length).toBe(3);
  });

  test('should calculate correct balance after transaction', async ({ request }) => {
    // Get initial balance
    const initialResponse = await request.get(`${FORMANCE_API}/aggregate/balances`, {
      params: { address: 'users:alice' }
    });
    const initialData = await initialResponse.json();
    const initialBalance = initialData.data[0]?.balance || 0;

    // Create transaction
    const amount = 1000; // $10.00
    await request.post(`${FORMANCE_API}/transactions`, {
      data: {
        postings: [
          {
            source: 'users:alice',
            destination: 'users:bob',
            amount,
            asset: 'USD/2'
          }
        ]
      }
    });

    // Get new balance
    const newResponse = await request.get(`${FORMANCE_API}/aggregate/balances`, {
      params: { address: 'users:alice' }
    });
    const newData = await newResponse.json();
    const newBalance = newData.data[0]?.balance || 0;

    // Balance should decrease by amount
    expect(newBalance).toBe(initialBalance - amount);
  });

  test('should support USD/2 asset format', async ({ request }) => {
    const response = await request.post(`${FORMANCE_API}/transactions`, {
      data: {
        postings: [
          {
            source: 'users:bob',
            destination: 'users:charlie',
            amount: 100,
            asset: 'USD/2'
          }
        ]
      }
    });

    const data = await response.json();
    expect(data.data.postings[0].asset).toBe('USD/2');
  });

  test('should maintain immutable transaction history', async ({ request }) => {
    // Create a transaction
    const createResponse = await request.post(`${FORMANCE_API}/transactions`, {
      data: {
        postings: [
          {
            source: 'users:alice',
            destination: 'users:charlie',
            amount: 500,
            asset: 'USD/2'
          }
        ],
        metadata: {
          immutability_test: true
        }
      }
    });

    const createData = await createResponse.json();
    const txId = createData.data.id;

    // Retrieve transaction list
    const listResponse = await request.get(`${FORMANCE_API}/transactions`);
    const listData = await listResponse.json();

    // Find the created transaction
    const foundTx = listData.cursor.data.find((tx: any) => tx.id === txId);
    expect(foundTx).toBeDefined();
    expect(foundTx.metadata.immutability_test).toBe(true);
  });

  test('should handle concurrent transactions', async ({ request }) => {
    // Create multiple transactions in parallel
    const promises = Array.from({ length: 5 }, (_, i) =>
      request.post(`${FORMANCE_API}/transactions`, {
        data: {
          postings: [
            {
              source: 'users:bob',
              destination: 'users:alice',
              amount: 100 * (i + 1),
              asset: 'USD/2'
            }
          ],
          metadata: {
            concurrent_test: true,
            index: i
          }
        }
      })
    );

    const responses = await Promise.all(promises);

    // All should succeed
    responses.forEach(response => {
      expect(response.ok()).toBeTruthy();
    });

    // All should have unique IDs
    const ids = await Promise.all(
      responses.map(async r => (await r.json()).data.id)
    );
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(5);
  });
});
