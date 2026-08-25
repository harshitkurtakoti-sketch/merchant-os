import { describe, test, expect } from 'vitest';
import { seedSyntheticDemoBusiness } from '../demo/synthetic_generator';
import { runReverseLoanSimulation } from './loan_simulator';
import { runDeterministicScenario } from './scenario';
import { getSmartProcurementRecommendations } from './procurement';
import { computeFinancialHealth } from './health';
import { getDigitalTwinState, updateDigitalTwinParameters } from './digital_twin';
import { computeTimeMachineForecast } from './time_machine';
import { store } from '../db/mock_store';

describe('Deterministic Engines Comprehensive Audit Tests', () => {
  const { businessId } = seedSyntheticDemoBusiness();

  describe('Loan Simulator Engine', () => {
    test('Handles 0% interest rate without NaN or division by zero', () => {
      const result = runReverseLoanSimulation(businessId, 600000, 0, 12);
      expect(result.monthly_emi).toBe(50000);
      expect(result.total_interest_payable).toBe(0);
      expect(Number.isFinite(result.monthly_emi)).toBe(true);
    });

    test('Handles standard 14% interest rate over 12 months', () => {
      const result = runReverseLoanSimulation(businessId, 500000, 14.0, 12);
      expect(result.monthly_emi).toBeGreaterThan(44000);
      expect(result.monthly_emi).toBeLessThan(50000);
      expect(result.total_interest_payable).toBeGreaterThan(0);
      expect(result.bank_matches.length).toBeGreaterThan(0);
    });

    test('Handles 0 loan amount gracefully', () => {
      const result = runReverseLoanSimulation(businessId, 0, 14.0, 12);
      expect(result.monthly_emi).toBe(0);
      expect(result.total_interest_payable).toBe(0);
    });
  });

  describe('Scenario Simulator Engine', () => {
    test('Produces 0 diff when baseline assumptions have 0 deltas', () => {
      const result = runDeterministicScenario(businessId, {});
      expect(result.revenue.diff).toBe(0);
      expect(result.revenue.pct_change).toBe(0);
      expect(result.risk_level).toBe('Low');
    });

    test('Accurately models sales downturn and cash stress', () => {
      const result = runDeterministicScenario(businessId, { sales_change_pct: -30 });
      expect(result.revenue.pct_change).toBe(-30);
      expect(result.revenue.scenario).toBeLessThan(result.revenue.current);
    });

    test('Warns on excessive capital inventory purchases', () => {
      const result = runDeterministicScenario(businessId, { inventory_purchase_amount: 5000000 });
      expect(result.warning_notes.length).toBeGreaterThan(0);
      expect(result.risk_level).toBe('High');
    });
  });

  describe('Procurement Engine', () => {
    test('Calculates stockout days safely without zero division', () => {
      const result = getSmartProcurementRecommendations(businessId);
      expect(result.recommendations.length).toBeGreaterThan(0);
      for (const rec of result.recommendations) {
        expect(Number.isFinite(rec.stockout_risk_days)).toBe(true);
        expect(Number.isFinite(rec.true_margin_per_unit)).toBe(true);
        expect(Number.isFinite(rec.recommended_order_quantity)).toBe(true);
      }
      expect(result.total_capital_recommended).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Financial Health Score Engine', () => {
    test('Produces audited score between 0 and 100 with all sub-scores', () => {
      const snapshot = computeFinancialHealth(businessId);
      expect(snapshot.score).toBeGreaterThanOrEqual(0);
      expect(snapshot.score).toBeLessThanOrEqual(100);
      expect(snapshot.sub_scores.cash_stability).toBeGreaterThanOrEqual(0);
      expect(snapshot.sub_scores.profitability).toBeGreaterThanOrEqual(0);
      expect(snapshot.sub_scores.customer_payment_reliability).toBeGreaterThanOrEqual(0);
      expect(snapshot.sub_scores.inventory_efficiency).toBeGreaterThanOrEqual(0);
      expect(snapshot.sub_scores.supplier_dependency).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Digital Twin Engine', () => {
    test('Computes balance, sales, and dynamic behavior state', () => {
      const twin = getDigitalTwinState(businessId);
      expect(twin.money.cash_balance).toBeGreaterThan(0);
      expect(twin.commerce.active_skus_count).toBeGreaterThan(0);
      expect(twin.behavior.average_customer_payment_delay_days).toBeGreaterThan(0);
    });

    test('Updates calibration parameters idempotently', () => {
      const updated = updateDigitalTwinParameters(businessId, {
        customer_delay_days: 21,
        supplier_terms_days: 45,
      });
      expect(updated.behavior.average_customer_payment_delay_days).toBe(21);
      expect(updated.behavior.average_supplier_payment_terms_days).toBe(45);
    });
  });

  describe('Time Machine Engine', () => {
    test('Generates trajectory points across 90-day horizon', () => {
      const forecast = computeTimeMachineForecast(businessId, 90);
      expect(forecast.points.length).toBe(90);
      expect(forecast.points[0].projected_cash).toBeDefined();
      expect(Number.isFinite(forecast.points[89].projected_cash)).toBe(true);
      expect(forecast.safety_threshold).toBe(65000);
    });

    test('Time Machine handles custom assumption modifiers correctly', () => {
      const forecast = computeTimeMachineForecast(businessId, 60, {
        sales_change_pct: 10,
        inventory_purchase_amount: 50000,
      });
      expect(forecast.points.length).toBe(60);
      expect(Number.isFinite(forecast.points[0].projected_cash)).toBe(true);
    });
  });

  describe('User Isolation & Data Integrity Multi-Tenant Tests', () => {
    const userA_id = 'biz_alpha_store_user_a';
    const userB_id = 'biz_beta_store_user_b';

    test('User A and User B maintain strict isolation with distinct financial states', () => {
      // Hydrate User A: Revenue 100, Expenses 40 => Profit 60, Cash 60
      const ctxA = {
        users: [{ id: 'u_a', email: 'a@test.com', name: 'User A', role: 'owner' as const, created_at: '', updated_at: '' }],
        businesses: [{ id: userA_id, name: 'Alpha Store', category: 'retail' as const, owner_user_id: 'u_a', currency: 'INR', created_at: '' }],
        products: [],
        inventory_events: [],
        suppliers: [],
        customers: [],
        sales: [],
        transactions: [
          { id: 'tx_a1', business_id: userA_id, type: 'income' as const, category: 'Sales', amount: 100, counterparty: 'Customer', payment_method: 'upi' as const, transaction_date: new Date().toISOString(), source: 'manual' as const, created_at: '' },
          { id: 'tx_a2', business_id: userA_id, type: 'expense' as const, category: 'OpEx', amount: 40, counterparty: 'Supplier', payment_method: 'upi' as const, transaction_date: new Date().toISOString(), source: 'manual' as const, created_at: '' },
        ],
        expenses: [],
        receivables: [],
        payables: [],
        scenarios: [],
        forecasts: [],
        risk_events: [],
        health_scores: [],
        readiness_scores: [],
        conversations: [],
        messages: [],
        recommendations: [],
        notifications: [],
      };

      // Hydrate User B: Revenue 1000, Expenses 250 => Profit 750, Cash 750
      const ctxB = {
        users: [{ id: 'u_b', email: 'b@test.com', name: 'User B', role: 'owner' as const, created_at: '', updated_at: '' }],
        businesses: [{ id: userB_id, name: 'Beta Store', category: 'retail' as const, owner_user_id: 'u_b', currency: 'INR', created_at: '' }],
        products: [],
        inventory_events: [],
        suppliers: [],
        customers: [],
        sales: [],
        transactions: [
          { id: 'tx_b1', business_id: userB_id, type: 'income' as const, category: 'Sales', amount: 1000, counterparty: 'Customer', payment_method: 'upi' as const, transaction_date: new Date().toISOString(), source: 'manual' as const, created_at: '' },
          { id: 'tx_b2', business_id: userB_id, type: 'expense' as const, category: 'OpEx', amount: 250, counterparty: 'Supplier', payment_method: 'upi' as const, transaction_date: new Date().toISOString(), source: 'manual' as const, created_at: '' },
        ],
        expenses: [],
        receivables: [],
        payables: [],
        scenarios: [],
        forecasts: [],
        risk_events: [],
        health_scores: [],
        readiness_scores: [],
        conversations: [],
        messages: [],
        recommendations: [],
        notifications: [],
      };

      store.hydrateFromContext(ctxA, userA_id);
      store.hydrateFromContext(ctxB, userB_id);

      const twinA = getDigitalTwinState(userA_id);
      const twinB = getDigitalTwinState(userB_id);

      // Verify User A exact values
      expect(twinA.money.total_revenue_ytd).toBe(100);
      expect(twinA.money.total_expenses_ytd).toBe(40);
      expect(twinA.money.cash_balance).toBe(60);

      // Verify User B exact values
      expect(twinB.money.total_revenue_ytd).toBe(1000);
      expect(twinB.money.total_expenses_ytd).toBe(250);
      expect(twinB.money.cash_balance).toBe(750);

      // Verify no cross-talk
      expect(twinA.money.total_revenue_ytd).not.toBe(twinB.money.total_revenue_ytd);
    });

    test('Empty / New business returns clean 0 metrics without hallucinated numbers', () => {
      const emptyBizId = 'biz_empty_new_store';
      const emptyCtx = {
        users: [],
        businesses: [{ id: emptyBizId, name: 'Fresh Store', category: 'retail' as const, owner_user_id: 'usr_new', currency: 'INR', created_at: '' }],
        products: [],
        inventory_events: [],
        suppliers: [],
        customers: [],
        sales: [],
        transactions: [],
        expenses: [],
        receivables: [],
        payables: [],
        scenarios: [],
        forecasts: [],
        risk_events: [],
        health_scores: [],
        readiness_scores: [],
        conversations: [],
        messages: [],
        recommendations: [],
        notifications: [],
      };

      store.hydrateFromContext(emptyCtx, emptyBizId);

      const twinEmpty = getDigitalTwinState(emptyBizId);
      expect(twinEmpty.money.cash_balance).toBe(0);
      expect(twinEmpty.money.total_revenue_ytd).toBe(0);
      expect(twinEmpty.money.total_expenses_ytd).toBe(0);
      expect(twinEmpty.money.today_sales_amount).toBe(0);
      expect(twinEmpty.money.today_sales_orders).toBe(0);
      expect(twinEmpty.commerce.active_skus_count).toBe(0);
      expect(twinEmpty.commerce.total_inventory_value).toBe(0);
    });
  });
});
