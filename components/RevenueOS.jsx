'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { loadAppState, saveAppState } from '@/lib/supabaseState';

const DEFAULT_RULES = {
  formulaMode: 'seat',
  pointValue: 50,
  capMultiplierMin: 0.5,
  capMultiplierMax: 2.0,
  targetSlabs: [
    { min: 0, max: 60, pointValue: 40 },
    { min: 60, max: 80, pointValue: 50 },
    { min: 80, max: 100, pointValue: 60 },
    { min: 100, max: 120, pointValue: 75 },
    { min: 120, max: 9999, pointValue: 90 },
  ],
  dealTypePoints: {
    'New Membership': { 24: 22, 18: 20, 12: 18, 9: 16, 6: 14, 3: 12, 0: 12 },
    'Enterprise Office': { 24: 9, 18: 8, 12: 7, 9: 6, 6: 5, 3: 4, 0: 4 },
    'Upsell': { 24: 5.5, 18: 5, 12: 4.5, 9: 4, 6: 3.5, 3: 3, 0: 3 },
    'Virtual Office': { 24: 18, 18: 16, 12: 14, 9: 14, 6: 14, 3: 14, 0: 14 },
    'Managed Office': { 24: 9, 18: 8, 12: 7, 9: 6, 6: 5, 3: 4, 0: 4 },
    'Private Cabin': { 24: 22, 18: 20, 12: 18, 9: 16, 6: 14, 3: 12, 0: 12 },
    'Day Pass': { 24: 0.3, 18: 0.3, 12: 0.3, 9: 0.3, 6: 0.3, 3: 0.3, 0: 0.3 },
    'Meeting Room': { 24: 0.3, 18: 0.3, 12: 0.3, 9: 0.3, 6: 0.3, 3: 0.3, 0: 0.3 },
    'Flex Pass': { 24: 5, 18: 5, 12: 5, 9: 5, 6: 5, 3: 5, 0: 5 },
  },
  dealTypePercent: {
    'New Membership': 0.06, 'Enterprise Office': 0.04, 'Managed Office': 0.04,
    'Private Cabin': 0.06, 'Upsell': 0.05, 'Virtual Office': 0.08,
    'Day Pass': 0.02, 'Meeting Room': 0.02, 'Flex Pass': 0.05,
  },
  lockInMultiplier: { 24: 1.3, 18: 1.15, 12: 1.0, 9: 0.9, 6: 0.8, 3: 0.7, 0: 0.6 },
  revenueQualityMultipliers: {
    'Rack rate': 1.20, 'Standard approved': 1.00, 'Discounted approved': 0.80,
    'Heavily discounted': 0.50, 'Strategic exception': 1.00,
  },
  collectionMultipliers: {
    'Full (Agreement+Invoice+SD)': 1.00, 'SD pending': 0.60,
    'Partial first month': 0.40, 'Verbal only': 0.00, 'Overdue': 0.00,
  },
  retentionMultipliers: {
    'Active 60+ days': 1.00, 'Active <60 days': 1.00,
    'Cancelled <60 days': 0.50, 'Defaulted': 0.50, 'Fraud/fake': 0.00,
  },
  occupancyRamp: [
    { min: 0, max: 30, multiplier: 1.25 },
    { min: 30, max: 50, multiplier: 1.15 },
    { min: 50, max: 75, multiplier: 1.00 },
    { min: 75, max: 90, multiplier: 0.90 },
    { min: 90, max: 101, multiplier: 0.75 },
  ],
  roleSplits: {
    'IS sourced, CM toured, IS closed': { IS: 0.65, CM: 0.25, Marketing: 0.10 },
    'IS handled fully': { IS: 0.90, CenterPool: 0.10 },
    'CM sourced and closed': { CM: 0.80, CenterPool: 0.20 },
    'Existing member upsell': { CM: 0.60, IS: 0.30, Marketing: 0.10 },
    'Broker lead': { IS: 0.30, CM: 0.10 },
    'Founder sourced/closed': { IS: 0.20, CM: 0.20 },
    'Walk-in closed by CM': { CM: 0.95, IS: 0.05 },
  },
  brokerReduction: 0.35,
  founderExecutionMultiplier: 0.40,
  releasedTranchePct: 0.50,
  retentionDays: 60,
  flagThresholds: { highMrrAmount: 100000, heavyDiscountPct: 25 },
};

const DEFAULT_CENTERS = [
  { id: 'kol-ex', name: 'Kolkata Existing', city: 'Kolkata', currentMRR: 1150000, potentialMRR: 1500000, monthlyTarget: 125000, occupancy: 80, totalSeats: 100, priorityTags: ['Renewal saved', 'Upsell', 'Price increase'] },
  { id: 'kol-new', name: 'Kolkata New (Eden/Writers/Mission Row)', city: 'Kolkata', currentMRR: 0, potentialMRR: 750000, monthlyTarget: 150000, occupancy: 5, totalSeats: 80, priorityTags: ['First 25 seats', 'Anchor tenant', '6+ month lock-in'] },
  { id: 'viz-dg', name: 'Vizag Daba Gardens', city: 'Vizag', currentMRR: 300000, potentialMRR: 1000000, monthlyTarget: 150000, occupancy: 30, totalSeats: 60, priorityTags: ['First-time companies', '2+ seat cabins', 'Referrals'] },
  { id: 'blr-kor', name: 'Bangalore Koramangala', city: 'Bangalore', currentMRR: 450000, potentialMRR: 1200000, monthlyTarget: 200000, occupancy: 38, totalSeats: 80, priorityTags: ['Premium pricing', 'Private cabins', '12-month contracts'] },
];

const DEFAULT_USERS = [
  { id: 'u-founder', name: 'Udbhav (Founder)', role: 'Founder' },
  { id: 'u-mainak', name: 'Mainak', role: 'Inside Sales' },
  { id: 'u-cm-kol', name: 'CM Kolkata', role: 'Community Manager' },
  { id: 'u-cm-viz', name: 'CM Vizag', role: 'Community Manager' },
  { id: 'u-cm-blr', name: 'CM Bangalore', role: 'Community Manager' },
  { id: 'u-mkt', name: 'Marketing', role: 'Marketing' },
];

const SAMPLE_DEALS = [
  { id: 'd-001', companyName: 'Acme Designs Pvt Ltd', centerId: 'kol-ex', startMonth: '2026-04', dealType: 'New Membership', lockInTerm: 12, exitClauseMonths: null, seats: 4, monthlyRevenue: 60000, oldMonthlyRevenue: 0, securityDeposit: 120000, rateType: 'Standard approved', leadSource: 'Meta', brokerInvolved: false, founderSourced: false, founderClosed: false, agreementSigned: true, firstInvoicePaid: true, sdPaid: true, retentionStatus: 'Active 60+ days', isOwnerId: 'u-mainak', cmOwnerId: 'u-cm-kol', closerOwnerId: 'u-mainak', marketingOwnerId: 'u-mkt', roleSplitRule: 'IS sourced, CM toured, IS closed', notes: 'Meta lead, closed in 8 days', approvalStatus: 'Approved' },
  { id: 'd-002', companyName: 'Vizag Tech Solutions', centerId: 'viz-dg', startMonth: '2026-04', dealType: 'Private Cabin', lockInTerm: 12, exitClauseMonths: null, seats: 3, monthlyRevenue: 45000, oldMonthlyRevenue: 0, securityDeposit: 90000, rateType: 'Rack rate', leadSource: 'Referral', brokerInvolved: false, founderSourced: false, founderClosed: false, agreementSigned: true, firstInvoicePaid: true, sdPaid: true, retentionStatus: 'Active <60 days', isOwnerId: 'u-mainak', cmOwnerId: 'u-cm-viz', closerOwnerId: 'u-mainak', marketingOwnerId: null, roleSplitRule: 'IS sourced, CM toured, IS closed', notes: 'Local referral, full rack rate', approvalStatus: 'Pending' },
  { id: 'd-003', companyName: 'BrokerBro Co', centerId: 'blr-kor', startMonth: '2026-04', dealType: 'New Membership', lockInTerm: 6, exitClauseMonths: 1, seats: 6, monthlyRevenue: 96000, oldMonthlyRevenue: 0, securityDeposit: 96000, rateType: 'Discounted approved', leadSource: 'Broker', brokerInvolved: true, founderSourced: false, founderClosed: false, agreementSigned: true, firstInvoicePaid: true, sdPaid: false, retentionStatus: 'Active <60 days', isOwnerId: 'u-mainak', cmOwnerId: 'u-cm-blr', closerOwnerId: 'u-cm-blr', marketingOwnerId: null, roleSplitRule: 'Broker lead', notes: '1mo exit clause makes effective lock-in 1mo, SD pending', approvalStatus: 'Pending' },
  { id: 'd-004', companyName: 'Acme Designs Pvt Ltd', centerId: 'kol-ex', startMonth: '2026-05', dealType: 'Upsell', lockInTerm: 12, exitClauseMonths: null, seats: 3, monthlyRevenue: 105000, oldMonthlyRevenue: 60000, securityDeposit: 0, rateType: 'Standard approved', leadSource: 'Existing member', brokerInvolved: false, founderSourced: false, founderClosed: false, agreementSigned: true, firstInvoicePaid: true, sdPaid: true, retentionStatus: 'Active <60 days', isOwnerId: 'u-mainak', cmOwnerId: 'u-cm-kol', closerOwnerId: 'u-cm-kol', marketingOwnerId: null, roleSplitRule: 'Existing member upsell', notes: 'Same company added 3 seats', approvalStatus: 'Approved' },
  { id: 'd-005', companyName: 'StrategicBigCo', centerId: 'blr-kor', startMonth: '2026-05', dealType: 'Enterprise Office', lockInTerm: 24, exitClauseMonths: null, seats: 15, monthlyRevenue: 285000, oldMonthlyRevenue: 0, securityDeposit: 570000, rateType: 'Strategic exception', leadSource: 'Founder sourced', brokerInvolved: false, founderSourced: true, founderClosed: true, agreementSigned: true, firstInvoicePaid: true, sdPaid: true, retentionStatus: 'Active <60 days', isOwnerId: 'u-mainak', cmOwnerId: 'u-cm-blr', closerOwnerId: 'u-founder', marketingOwnerId: null, roleSplitRule: 'Founder sourced/closed', notes: 'Udbhav brought and closed', approvalStatus: 'Pending' },
  { id: 'd-006', companyName: 'Quick Cancel Co', centerId: 'kol-ex', startMonth: '2026-03', dealType: 'New Membership', lockInTerm: 6, exitClauseMonths: null, seats: 2, monthlyRevenue: 30000, oldMonthlyRevenue: 0, securityDeposit: 30000, rateType: 'Standard approved', leadSource: 'Google Ads', brokerInvolved: false, founderSourced: false, founderClosed: false, agreementSigned: true, firstInvoicePaid: true, sdPaid: true, retentionStatus: 'Cancelled <60 days', isOwnerId: 'u-mainak', cmOwnerId: 'u-cm-kol', closerOwnerId: 'u-mainak', marketingOwnerId: 'u-mkt', roleSplitRule: 'IS sourced, CM toured, IS closed', notes: 'Cancelled at day 35', approvalStatus: 'Approved' },
];

const DEFAULT_TARGETS = {
  '2026-04': { 'u-mainak': { newMrrTarget: 525000, tourTarget: 30 }, 'kol-ex': { newMrrTarget: 125000 }, 'kol-new': { newMrrTarget: 150000 }, 'viz-dg': { newMrrTarget: 150000 }, 'blr-kor': { newMrrTarget: 200000 } },
  '2026-05': { 'u-mainak': { newMrrTarget: 525000, tourTarget: 30 }, 'kol-ex': { newMrrTarget: 125000 }, 'kol-new': { newMrrTarget: 150000 }, 'viz-dg': { newMrrTarget: 150000 }, 'blr-kor': { newMrrTarget: 200000 } },
};

const DEFAULT_STATE = {
  rules: DEFAULT_RULES,
  deals: SAMPLE_DEALS,
  centers: DEFAULT_CENTERS,
  targets: DEFAULT_TARGETS,
};
const FALLBACK_ENABLED = process.env.NEXT_PUBLIC_ENABLE_FALLBACK_DATA === 'true';

function effectiveLockIn(headline, exitClauseMonths) {
  if (exitClauseMonths == null) return headline;
  return Math.min(headline, exitClauseMonths);
}

function pointValueForAchievement(achievementPct, slabs) {
  const slab = slabs.find(s => achievementPct >= s.min && achievementPct < s.max);
  return slab ? slab.pointValue : slabs[0].pointValue;
}

function occupancyMultiplier(occupancy, ramp) {
  const slab = ramp.find(s => occupancy >= s.min && occupancy < s.max);
  return slab ? slab.multiplier : 1.0;
}

function calculateIncentive(deal, rules, center, target, monthlyMrrAdded) {
  const mrrAdded = (deal.monthlyRevenue || 0) - (deal.oldMonthlyRevenue || 0);
  const effLockIn = effectiveLockIn(deal.lockInTerm, deal.exitClauseMonths);
  const tiers = [24, 18, 12, 9, 6, 3, 0];
  const lockInKey = tiers.find(t => effLockIn >= t) ?? 0;
  const achievementPct = target?.newMrrTarget ? (monthlyMrrAdded / target.newMrrTarget) * 100 : 0;

  let basePoints = 0, baseAmount = 0, pointValue = rules.pointValue, formulaUsed = '';

  if (rules.formulaMode === 'seat') {
    const ptsPerSeat = rules.dealTypePoints[deal.dealType]?.[lockInKey] ?? 0;
    basePoints = ptsPerSeat * (deal.seats || 0);
    pointValue = pointValueForAchievement(achievementPct, rules.targetSlabs);
    baseAmount = basePoints * pointValue;
    formulaUsed = `Seat-based: ${ptsPerSeat} pts × ${deal.seats} seats × ₹${pointValue}/pt`;
  } else {
    const pct = rules.dealTypePercent[deal.dealType] ?? 0;
    const lockMult = rules.lockInMultiplier[lockInKey] ?? 1;
    baseAmount = mrrAdded * pct * lockMult;
    basePoints = baseAmount / rules.pointValue;
    formulaUsed = `% of MRR: ₹${mrrAdded.toLocaleString('en-IN')} × ${(pct*100).toFixed(1)}% × ${lockMult}x lock-in`;
  }

  const revQ = rules.revenueQualityMultipliers[deal.rateType] ?? 1;
  let collMult = 0;
  if (deal.agreementSigned && deal.firstInvoicePaid && deal.sdPaid) collMult = rules.collectionMultipliers['Full (Agreement+Invoice+SD)'];
  else if (deal.agreementSigned && deal.firstInvoicePaid && !deal.sdPaid) collMult = rules.collectionMultipliers['SD pending'];
  else if (deal.firstInvoicePaid && !deal.agreementSigned) collMult = rules.collectionMultipliers['Partial first month'];
  else collMult = rules.collectionMultipliers['Verbal only'];

  const retMult = rules.retentionMultipliers[deal.retentionStatus] ?? 1;
  const occMult = occupancyMultiplier(center?.occupancy ?? 50, rules.occupancyRamp);

  const uncapped = revQ * collMult * retMult * occMult;
  let combined = Math.max(rules.capMultiplierMin, Math.min(rules.capMultiplierMax, uncapped));
  if (collMult === 0) combined = 0;

  let afterMultipliers = baseAmount * combined;
  let brokerNote = '', founderNote = '';
  if (deal.brokerInvolved) {
    afterMultipliers *= rules.brokerReduction;
    brokerNote = ` Broker reduction (×${rules.brokerReduction}).`;
  }
  if (deal.founderSourced || deal.founderClosed) {
    afterMultipliers *= rules.founderExecutionMultiplier;
    founderNote = ` Founder ${deal.founderSourced ? 'sourced' : ''}${deal.founderSourced && deal.founderClosed ? '/' : ''}${deal.founderClosed ? 'closed' : ''} — execution-only ×${rules.founderExecutionMultiplier}.`;
  }

  const finalPool = Math.max(0, afterMultipliers);
  const split = rules.roleSplits[deal.roleSplitRule] || rules.roleSplits['IS sourced, CM toured, IS closed'];
  const rolePayouts = {};
  Object.entries(split).forEach(([role, pct]) => { rolePayouts[role] = Math.round(finalPool * pct); });

  const eligibleForRelease = deal.agreementSigned && deal.firstInvoicePaid && deal.sdPaid;
  const released = eligibleForRelease ? Math.round(finalPool * rules.releasedTranchePct) : 0;
  const pending = Math.round(finalPool - released);

  let clawbackRisk = 'Low';
  if (deal.retentionStatus === 'Cancelled <60 days' || deal.retentionStatus === 'Defaulted') clawbackRisk = 'Triggered';
  else if (deal.retentionStatus === 'Fraud/fake') clawbackRisk = 'Full clawback';
  else if (!deal.sdPaid) clawbackRisk = 'Medium';
  else if (combined < 0.7) clawbackRisk = 'Medium';

  const flags = [];
  if (mrrAdded >= rules.flagThresholds.highMrrAmount) flags.push(`High MRR (≥₹${(rules.flagThresholds.highMrrAmount/1000).toFixed(0)}K)`);
  if (deal.brokerInvolved) flags.push('Broker involved');
  if (deal.founderSourced || deal.founderClosed) flags.push('Founder involved');
  if (deal.rateType === 'Heavily discounted' || deal.rateType === 'Strategic exception') flags.push('Heavy discount/strategic');
  if (deal.exitClauseMonths != null && deal.exitClauseMonths < deal.lockInTerm) flags.push(`Exit clause < lock-in (${deal.exitClauseMonths}mo vs ${deal.lockInTerm}mo)`);

  const splitText = Object.entries(rolePayouts).map(([r, v]) => `${r} ₹${v.toLocaleString('en-IN')}`).join(', ');
  const explanation = [
    `This deal added ₹${mrrAdded.toLocaleString('en-IN')} in new MRR.`,
    `Effective lock-in: ${effLockIn} months${deal.exitClauseMonths != null && deal.exitClauseMonths < deal.lockInTerm ? ` (headline ${deal.lockInTerm}mo, but ${deal.exitClauseMonths}mo exit clause)` : ''}.`,
    `${formulaUsed} = ₹${Math.round(baseAmount).toLocaleString('en-IN')} base.`,
    achievementPct > 0 ? `Target achievement: ${achievementPct.toFixed(0)}% (point value ₹${pointValue}).` : '',
    `Multipliers: Revenue Quality ${revQ.toFixed(2)}x × Collection ${collMult.toFixed(2)}x × Retention ${retMult.toFixed(2)}x × Occupancy ${occMult.toFixed(2)}x = ${uncapped.toFixed(2)}x → capped at ${combined.toFixed(2)}x.`,
    brokerNote.trim(),
    founderNote.trim(),
    `Final pool: ₹${Math.round(finalPool).toLocaleString('en-IN')}.`,
    `Role split: ${splitText}.`,
    `Released now: ₹${released.toLocaleString('en-IN')}. Pending day-${rules.retentionDays} retention: ₹${pending.toLocaleString('en-IN')}.`,
  ].filter(Boolean).join(' ');

  return { mrrAdded, effLockIn, basePoints, baseAmount, pointValue, revQ, collMult, retMult, occMult, uncapped, combined, finalPool: Math.round(finalPool), rolePayouts, released, pending, clawbackRisk, flags, explanation, achievementPct, formulaUsed };
}

const fmt = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const pct = (n) => n.toFixed(1) + '%';

function downloadCsv(filename, rows) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(','), ...rows.map(r => headers.map(h => {
    const v = r[h] ?? '';
    const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
    return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
  }).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function RevenueOS() {
  const [view, setView] = useState('founder');
  const [rules, setRules] = useState(DEFAULT_RULES);
  const [deals, setDeals] = useState(SAMPLE_DEALS);
  const [centers, setCenters] = useState(DEFAULT_CENTERS);
  const [users] = useState(DEFAULT_USERS);
  const [targets, setTargets] = useState(DEFAULT_TARGETS);
  const [currentMonth, setCurrentMonth] = useState('2026-05');
  const [editingDeal, setEditingDeal] = useState(null);
  const [selectedDealId, setSelectedDealId] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [canPersist, setCanPersist] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saveStatus, setSaveStatus] = useState('');

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const result = await loadAppState(DEFAULT_STATE);
        if (cancelled) return;
        setCanPersist(result.configured);

        if (result.configured) {
          setRules(result.data.rules || DEFAULT_RULES);
          setDeals(result.data.deals || SAMPLE_DEALS);
          setCenters(result.data.centers || DEFAULT_CENTERS);
          setTargets(result.data.targets || DEFAULT_TARGETS);
          return;
        }

        if (FALLBACK_ENABLED) {
          setRules(DEFAULT_RULES);
          setDeals(SAMPLE_DEALS);
          setCenters(DEFAULT_CENTERS);
          setTargets(DEFAULT_TARGETS);
          setSaveStatus('Using fallback demo data (fallback mode enabled).');
          return;
        }

        setLoadError(
          result.errorMessage ||
            'Supabase data unavailable. Fallback is disabled.'
        );
      } catch (e) {
        if (!cancelled) {
          setCanPersist(false);
          if (FALLBACK_ENABLED) {
            setRules(DEFAULT_RULES);
            setDeals(SAMPLE_DEALS);
            setCenters(DEFAULT_CENTERS);
            setTargets(DEFAULT_TARGETS);
            setSaveStatus(
              `Supabase load failed. Using fallback demo data: ${e.message}`
            );
          } else {
            setLoadError(`Failed to load Supabase data: ${e.message}`);
          }
        }
      } finally {
        if (!cancelled) {
          setLoaded(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const persist = async (key, val) => {
    if (!canPersist) return;
    try {
      setSaveStatus('Saving...');
      const didSave = await saveAppState(key, val);
      if (!didSave) return;
      setSaveStatus('Saved');
      setTimeout(() => setSaveStatus(''), 1200);
    } catch { setSaveStatus('Save failed'); }
  };

  useEffect(() => { if (loaded) persist('rules', rules); }, [rules, loaded]);
  useEffect(() => { if (loaded) persist('deals', deals); }, [deals, loaded]);
  useEffect(() => { if (loaded) persist('centers', centers); }, [centers, loaded]);
  useEffect(() => { if (loaded) persist('targets', targets); }, [targets, loaded]);

  const monthlyMrrByPerson = useMemo(() => {
    const map = {};
    deals.forEach(d => {
      const month = d.startMonth, person = d.isOwnerId;
      const mrr = (d.monthlyRevenue || 0) - (d.oldMonthlyRevenue || 0);
      if (!map[month]) map[month] = {};
      map[month][person] = (map[month][person] || 0) + mrr;
    });
    return map;
  }, [deals]);

  const results = useMemo(() => deals.map(d => {
    const center = centers.find(c => c.id === d.centerId);
    const target = targets[d.startMonth]?.[d.isOwnerId];
    const monthMrr = monthlyMrrByPerson[d.startMonth]?.[d.isOwnerId] || 0;
    return { deal: d, calc: calculateIncentive(d, rules, center, target, monthMrr) };
  }), [deals, rules, centers, targets, monthlyMrrByPerson]);

  if (!loaded) return <div className="p-8 text-stone-500">Loading Revenue OS...</div>;
  if (loadError) {
    return (
      <div className="min-h-screen bg-stone-50 text-stone-900 p-8">
        <div className="max-w-3xl bg-white border border-red-200 rounded-lg p-6">
          <h1 className="text-xl font-semibold text-red-700">Data source unavailable</h1>
          <p className="text-sm text-stone-700 mt-2">{loadError}</p>
          <p className="text-sm text-stone-600 mt-3">
            Fallback demo data is disabled. To explicitly enable it, set
            <span className="font-mono"> NEXT_PUBLIC_ENABLE_FALLBACK_DATA=true</span>.
          </p>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'founder', label: 'Founder Dashboard' },
    { id: 'mainak', label: 'Mainak Scorecard' },
    { id: 'deals', label: 'Deals' },
    { id: 'approvals', label: 'Approval Queue' },
    { id: 'rules', label: 'Rules Engine' },
    { id: 'targets', label: 'Targets' },
    { id: 'policy', label: 'Policy Generator' },
  ];

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900" style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}>
      <div className="flex">
        <aside className="w-60 min-h-screen border-r border-stone-200 bg-white p-4">
          <div className="mb-6">
            <div className="text-base font-semibold tracking-tight">away.center</div>
            <div className="text-xs text-stone-500">Revenue OS · v1</div>
          </div>
          <nav className="space-y-1">
            {navItems.map(n => (
              <button key={n.id} onClick={() => setView(n.id)}
                className={`w-full text-left px-3 py-2 rounded text-sm transition ${view === n.id ? 'bg-orange-50 text-orange-900 font-medium' : 'text-stone-700 hover:bg-stone-100'}`}>
                {n.label}
              </button>
            ))}
          </nav>
          <div className="mt-6 pt-4 border-t border-stone-200">
            <div className="text-xs text-stone-500 mb-2">Active month</div>
            <select value={currentMonth} onChange={e => setCurrentMonth(e.target.value)}
              className="w-full text-sm border border-stone-300 rounded px-2 py-1">
              <option value="2026-03">March 2026</option>
              <option value="2026-04">April 2026</option>
              <option value="2026-05">May 2026</option>
              <option value="2026-06">June 2026</option>
            </select>
          </div>
          {saveStatus && <div className="mt-3 text-xs text-stone-400">{saveStatus}</div>}
        </aside>

        <main className="flex-1 p-8" style={{ maxWidth: '1400px' }}>
          {view === 'founder' && <FounderView results={results} centers={centers} targets={targets} currentMonth={currentMonth} />}
          {view === 'mainak' && <MainakView results={results} centers={centers} targets={targets} currentMonth={currentMonth} rules={rules} monthlyMrrByPerson={monthlyMrrByPerson} />}
          {view === 'deals' && <DealsView results={results} centers={centers} setEditingDeal={setEditingDeal} setSelectedDealId={setSelectedDealId} selectedDealId={selectedDealId} setDeals={setDeals} />}
          {view === 'approvals' && <ApprovalsView results={results} centers={centers} setDeals={setDeals} />}
          {view === 'rules' && <RulesView rules={rules} setRules={setRules} />}
          {view === 'targets' && <TargetsView targets={targets} setTargets={setTargets} centers={centers} users={users} />}
          {view === 'policy' && <PolicyView rules={rules} />}

          {editingDeal && (
            <DealForm deal={editingDeal} onClose={() => setEditingDeal(null)} onSave={(d) => {
              if (d.id) setDeals(prev => prev.map(x => x.id === d.id ? d : x));
              else setDeals(prev => [...prev, { ...d, id: 'd-' + Date.now() }]);
              setEditingDeal(null);
            }} centers={centers} users={users} rules={rules} />
          )}
        </main>
      </div>
    </div>
  );
}

function FounderView({ results, centers, targets, currentMonth }) {
  const monthResults = results.filter(r => r.deal.startMonth === currentMonth);
  const totalPool = monthResults.reduce((s, r) => s + r.calc.finalPool, 0);
  const totalReleased = monthResults.reduce((s, r) => s + r.calc.released, 0);
  const totalPending = monthResults.reduce((s, r) => s + r.calc.pending, 0);
  const totalNewMrr = monthResults.reduce((s, r) => s + r.calc.mrrAdded, 0);
  const flagged = results.filter(r => r.calc.flags.length > 0 && r.deal.approvalStatus === 'Pending');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Founder Dashboard</h1>
        <p className="text-sm text-stone-500 mt-1">{currentMonth} · Operating overview</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Kpi label="New MRR added" value={fmt(totalNewMrr)} />
        <Kpi label="Incentive pool" value={fmt(totalPool)} sub={`${monthResults.length} deals`} />
        <Kpi label="Released" value={fmt(totalReleased)} tone="green" />
        <Kpi label="Pending (60-day)" value={fmt(totalPending)} tone="amber" />
      </div>

      <Section title="Centers — Target vs Achievement">
        <div className="grid grid-cols-2 gap-4">
          {centers.map(c => {
            const centerDeals = monthResults.filter(r => r.deal.centerId === c.id);
            const centerMrr = centerDeals.reduce((s, r) => s + r.calc.mrrAdded, 0);
            const target = targets[currentMonth]?.[c.id]?.newMrrTarget || 0;
            const achievement = target ? (centerMrr / target * 100) : 0;
            const gap = c.potentialMRR - c.currentMRR;
            return (
              <div key={c.id} className="border border-stone-200 rounded-lg p-4 bg-white">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-medium text-sm">{c.name}</div>
                    <div className="text-xs text-stone-500 mt-0.5">{c.city} · {c.occupancy}% occupied</div>
                  </div>
                  <Badge tone={achievement >= 100 ? 'green' : achievement >= 60 ? 'amber' : 'red'}>{achievement.toFixed(0)}%</Badge>
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  <Row k="Current MRR" v={fmt(c.currentMRR)} />
                  <Row k="Potential MRR" v={fmt(c.potentialMRR)} />
                  <Row k="Gap to potential" v={fmt(gap)} />
                  <Row k={`${currentMonth} new MRR`} v={fmt(centerMrr)} />
                  <Row k="Monthly target" v={fmt(target)} />
                </div>
                <div className="mt-3 h-1.5 bg-stone-100 rounded overflow-hidden">
                  <div className="h-full bg-orange-500" style={{ width: Math.min(100, achievement) + '%' }} />
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      <Section title={`Needs Founder Review (${flagged.length})`}>
        {flagged.length === 0 ? <Empty msg="No deals flagged." /> : (
          <div className="border border-stone-200 rounded-lg bg-white overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 text-xs text-stone-600">
                <tr><th className="text-left p-3">Company</th><th className="text-left p-3">Center</th><th className="text-left p-3">MRR added</th><th className="text-left p-3">Pool</th><th className="text-left p-3">Flags</th></tr>
              </thead>
              <tbody>
                {flagged.map(r => (
                  <tr key={r.deal.id} className="border-t border-stone-100">
                    <td className="p-3">{r.deal.companyName}</td>
                    <td className="p-3 text-stone-600">{centers.find(c => c.id === r.deal.centerId)?.name}</td>
                    <td className="p-3">{fmt(r.calc.mrrAdded)}</td>
                    <td className="p-3 font-medium">{fmt(r.calc.finalPool)}</td>
                    <td className="p-3"><div className="flex flex-wrap gap-1">{r.calc.flags.map((f, i) => <Badge key={i} tone="amber">{f}</Badge>)}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="Clawback Risk">
        {results.filter(r => r.calc.clawbackRisk !== 'Low').length === 0 ? <Empty msg="No risky deals." /> : (
          <div className="border border-stone-200 rounded-lg bg-white overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 text-xs text-stone-600">
                <tr><th className="text-left p-3">Company</th><th className="text-left p-3">Status</th><th className="text-left p-3">Pool</th><th className="text-left p-3">Released</th><th className="text-left p-3">Risk</th></tr>
              </thead>
              <tbody>
                {results.filter(r => r.calc.clawbackRisk !== 'Low').map(r => (
                  <tr key={r.deal.id} className="border-t border-stone-100">
                    <td className="p-3">{r.deal.companyName}</td>
                    <td className="p-3 text-xs text-stone-600">{r.deal.retentionStatus}</td>
                    <td className="p-3">{fmt(r.calc.finalPool)}</td>
                    <td className="p-3">{fmt(r.calc.released)}</td>
                    <td className="p-3"><Badge tone={r.calc.clawbackRisk === 'Triggered' || r.calc.clawbackRisk === 'Full clawback' ? 'red' : 'amber'}>{r.calc.clawbackRisk}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <button onClick={() => downloadCsv(`payout-report-${currentMonth}.csv`, monthResults.map(r => ({
        dealId: r.deal.id, company: r.deal.companyName, center: centers.find(c => c.id === r.deal.centerId)?.name,
        dealType: r.deal.dealType, seats: r.deal.seats, mrrAdded: r.calc.mrrAdded,
        finalPool: r.calc.finalPool, released: r.calc.released, pending: r.calc.pending,
        approvalStatus: r.deal.approvalStatus,
      })))} className="px-4 py-2 bg-stone-900 text-white text-sm rounded hover:bg-stone-800">
        Export {currentMonth} payout CSV
      </button>
    </div>
  );
}

function MainakView({ results, centers, targets, currentMonth, rules, monthlyMrrByPerson }) {
  const myResults = results.filter(r => r.deal.isOwnerId === 'u-mainak' && r.deal.startMonth === currentMonth);
  const myMrr = monthlyMrrByPerson[currentMonth]?.['u-mainak'] || 0;
  const myTarget = targets[currentMonth]?.['u-mainak']?.newMrrTarget || 0;
  const achievement = myTarget ? (myMrr / myTarget * 100) : 0;
  const earnedISTotal = myResults.reduce((s, r) => s + (r.calc.rolePayouts.IS || 0), 0);
  const releasedIS = myResults.reduce((s, r) => {
    const pool = r.calc.finalPool;
    const isShare = r.calc.rolePayouts.IS || 0;
    if (pool === 0) return s;
    return s + Math.round((isShare / pool) * r.calc.released);
  }, 0);
  const pendingIS = earnedISTotal - releasedIS;
  const currentSlab = rules.targetSlabs.find(s => achievement >= s.min && achievement < s.max);
  const nextSlab = rules.targetSlabs.find(s => s.min > (currentSlab?.min ?? 0));
  const mrrToNext = nextSlab && myTarget ? Math.max(0, (nextSlab.min / 100) * myTarget - myMrr) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Mainak — Revenue Owner</h1>
        <p className="text-sm text-stone-500 mt-1">{currentMonth}</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Kpi label="MRR added this month" value={fmt(myMrr)} sub={`Target ${fmt(myTarget)}`} />
        <Kpi label="Target achievement" value={pct(achievement)} tone={achievement >= 100 ? 'green' : achievement >= 60 ? 'amber' : 'red'} />
        <Kpi label="Incentive earned" value={fmt(earnedISTotal)} sub={`${myResults.length} deals`} />
        <Kpi label="Released / Pending" value={fmt(releasedIS)} sub={`Pending ${fmt(pendingIS)}`} tone="green" />
      </div>

      <Section title="Point Value Slab">
        <div className="border border-stone-200 rounded-lg p-5 bg-white">
          <div className="flex items-end justify-between mb-3">
            <div>
              <div className="text-xs text-stone-500">Current point value</div>
              <div className="text-3xl font-semibold">₹{currentSlab?.pointValue || rules.pointValue}<span className="text-base font-normal text-stone-500">/pt</span></div>
            </div>
            {nextSlab && (
              <div className="text-right">
                <div className="text-xs text-stone-500">Next slab at {nextSlab.min}%</div>
                <div className="text-sm">₹{nextSlab.pointValue}/pt — needs <span className="font-medium">{fmt(mrrToNext)}</span> more MRR</div>
              </div>
            )}
          </div>
          <div className="space-y-2">
            {rules.targetSlabs.map((s, i) => {
              const active = currentSlab && s.min === currentSlab.min;
              return (
                <div key={i} className={`flex items-center justify-between text-xs px-3 py-2 rounded ${active ? 'bg-orange-50 border border-orange-200' : 'bg-stone-50'}`}>
                  <span>{s.min}% — {s.max >= 9999 ? '∞' : s.max + '%'}</span>
                  <span className="font-medium">₹{s.pointValue}/pt {active && '← you are here'}</span>
                </div>
              );
            })}
          </div>
        </div>
      </Section>

      <Section title={`My deals (${myResults.length})`}>
        {myResults.length === 0 ? <Empty msg="No deals this month yet." /> : (
          <div className="border border-stone-200 rounded-lg bg-white overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 text-xs text-stone-600">
                <tr><th className="text-left p-3">Company</th><th className="text-left p-3">Type</th><th className="text-left p-3">MRR added</th><th className="text-left p-3">My share</th><th className="text-left p-3">Released</th><th className="text-left p-3">Status</th></tr>
              </thead>
              <tbody>
                {myResults.map(r => {
                  const isShare = r.calc.rolePayouts.IS || 0;
                  const released = r.calc.finalPool > 0 ? Math.round((isShare / r.calc.finalPool) * r.calc.released) : 0;
                  return (
                    <tr key={r.deal.id} className="border-t border-stone-100">
                      <td className="p-3">{r.deal.companyName}</td>
                      <td className="p-3 text-xs text-stone-600">{r.deal.dealType}</td>
                      <td className="p-3">{fmt(r.calc.mrrAdded)}</td>
                      <td className="p-3 font-medium">{fmt(isShare)}</td>
                      <td className="p-3">{fmt(released)}</td>
                      <td className="p-3"><Badge tone={r.deal.approvalStatus === 'Approved' ? 'green' : 'amber'}>{r.deal.approvalStatus}</Badge></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </div>
  );
}

function DealsView({ results, centers, setEditingDeal, setSelectedDealId, selectedDealId, setDeals }) {
  const selected = results.find(r => r.deal.id === selectedDealId);
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Deals</h1>
          <p className="text-sm text-stone-500 mt-1">{results.length} total · enter closures here</p>
        </div>
        <button onClick={() => setEditingDeal({ startMonth: '2026-05', dealType: 'New Membership', lockInTerm: 12, seats: 1, monthlyRevenue: 0, oldMonthlyRevenue: 0, rateType: 'Standard approved', leadSource: 'Direct', retentionStatus: 'Active <60 days', isOwnerId: 'u-mainak', cmOwnerId: 'u-cm-kol', closerOwnerId: 'u-mainak', roleSplitRule: 'IS sourced, CM toured, IS closed', approvalStatus: 'Pending', centerId: 'kol-ex' })}
          className="px-4 py-2 bg-orange-600 text-white text-sm rounded hover:bg-orange-700">+ New deal</button>
      </div>

      <div className="border border-stone-200 rounded-lg bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-xs text-stone-600">
            <tr><th className="text-left p-3">Company</th><th className="text-left p-3">Center</th><th className="text-left p-3">Type</th><th className="text-left p-3">Seats</th><th className="text-left p-3">MRR added</th><th className="text-left p-3">Pool</th><th className="text-left p-3">Released</th><th className="text-left p-3">Status</th><th className="text-left p-3"></th></tr>
          </thead>
          <tbody>
            {results.map(r => (
              <tr key={r.deal.id} className={`border-t border-stone-100 ${selectedDealId === r.deal.id ? 'bg-orange-50' : 'hover:bg-stone-50'}`}>
                <td className="p-3">{r.deal.companyName}</td>
                <td className="p-3 text-xs text-stone-600">{centers.find(c => c.id === r.deal.centerId)?.name}</td>
                <td className="p-3 text-xs text-stone-600">{r.deal.dealType}</td>
                <td className="p-3">{r.deal.seats}</td>
                <td className="p-3">{fmt(r.calc.mrrAdded)}</td>
                <td className="p-3 font-medium">{fmt(r.calc.finalPool)}</td>
                <td className="p-3">{fmt(r.calc.released)}</td>
                <td className="p-3"><Badge tone={r.deal.approvalStatus === 'Approved' ? 'green' : 'amber'}>{r.deal.approvalStatus}</Badge></td>
                <td className="p-3 text-xs">
                  <button onClick={() => setSelectedDealId(r.deal.id)} className="text-orange-700 hover:underline mr-2">View</button>
                  <button onClick={() => setEditingDeal(r.deal)} className="text-stone-600 hover:underline mr-2">Edit</button>
                  <button onClick={() => { if (confirm('Delete deal?')) setDeals(prev => prev.filter(d => d.id !== r.deal.id)); }} className="text-red-600 hover:underline">×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && <CalculationBreakdown result={selected} centers={centers} onClose={() => setSelectedDealId(null)} />}
    </div>
  );
}

function CalculationBreakdown({ result, centers, onClose }) {
  const { deal, calc } = result;
  return (
    <div className="border border-orange-200 rounded-lg bg-white p-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold">{deal.companyName}</h3>
          <p className="text-sm text-stone-500">{deal.dealType} · {centers.find(c => c.id === deal.centerId)?.name}</p>
        </div>
        <button onClick={onClose} className="text-stone-400 hover:text-stone-600">×</button>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div>
          <h4 className="text-xs font-medium text-stone-500 uppercase tracking-wide mb-2">Calculation</h4>
          <div className="space-y-1.5 text-sm">
            <Row k="MRR added" v={fmt(calc.mrrAdded)} />
            <Row k="Effective lock-in" v={`${calc.effLockIn} months`} />
            <Row k="Base amount" v={fmt(calc.baseAmount)} />
            <Row k="Revenue Quality" v={`${calc.revQ.toFixed(2)}×`} />
            <Row k="Collection" v={`${calc.collMult.toFixed(2)}×`} />
            <Row k="Retention" v={`${calc.retMult.toFixed(2)}×`} />
            <Row k="Occupancy" v={`${calc.occMult.toFixed(2)}×`} />
            <Row k="Combined (uncapped)" v={`${calc.uncapped.toFixed(2)}×`} />
            <Row k="Combined (capped)" v={`${calc.combined.toFixed(2)}×`} tone="orange" />
            <div className="pt-2 mt-2 border-t border-stone-100">
              <Row k="Final pool" v={fmt(calc.finalPool)} bold />
              <Row k="Released now" v={fmt(calc.released)} tone="green" />
              <Row k="Pending day-60" v={fmt(calc.pending)} tone="amber" />
            </div>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-medium text-stone-500 uppercase tracking-wide mb-2">Role Split</h4>
          <div className="space-y-1.5 text-sm">
            {Object.entries(calc.rolePayouts).map(([role, amt]) => <Row key={role} k={role} v={fmt(amt)} />)}
          </div>
          <h4 className="text-xs font-medium text-stone-500 uppercase tracking-wide mb-2 mt-4">Flags</h4>
          {calc.flags.length === 0 ? <div className="text-xs text-stone-500">None</div> : (
            <div className="flex flex-wrap gap-1">{calc.flags.map((f, i) => <Badge key={i} tone="amber">{f}</Badge>)}</div>
          )}
          <div className="mt-3"><Row k="Clawback risk" v={calc.clawbackRisk} tone={calc.clawbackRisk === 'Low' ? 'green' : 'amber'} /></div>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-stone-100">
        <h4 className="text-xs font-medium text-stone-500 uppercase tracking-wide mb-2">Plain English</h4>
        <p className="text-sm text-stone-700 leading-relaxed">{calc.explanation}</p>
      </div>
    </div>
  );
}

function ApprovalsView({ results, centers, setDeals }) {
  const pending = results.filter(r => r.deal.approvalStatus === 'Pending');
  const flagged = pending.filter(r => r.calc.flags.length > 0);
  const clean = pending.filter(r => r.calc.flags.length === 0);
  const updateStatus = (id, status) => setDeals(prev => prev.map(d => d.id === id ? { ...d, approvalStatus: status } : d));

  const renderRow = (r) => (
    <tr key={r.deal.id} className="border-t border-stone-100">
      <td className="p-3">{r.deal.companyName}</td>
      <td className="p-3 text-xs text-stone-600">{centers.find(c => c.id === r.deal.centerId)?.name}</td>
      <td className="p-3">{fmt(r.calc.mrrAdded)}</td>
      <td className="p-3 font-medium">{fmt(r.calc.finalPool)}</td>
      <td className="p-3"><div className="flex flex-wrap gap-1">{r.calc.flags.map((f, i) => <Badge key={i} tone="amber">{f}</Badge>)}</div></td>
      <td className="p-3 text-xs space-x-1">
        <button onClick={() => updateStatus(r.deal.id, 'Approved')} className="px-2 py-1 bg-green-600 text-white rounded">Approve</button>
        <button onClick={() => updateStatus(r.deal.id, 'Rejected')} className="px-2 py-1 bg-red-600 text-white rounded">Reject</button>
      </td>
    </tr>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Approval Queue</h1>
        <p className="text-sm text-stone-500 mt-1">Sanity check — review flagged deals first. Clean deals can be batch-approved.</p>
      </div>

      <Section title={`Flagged — needs review (${flagged.length})`}>
        {flagged.length === 0 ? <Empty msg="Nothing flagged. ✓" /> : (
          <div className="border border-amber-200 rounded-lg bg-white overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-amber-50 text-xs text-stone-700"><tr><th className="text-left p-3">Company</th><th className="text-left p-3">Center</th><th className="text-left p-3">MRR added</th><th className="text-left p-3">Pool</th><th className="text-left p-3">Flags</th><th className="text-left p-3">Action</th></tr></thead>
              <tbody>{flagged.map(renderRow)}</tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title={`Clean — auto-eligible (${clean.length})`}>
        {clean.length === 0 ? <Empty msg="No clean pending deals." /> : (
          <>
            <button onClick={() => clean.forEach(r => updateStatus(r.deal.id, 'Approved'))}
              className="mb-3 px-4 py-2 bg-stone-900 text-white text-sm rounded hover:bg-stone-800">
              Batch approve all clean ({clean.length})
            </button>
            <div className="border border-stone-200 rounded-lg bg-white overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-stone-50 text-xs text-stone-600"><tr><th className="text-left p-3">Company</th><th className="text-left p-3">Center</th><th className="text-left p-3">MRR added</th><th className="text-left p-3">Pool</th><th className="text-left p-3"></th><th className="text-left p-3">Action</th></tr></thead>
                <tbody>{clean.map(renderRow)}</tbody>
              </table>
            </div>
          </>
        )}
      </Section>
    </div>
  );
}

function RulesView({ rules, setRules }) {
  const update = (path, value) => {
    setRules(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      const keys = path.split('.');
      let obj = next;
      for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
      obj[keys[keys.length - 1]] = value;
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Rules Engine</h1>
        <p className="text-sm text-stone-500 mt-1">Auto-saves on every change.</p>
      </div>

      <Section title="Formula mode">
        <div className="border border-stone-200 rounded-lg p-4 bg-white">
          <div className="flex gap-2">
            <button onClick={() => update('formulaMode', 'seat')}
              className={`px-4 py-2 text-sm rounded ${rules.formulaMode === 'seat' ? 'bg-orange-600 text-white' : 'bg-stone-100 text-stone-700'}`}>
              Seat-based
            </button>
            <button onClick={() => update('formulaMode', 'mrr')}
              className={`px-4 py-2 text-sm rounded ${rules.formulaMode === 'mrr' ? 'bg-orange-600 text-white' : 'bg-stone-100 text-stone-700'}`}>
              % of MRR added
            </button>
          </div>
          <p className="text-xs text-stone-500 mt-2">Active: <strong>{rules.formulaMode === 'seat' ? 'Seat-based' : 'MRR %'}</strong></p>
        </div>
      </Section>

      <Section title="Multiplier cap">
        <div className="border border-stone-200 rounded-lg p-4 bg-white grid grid-cols-2 gap-4">
          <NumField label="Min" value={rules.capMultiplierMin} onChange={v => update('capMultiplierMin', v)} step={0.05} />
          <NumField label="Max" value={rules.capMultiplierMax} onChange={v => update('capMultiplierMax', v)} step={0.05} />
        </div>
      </Section>

      <Section title="Target achievement → Point value (₹)">
        <div className="border border-stone-200 rounded-lg p-4 bg-white">
          {rules.targetSlabs.map((s, i) => (
            <div key={i} className="flex items-center gap-3 mb-2">
              <span className="text-xs w-24">{s.min}% — {s.max >= 9999 ? '∞' : s.max + '%'}</span>
              <input type="number" value={s.pointValue} onChange={e => {
                const slabs = [...rules.targetSlabs];
                slabs[i].pointValue = +e.target.value;
                update('targetSlabs', slabs);
              }} className="border border-stone-300 rounded px-2 py-1 text-sm w-24" />
              <span className="text-xs text-stone-500">per point</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Seat-mode: points per seat by deal type & lock-in">
        <div className="border border-stone-200 rounded-lg p-4 bg-white overflow-x-auto">
          <table className="text-sm">
            <thead><tr className="text-xs text-stone-500"><th className="text-left p-1 pr-4">Deal type</th>{[24,18,12,9,6,3,0].map(t => <th key={t} className="p-1 pr-2">{t || 'NL'}mo</th>)}</tr></thead>
            <tbody>
              {Object.keys(rules.dealTypePoints).map(dt => (
                <tr key={dt}>
                  <td className="p-1 pr-4 text-sm">{dt}</td>
                  {[24,18,12,9,6,3,0].map(t => (
                    <td key={t} className="p-1 pr-2">
                      <input type="number" step="0.1" value={rules.dealTypePoints[dt][t]} onChange={e => {
                        const next = { ...rules.dealTypePoints };
                        next[dt] = { ...next[dt], [t]: +e.target.value };
                        update('dealTypePoints', next);
                      }} className="w-16 border border-stone-300 rounded px-1 py-0.5 text-xs" />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="MRR-mode: % of MRR by deal type">
        <div className="border border-stone-200 rounded-lg p-4 bg-white grid grid-cols-3 gap-3">
          {Object.entries(rules.dealTypePercent).map(([dt, p]) => (
            <div key={dt}>
              <label className="text-xs text-stone-500 block">{dt}</label>
              <div className="flex items-center gap-1">
                <input type="number" step="0.005" value={p} onChange={e => update(`dealTypePercent.${dt}`, +e.target.value)}
                  className="w-20 border border-stone-300 rounded px-2 py-1 text-sm" />
                <span className="text-xs text-stone-500">({(p*100).toFixed(1)}%)</span>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="MRR-mode: lock-in multiplier">
        <div className="border border-stone-200 rounded-lg p-4 bg-white grid grid-cols-7 gap-3">
          {[24,18,12,9,6,3,0].map(t => (
            <div key={t}>
              <label className="text-xs text-stone-500 block">{t || 'No lock'}mo</label>
              <input type="number" step="0.05" value={rules.lockInMultiplier[t]} onChange={e => update(`lockInMultiplier.${t}`, +e.target.value)}
                className="w-full border border-stone-300 rounded px-2 py-1 text-sm" />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Revenue quality multipliers"><MultiplierEditor obj={rules.revenueQualityMultipliers} onChange={v => update('revenueQualityMultipliers', v)} /></Section>
      <Section title="Collection multipliers"><MultiplierEditor obj={rules.collectionMultipliers} onChange={v => update('collectionMultipliers', v)} /></Section>
      <Section title="Retention multipliers"><MultiplierEditor obj={rules.retentionMultipliers} onChange={v => update('retentionMultipliers', v)} /></Section>

      <Section title="Role splits (read-only preview)">
        <div className="border border-stone-200 rounded-lg p-4 bg-white space-y-3">
          {Object.entries(rules.roleSplits).map(([rule, split]) => (
            <div key={rule} className="border border-stone-100 rounded p-3">
              <div className="text-xs font-medium mb-2">{rule}</div>
              <div className="flex flex-wrap gap-2 text-xs">
                {Object.entries(split).map(([role, p]) => (
                  <span key={role} className="bg-stone-100 px-2 py-1 rounded">{role}: <strong>{(p*100).toFixed(0)}%</strong></span>
                ))}
                <span className="text-stone-400 self-center">Total: {(Object.values(split).reduce((a,b)=>a+b,0)*100).toFixed(0)}%</span>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Special multipliers">
        <div className="border border-stone-200 rounded-lg p-4 bg-white grid grid-cols-2 gap-4">
          <NumField label="Broker reduction" value={rules.brokerReduction} onChange={v => update('brokerReduction', v)} step={0.05} />
          <NumField label="Founder execution multiplier" value={rules.founderExecutionMultiplier} onChange={v => update('founderExecutionMultiplier', v)} step={0.05} />
          <NumField label="Released tranche %" value={rules.releasedTranchePct} onChange={v => update('releasedTranchePct', v)} step={0.05} />
          <NumField label="Retention days" value={rules.retentionDays} onChange={v => update('retentionDays', v)} step={1} />
        </div>
      </Section>

      <button onClick={() => { if (confirm('Reset to default rules?')) setRules(DEFAULT_RULES); }}
        className="px-4 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700">Reset to defaults</button>
    </div>
  );
}

function MultiplierEditor({ obj, onChange }) {
  return (
    <div className="border border-stone-200 rounded-lg p-4 bg-white grid grid-cols-2 gap-3">
      {Object.entries(obj).map(([k, v]) => (
        <div key={k} className="flex items-center gap-2">
          <label className="text-xs text-stone-600 flex-1">{k}</label>
          <input type="number" step="0.05" value={v} onChange={e => onChange({ ...obj, [k]: +e.target.value })}
            className="w-20 border border-stone-300 rounded px-2 py-1 text-sm" />
        </div>
      ))}
    </div>
  );
}

function TargetsView({ targets, setTargets, centers, users }) {
  const [month, setMonth] = useState('2026-05');
  const monthTargets = targets[month] || {};
  const update = (id, field, value) => {
    setTargets(prev => ({ ...prev, [month]: { ...(prev[month] || {}), [id]: { ...(prev[month]?.[id] || {}), [field]: value } } }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Targets</h1>
        <p className="text-sm text-stone-500 mt-1">Monthly MRR targets by center and person.</p>
      </div>

      <select value={month} onChange={e => setMonth(e.target.value)} className="border border-stone-300 rounded px-3 py-2 text-sm">
        <option value="2026-04">April 2026</option>
        <option value="2026-05">May 2026</option>
        <option value="2026-06">June 2026</option>
      </select>

      <Section title="Center targets">
        <div className="border border-stone-200 rounded-lg bg-white">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-xs text-stone-600"><tr><th className="text-left p-3">Center</th><th className="text-left p-3">New MRR target</th></tr></thead>
            <tbody>
              {centers.map(c => (
                <tr key={c.id} className="border-t border-stone-100">
                  <td className="p-3">{c.name}</td>
                  <td className="p-3"><input type="number" value={monthTargets[c.id]?.newMrrTarget || 0} onChange={e => update(c.id, 'newMrrTarget', +e.target.value)} className="border border-stone-300 rounded px-2 py-1 w-32 text-sm" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Person targets">
        <div className="border border-stone-200 rounded-lg bg-white">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-xs text-stone-600"><tr><th className="text-left p-3">Person</th><th className="text-left p-3">New MRR target</th><th className="text-left p-3">Tour target</th></tr></thead>
            <tbody>
              {users.filter(u => u.role === 'Inside Sales' || u.role === 'Community Manager').map(u => (
                <tr key={u.id} className="border-t border-stone-100">
                  <td className="p-3">{u.name} <span className="text-xs text-stone-500">({u.role})</span></td>
                  <td className="p-3"><input type="number" value={monthTargets[u.id]?.newMrrTarget || 0} onChange={e => update(u.id, 'newMrrTarget', +e.target.value)} className="border border-stone-300 rounded px-2 py-1 w-32 text-sm" /></td>
                  <td className="p-3"><input type="number" value={monthTargets[u.id]?.tourTarget || 0} onChange={e => update(u.id, 'tourTarget', +e.target.value)} className="border border-stone-300 rounded px-2 py-1 w-24 text-sm" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}

function PolicyView({ rules }) {
  const policy = generatePolicy(rules);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Incentive Policy (auto-generated)</h1>
        <p className="text-sm text-stone-500 mt-1">Generated from active rules.</p>
      </div>
      <div className="flex gap-2">
        <button onClick={() => navigator.clipboard.writeText(policy)} className="px-4 py-2 bg-stone-900 text-white text-sm rounded">Copy to clipboard</button>
        <button onClick={() => {
          const blob = new Blob([policy], { type: 'text/plain' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = url; a.download = 'away-incentive-policy.txt'; a.click();
        }} className="px-4 py-2 bg-stone-100 text-stone-800 text-sm rounded border border-stone-200">Download .txt</button>
      </div>
      <pre className="border border-stone-200 rounded-lg bg-white p-6 text-sm whitespace-pre-wrap" style={{ fontFamily: 'ui-monospace, monospace' }}>{policy}</pre>
    </div>
  );
}

function generatePolicy(rules) {
  const slabs = rules.targetSlabs.map(s => `  • ${s.min}%–${s.max >= 9999 ? '∞' : s.max + '%'} → ₹${s.pointValue}/point`).join('\n');
  return `away.center INCENTIVE POLICY
Generated from active ruleset.

═══════════════════════════════════════════
1. ELIGIBILITY
═══════════════════════════════════════════
All active employees in roles: Inside Sales, Community Manager, Marketing.
Founder-sourced/closed deals pay execution-only incentive (×${rules.founderExecutionMultiplier}).
Broker deals pay reduced incentive (×${rules.brokerReduction}).

═══════════════════════════════════════════
2. WHAT QUALIFIES
═══════════════════════════════════════════
✓ Closed deal with agreement signed, first invoice paid, security deposit paid
✓ Real CRM entry exists
✗ Verbal commitments — no incentive
✗ Refunded or fraudulent deals — clawback

═══════════════════════════════════════════
3. CALCULATION
═══════════════════════════════════════════
Active formula: ${rules.formulaMode === 'seat' ? 'Seat-based' : '% of MRR'}

${rules.formulaMode === 'seat'
  ? `Base = (points per seat for deal type & lock-in) × seats × point value
Point value depends on monthly target achievement:
${slabs}`
  : `Base = MRR added × deal type % × lock-in multiplier
Deal type %: ${Object.entries(rules.dealTypePercent).map(([k,v]) => `${k} ${(v*100).toFixed(1)}%`).join(', ')}
Lock-in multipliers: ${Object.entries(rules.lockInMultiplier).map(([k,v]) => `${k}mo ${v}x`).join(', ')}`}

═══════════════════════════════════════════
4. MULTIPLIERS (combined, capped ${rules.capMultiplierMin}x — ${rules.capMultiplierMax}x)
═══════════════════════════════════════════
Revenue Quality: ${Object.entries(rules.revenueQualityMultipliers).map(([k,v]) => `${k} ${v}x`).join(' · ')}
Collection: ${Object.entries(rules.collectionMultipliers).map(([k,v]) => `${k} ${v}x`).join(' · ')}
Retention: ${Object.entries(rules.retentionMultipliers).map(([k,v]) => `${k} ${v}x`).join(' · ')}
Center occupancy ramp: rewards early-stage centers more.

═══════════════════════════════════════════
5. ROLE ATTRIBUTION
═══════════════════════════════════════════
${Object.entries(rules.roleSplits).map(([rule, split]) =>
  `• ${rule}: ${Object.entries(split).map(([r, p]) => `${r} ${(p*100).toFixed(0)}%`).join(', ')}`
).join('\n')}

═══════════════════════════════════════════
6. PAYOUT RELEASE
═══════════════════════════════════════════
${(rules.releasedTranchePct*100).toFixed(0)}% on first invoice + security deposit collected.
${(100 - rules.releasedTranchePct*100).toFixed(0)}% after ${rules.retentionDays} active days.
Cancellation/default before ${rules.retentionDays} days → second tranche cancelled.
Fraud/fake closure → full clawback.

═══════════════════════════════════════════
7. SANITY CHECK / APPROVAL
═══════════════════════════════════════════
Auto-approved: deals with no flags.
Founder review required for:
  • MRR ≥ ₹${rules.flagThresholds.highMrrAmount.toLocaleString('en-IN')}
  • Broker involved
  • Founder sourced/closed
  • Heavily discounted or strategic exception
  • Exit clause shorter than headline lock-in

═══════════════════════════════════════════
8. FOUNDER OVERRIDE
═══════════════════════════════════════════
Founder can approve, reject, override, reverse, or claw back any payout.
All overrides are logged.
`;
}

function DealForm({ deal, onClose, onSave, centers, users, rules }) {
  const [d, setD] = useState(deal);
  const set = (k, v) => setD(prev => ({ ...prev, [k]: v }));
  const center = centers.find(c => c.id === d.centerId);
  const calc = useMemo(() => {
    if (!d.centerId || !d.dealType) return null;
    return calculateIncentive(d, rules, center, { newMrrTarget: 100000 }, d.monthlyRevenue - d.oldMonthlyRevenue);
  }, [d, rules, center]);

  return (
    <div className="fixed inset-0 bg-stone-900/40 flex items-start justify-center p-6 z-50 overflow-y-auto">
      <div className="bg-white rounded-lg w-full max-w-4xl my-8 shadow-xl">
        <div className="p-5 border-b border-stone-200 flex justify-between items-center">
          <h2 className="text-lg font-semibold">{d.id ? 'Edit Deal' : 'New Deal'}</h2>
          <button onClick={onClose} className="text-stone-400 hover:text-stone-600 text-xl">×</button>
        </div>
        <div className="p-5 grid grid-cols-2 gap-4">
          <Field label="Company name"><input value={d.companyName || ''} onChange={e => set('companyName', e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm" /></Field>
          <Field label="Start month"><input type="month" value={d.startMonth} onChange={e => set('startMonth', e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm" /></Field>
          <Field label="Center">
            <select value={d.centerId || ''} onChange={e => set('centerId', e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm">
              {centers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Deal type">
            <select value={d.dealType} onChange={e => set('dealType', e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm">
              {Object.keys(rules.dealTypePoints).map(t => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Lock-in (months)">
            <select value={d.lockInTerm} onChange={e => set('lockInTerm', +e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm">
              {[24,18,12,9,6,3,0].map(t => <option key={t} value={t}>{t || 'No lock-in'}</option>)}
            </select>
          </Field>
          <Field label="Exit clause (mo, optional)">
            <input type="number" value={d.exitClauseMonths ?? ''} onChange={e => set('exitClauseMonths', e.target.value === '' ? null : +e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm" placeholder="e.g. 1" />
          </Field>
          <Field label="Seats"><input type="number" value={d.seats} onChange={e => set('seats', +e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm" /></Field>
          <Field label="Security deposit"><input type="number" value={d.securityDeposit || 0} onChange={e => set('securityDeposit', +e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm" /></Field>
          <Field label="New monthly revenue (MRR)"><input type="number" value={d.monthlyRevenue} onChange={e => set('monthlyRevenue', +e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm" /></Field>
          <Field label="Old MRR (upsell, else 0)"><input type="number" value={d.oldMonthlyRevenue} onChange={e => set('oldMonthlyRevenue', +e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm" /></Field>
          <Field label="Rate type">
            <select value={d.rateType} onChange={e => set('rateType', e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm">
              {Object.keys(rules.revenueQualityMultipliers).map(k => <option key={k}>{k}</option>)}
            </select>
          </Field>
          <Field label="Lead source">
            <select value={d.leadSource} onChange={e => set('leadSource', e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm">
              {['Direct','Meta','Google Ads','Walk-in','Referral','Broker','Aggregator','Existing member','Outbound','Event','Founder sourced','Other'].map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="IS owner">
            <select value={d.isOwnerId} onChange={e => set('isOwnerId', e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm">
              {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </Field>
          <Field label="CM owner">
            <select value={d.cmOwnerId} onChange={e => set('cmOwnerId', e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm">
              {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </Field>
          <Field label="Closer">
            <select value={d.closerOwnerId} onChange={e => set('closerOwnerId', e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm">
              {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </Field>
          <Field label="Role split rule">
            <select value={d.roleSplitRule} onChange={e => set('roleSplitRule', e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm">
              {Object.keys(rules.roleSplits).map(k => <option key={k}>{k}</option>)}
            </select>
          </Field>
          <Field label="Retention status">
            <select value={d.retentionStatus} onChange={e => set('retentionStatus', e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm">
              {Object.keys(rules.retentionMultipliers).map(k => <option key={k}>{k}</option>)}
            </select>
          </Field>
          <div className="col-span-2 grid grid-cols-3 gap-2 pt-2">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!d.agreementSigned} onChange={e => set('agreementSigned', e.target.checked)} /> Agreement signed</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!d.firstInvoicePaid} onChange={e => set('firstInvoicePaid', e.target.checked)} /> First invoice paid</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!d.sdPaid} onChange={e => set('sdPaid', e.target.checked)} /> SD paid</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!d.brokerInvolved} onChange={e => set('brokerInvolved', e.target.checked)} /> Broker involved</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!d.founderSourced} onChange={e => set('founderSourced', e.target.checked)} /> Founder sourced</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!d.founderClosed} onChange={e => set('founderClosed', e.target.checked)} /> Founder closed</label>
          </div>
          <Field label="Notes" full><textarea value={d.notes || ''} onChange={e => set('notes', e.target.value)} rows={2} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm" /></Field>

          {calc && (
            <div className="col-span-2 bg-orange-50 border border-orange-200 rounded p-4 mt-2">
              <div className="text-xs font-medium text-orange-900 mb-2">LIVE CALCULATION PREVIEW</div>
              <div className="grid grid-cols-4 gap-3 text-sm">
                <Row k="MRR added" v={fmt(calc.mrrAdded)} />
                <Row k="Final pool" v={fmt(calc.finalPool)} bold />
                <Row k="Released" v={fmt(calc.released)} tone="green" />
                <Row k="Pending" v={fmt(calc.pending)} tone="amber" />
              </div>
              {calc.flags.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{calc.flags.map((f,i) => <Badge key={i} tone="amber">{f}</Badge>)}</div>}
            </div>
          )}
        </div>
        <div className="p-5 border-t border-stone-200 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 text-sm border border-stone-300 rounded">Cancel</button>
          <button onClick={() => onSave(d)} className="px-4 py-2 bg-orange-600 text-white text-sm rounded hover:bg-orange-700">Save deal</button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return <section><h2 className="text-sm font-medium text-stone-700 mb-3 tracking-tight">{title}</h2>{children}</section>;
}
function Kpi({ label, value, sub, tone }) {
  const toneClass = tone === 'green' ? 'text-green-700' : tone === 'amber' ? 'text-amber-700' : tone === 'red' ? 'text-red-700' : 'text-stone-900';
  return (
    <div className="border border-stone-200 rounded-lg p-4 bg-white">
      <div className="text-xs text-stone-500 uppercase tracking-wide">{label}</div>
      <div className={`text-2xl font-semibold mt-1 ${toneClass}`}>{value}</div>
      {sub && <div className="text-xs text-stone-500 mt-1">{sub}</div>}
    </div>
  );
}
function Badge({ children, tone }) {
  const cls = tone === 'green' ? 'bg-green-100 text-green-800' : tone === 'amber' ? 'bg-amber-100 text-amber-800' : tone === 'red' ? 'bg-red-100 text-red-800' : 'bg-stone-100 text-stone-700';
  return <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${cls}`}>{children}</span>;
}
function Row({ k, v, tone, bold }) {
  const toneClass = tone === 'green' ? 'text-green-700' : tone === 'amber' ? 'text-amber-700' : tone === 'orange' ? 'text-orange-700' : 'text-stone-900';
  return <div className="flex justify-between text-sm"><span className="text-stone-500">{k}</span><span className={`${toneClass} ${bold ? 'font-semibold' : ''}`}>{v}</span></div>;
}
function Empty({ msg }) { return <div className="text-sm text-stone-500 italic py-4">{msg}</div>; }
function Field({ label, children, full }) {
  return <div className={full ? 'col-span-2' : ''}><label className="text-xs text-stone-600 block mb-1">{label}</label>{children}</div>;
}
function NumField({ label, value, onChange, step }) {
  return <div><label className="text-xs text-stone-600 block mb-1">{label}</label><input type="number" step={step} value={value} onChange={e => onChange(+e.target.value)} className="w-full border border-stone-300 rounded px-2 py-1.5 text-sm" /></div>;
}
