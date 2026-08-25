import { NextRequest, NextResponse } from 'next/server';
import { Business, Transaction, Product, Supplier, Customer, Expense, Sale, Receivable, Payable } from '@/lib/db/types';
import { store } from '@/lib/db/mock_store';
import { updateDigitalTwinParameters } from '@/lib/engines/digital_twin';
import { persistBusinessToSupabase } from '@/lib/demo/synthetic_generator';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      business_id,
      name,
      category = 'retail',
      owner_user_id = 'usr_owner_1',
      initial_cash = 245000,
      monthly_turnover = 450000,
      monthly_opex = 89000,
      customer_credit_days = 14,
      supplier_terms_days = 30,
    } = body;

    if (!business_id || !name) {
      return NextResponse.json({ error: 'business_id and name are required' }, { status: 400 });
    }

    const newBiz: Business = {
      id: business_id,
      name: name.trim(),
      category,
      owner_user_id,
      currency: 'INR',
      created_at: new Date().toISOString(),
    };

    // 1. Persist Business
    store.businesses = store.businesses.filter(b => b.id !== business_id).concat(newBiz);

    // 2. Initial cash balance transaction
    const initialCashNum = Number(initial_cash) || 245000;
    const openingTxn: Transaction = {
      id: `txn_open_${Date.now()}`,
      business_id,
      type: 'income',
      category: 'Opening Capital',
      amount: initialCashNum,
      counterparty: 'Capital Account',
      payment_method: 'bank_transfer',
      transaction_date: new Date().toISOString(),
      source: 'manual',
      created_at: new Date().toISOString(),
    };
    store.transactions = store.transactions.filter(t => t.business_id !== business_id).concat(openingTxn);

    // 3. Category-specific catalog generation
    const categoryCatalogs: Record<string, Array<{ name: string; sku: string; category: string; cost: number; price: number }>> = {
      retail: [
        { name: 'Fortune Sunflower Oil 5L', sku: 'OIL-5L-FORT', category: 'Staples', cost: 620, price: 710 },
        { name: 'Aashirvaad Shuddh Chakki Atta 10kg', sku: 'ATTA-10K-AASH', category: 'Staples', cost: 380, price: 445 },
        { name: 'Tata Salt Premium 1kg', sku: 'SALT-1K-TATA', category: 'Staples', cost: 21, price: 28 },
        { name: 'Royal Heritage Extra Long Basmati 5kg (Loss Leader)', sku: 'RICE-5K-ROYAL', category: 'Premium Grain', cost: 890, price: 820 },
        { name: 'Organic Cold Pressed Olive Oil 1L (Loss Leader)', sku: 'OIL-1L-OLIVE', category: 'Gourmet', cost: 1150, price: 1050 },
        { name: 'Surf Excel Easy Wash 3kg', sku: 'DETERGENT-3K', category: 'Household', cost: 390, price: 460 },
        { name: 'Dabur Red Toothpaste 300g Combo', sku: 'PASTE-300G-DAB', category: 'Personal Care', cost: 135, price: 165 },
        { name: 'Cadbury Celebrations Gift Pack 180g', sku: 'CHOC-180G-CAD', category: 'Confectionery', cost: 145, price: 190 },
        { name: 'Amul Butter 500g Pack', sku: 'BUTTER-500G-AMUL', category: 'Dairy', cost: 245, price: 275 },
        { name: 'Taj Mahal Tea 500g', sku: 'TEA-500G-TAJ', category: 'Beverages', cost: 290, price: 345 },
      ],
      d2c: [
        { name: 'Organic Cotton Crewneck T-Shirt', sku: 'TEE-COTTON-01', category: 'Apparel', cost: 320, price: 799 },
        { name: 'Slim Fit Denim Jeans', sku: 'JEAN-SLIM-01', category: 'Apparel', cost: 650, price: 1499 },
        { name: 'Hydrating Facial Serum 30ml', sku: 'SERUM-30ML', category: 'Personal Care', cost: 210, price: 699 },
        { name: 'Matte Finish Sunscreen SPF 50', sku: 'SUNSCREEN-50G', category: 'Personal Care', cost: 180, price: 499 },
        { name: 'Eco Bamboo Coffee Tumbler (Loss Leader)', sku: 'MUG-BAMBOO-01', category: 'Lifestyle', cost: 380, price: 349 },
        { name: 'Handcrafted Soy Wax Candle 200g', sku: 'CANDLE-SOY-200', category: 'Homeware', cost: 240, price: 599 },
        { name: 'Minimalist Vegan Leather Wallet', sku: 'WALLET-VEG-01', category: 'Accessories', cost: 280, price: 849 },
      ],
      msme_manufacturing: [
        { name: 'Precision CNC Machined Shaft 20mm', sku: 'CNC-SHAFT-20', category: 'Engineered Components', cost: 420, price: 650 },
        { name: 'Cast Iron Flange Coupling 50mm', sku: 'FLANGE-CI-50', category: 'Hydraulics', cost: 890, price: 1280 },
        { name: 'High Tensile Hex Bolts (Box of 100)', sku: 'BOLT-HT-BOX', category: 'Fasteners', cost: 340, price: 490 },
        { name: 'Custom Stamped Gasket Sheet Pack', sku: 'GASKET-PK-10', category: 'Seals & Gaskets', cost: 180, price: 290 },
        { name: 'Galvanized Sheet Metal Bracket (Loss Leader)', sku: 'BRACKET-GALV-01', category: 'Structural', cost: 145, price: 130 },
      ],
      msme_services: [
        { name: 'Annual IT Maintenance & Security Retainer', sku: 'SVC-AMC-ANNUAL', category: 'Managed Services', cost: 12000, price: 28000 },
        { name: 'Custom Web & Mobile App Sprint', sku: 'SVC-DEV-SPRINT', category: 'Software Development', cost: 25000, price: 55000 },
        { name: 'Cloud Infrastructure Audit & Optimization', sku: 'SVC-CLOUD-AUDIT', category: 'Cloud Consulting', cost: 8000, price: 18000 },
        { name: 'Digital Marketing & SEO Monthly Retainer', sku: 'SVC-SEO-MONTHLY', category: 'Marketing', cost: 9000, price: 22000 },
        { name: 'Entry Tier Compliance Filing Support (Loss Leader)', sku: 'SVC-COMPLY-BASIC', category: 'Accounting', cost: 4500, price: 3999 },
      ],
    };

    const chosenCatalog = categoryCatalogs[category] || categoryCatalogs.retail;

    // Clean existing business products & create new ones
    store.products = store.products.filter(p => p.business_id !== business_id);
    const newProducts: Product[] = chosenCatalog.map((p, idx) => ({
      id: `prod_${business_id}_${idx + 1}`,
      business_id,
      name: p.name,
      sku: p.sku,
      category: p.category,
      cost_price: p.cost,
      selling_price: p.price,
      active: true,
      created_at: new Date(Date.now() - 180 * 86400000).toISOString(),
    }));
    store.products.push(...newProducts);

    // 4. Create Suppliers & Customers
    store.suppliers = store.suppliers.filter(s => s.business_id !== business_id);
    const newSuppliers: Supplier[] = [
      { id: `sup_${business_id}_1`, business_id, name: 'National Distributors Hub', contact_info: '+91 98200 88991', payment_terms_days: Number(supplier_terms_days) || 30, created_at: new Date().toISOString() },
      { id: `sup_${business_id}_2`, business_id, name: 'Regional Wholesale Depot', contact_info: '+91 98450 77665', payment_terms_days: 15, created_at: new Date().toISOString() },
    ];
    store.suppliers.push(...newSuppliers);

    store.customers = store.customers.filter(c => c.business_id !== business_id);
    const newCustomers: Customer[] = [
      { id: `cust_${business_id}_1`, business_id, name: 'Apex Commercial Clients', contact_info: '+91 98111 22334', default_credit_terms_days: Number(customer_credit_days) || 14 },
      { id: `cust_${business_id}_2`, business_id, name: 'Modern Retail Outlets', contact_info: '+91 98222 33445', default_credit_terms_days: 30 },
      { id: `cust_${business_id}_3`, business_id, name: 'General Walk-in Counter', contact_info: '+91 98333 44556', default_credit_terms_days: 0 },
    ];
    store.customers.push(...newCustomers);

    // 5. Operating Expenses
    const opexAmount = Number(monthly_opex) || 89000;
    store.expenses = store.expenses.filter(e => e.business_id !== business_id);
    const newExpenses: Expense[] = [
      { id: `exp_${business_id}_rent`, business_id, category: 'Rent', amount: Math.round(opexAmount * 0.4), recurring: true, recurrence_interval: 'monthly', expense_date: new Date(Date.now() - 10 * 86400000).toISOString() },
      { id: `exp_${business_id}_sal`, business_id, category: 'Salaries', amount: Math.round(opexAmount * 0.5), recurring: true, recurrence_interval: 'monthly', expense_date: new Date(Date.now() - 5 * 86400000).toISOString() },
      { id: `exp_${business_id}_util`, business_id, category: 'Utilities', amount: Math.round(opexAmount * 0.1), recurring: true, recurrence_interval: 'monthly', expense_date: new Date(Date.now() - 15 * 86400000).toISOString() },
    ];
    store.expenses.push(...newExpenses);

    // 6. Generate historical sales & transactions matching turnover
    const turnover = Number(monthly_turnover) || 450000;
    const dailyTarget = Math.round(turnover / 30);
    const now = new Date();

    store.sales = store.sales.filter(s => s.business_id !== business_id);
    for (let day = 90; day >= 0; day--) {
      const dateStr = new Date(now.getTime() - day * 86400000).toISOString();
      const dailySalesCount = Math.floor(Math.random() * 4) + 3;

      for (let s = 0; s < dailySalesCount; s++) {
        const prod = newProducts[s % newProducts.length];
        const qty = Math.max(1, Math.round(dailyTarget / (dailySalesCount * prod.selling_price)));
        const amount = qty * prod.selling_price;
        const method = s % 3 === 0 ? 'upi' : s % 3 === 1 ? 'cash' : 'card';

        const sale: Sale = {
          id: `sale_${business_id}_${day}_${s}`,
          business_id,
          product_id: prod.id,
          customer_id: newCustomers[s % newCustomers.length].id,
          quantity: qty,
          unit_price: prod.selling_price,
          discount_pct: 0,
          payment_method: method,
          sale_date: dateStr,
          return_flag: false,
          created_at: dateStr,
        };
        store.sales.push(sale);

        store.transactions.push({
          id: `txn_${business_id}_inc_${day}_${s}`,
          business_id,
          type: 'income',
          category: 'Sales',
          amount,
          counterparty: newCustomers[s % newCustomers.length].name,
          payment_method: method,
          transaction_date: dateStr,
          source: 'system_generated',
          created_at: dateStr,
        });
      }

      // Weekly replenishment purchases
      if (day % 7 === 0) {
        const purAmount = Math.round(dailyTarget * 4.5);
        store.transactions.push({
          id: `txn_${business_id}_pur_${day}`,
          business_id,
          type: 'expense',
          category: 'Inventory Purchase',
          amount: purAmount,
          counterparty: newSuppliers[0].name,
          payment_method: 'bank_transfer',
          transaction_date: dateStr,
          source: 'system_generated',
          created_at: dateStr,
        });
      }
    }

    // 7. Receivables & Payables
    store.receivables = store.receivables.filter(r => r.business_id !== business_id);
    const newReceivables: Receivable[] = [
      { id: `rec_${business_id}_1`, business_id, customer_id: newCustomers[0].id, invoice_ref: 'INV-2026-01', amount: Math.round(turnover * 0.12), due_date: new Date(now.getTime() + 14 * 86400000).toISOString(), status: 'open' },
      { id: `rec_${business_id}_2`, business_id, customer_id: newCustomers[1].id, invoice_ref: 'INV-2026-02', amount: Math.round(turnover * 0.08), due_date: new Date(now.getTime() - 4 * 86400000).toISOString(), status: 'overdue' },
    ];
    store.receivables.push(...newReceivables);

    store.payables = store.payables.filter(p => p.business_id !== business_id);
    const newPayables: Payable[] = [
      { id: `pay_${business_id}_1`, business_id, supplier_id: newSuppliers[0].id, invoice_ref: 'PO-2026-01', amount: Math.round(turnover * 0.18), due_date: new Date(now.getTime() + 10 * 86400000).toISOString(), status: 'open' },
    ];
    store.payables.push(...newPayables);

    // 8. Calibrate twin parameters
    updateDigitalTwinParameters(business_id, {
      cash_adjustment: 0,
      customer_delay_days: Number(customer_credit_days),
      supplier_terms_days: Number(supplier_terms_days),
    });

    // Save state to disk
    store.saveToDisk();

    // If Supabase is connected, sync all newly seeded tables
    try {
      await persistBusinessToSupabase(business_id);
    } catch (e) {
      console.warn('[api:business:POST] Supabase persist warning:', e);
    }

    return NextResponse.json({
      success: true,
      message: 'Business initialized with real user data and digital twin baseline successfully',
      business: newBiz,
    }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create business' },
      { status: 500 }
    );
  }
}
