'use client';

import { useState } from 'react';
import { Settings, LogOut, UserCheck, ShieldCheck, Mail, Building2, Save, CheckCircle2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAuth, useBusiness } from '@/components/AuthContext';

export default function SettingsPage() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { businessProfile, updateBusinessProfile } = useBusiness();

  const [isEditing, setIsEditing] = useState(false);
  const [formBusinessName, setFormBusinessName] = useState(businessProfile.businessName);
  const [formCategory, setFormCategory] = useState<'retail' | 'd2c' | 'msme_manufacturing' | 'msme_services'>(businessProfile.category);
  const [formTurnover, setFormTurnover] = useState(String(businessProfile.monthlyTurnover));
  const [formCash, setFormCash] = useState(String(businessProfile.initialCash));
  const [formOpex, setFormOpex] = useState(String(businessProfile.monthlyOpex));
  const [formOwner, setFormOwner] = useState(businessProfile.ownerName || user?.name || 'Business Owner');
  const [savedMsg, setSavedMsg] = useState('');

  const userEmail = user?.email ?? 'merchant@merchantos.in';
  const businessName = businessProfile.businessName;
  const category = businessProfile.category.replace('_', ' ').toUpperCase();
  const ownerName = businessProfile.ownerName || user?.name || formOwner;

  const startEdit = () => {
    setFormBusinessName(businessProfile.businessName);
    setFormCategory(businessProfile.category);
    setFormTurnover(String(businessProfile.monthlyTurnover));
    setFormCash(String(businessProfile.initialCash));
    setFormOpex(String(businessProfile.monthlyOpex));
    setFormOwner(businessProfile.ownerName || 'Business Owner');
    setIsEditing(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateBusinessProfile({
      businessName: formBusinessName.trim() || 'My Business',
      category: formCategory,
      monthlyTurnover: Number(formTurnover) || 450000,
      initialCash: Number(formCash) || 245000,
      monthlyOpex: Number(formOpex) || 89000,
      ownerName: formOwner.trim() || 'Business Owner',
    });
    setSavedMsg('Business profile saved successfully!');
    setIsEditing(false);
    setTimeout(() => setSavedMsg(''), 2500);
  };

  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E8E5DD]">
        <div>
          <div className="text-[11px] uppercase font-numeral tracking-[0.2em] text-[#059669] font-bold mb-1">
            System &amp; Security Boundary
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B2A20] flex items-center gap-3">
            <Settings className="w-6 h-6 text-[#059669]" />
            Settings
          </h1>
          <p className="text-xs text-[#6B7280] mt-1">
            Manage business configuration, firm details, and digital twin parameters.
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="px-4 py-2 rounded-xl bg-white hover:bg-[#FEF2F2] border border-[#DCD8CD] hover:border-[#FECACA] text-[#6B7280] hover:text-[#DC2626] font-bold text-xs flex items-center gap-1.5 transition-all self-start sm:self-auto font-numeral shadow-2xs cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>

      {savedMsg && (
        <div className="p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-2xl text-xs font-numeral font-bold text-[#047857] flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-[#059669]" />
          {savedMsg}
        </div>
      )}

      {/* Boundary Notice */}
      <div className="p-5 rounded-2xl bg-white border border-[#E8E5DD] shadow-2xs space-y-2">
        <div className="flex items-center gap-2 text-[10px] font-numeral font-bold text-[#059669] uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" /> Financial Intelligence Sandbox Boundary
        </div>
        <p className="text-xs text-[#4B5563] leading-relaxed">
          &ldquo;MerchantOS operates on deterministic financial twin simulations. All figures and projections are computed strictly from imported ledgers, on-device OCR receipts, and calibrated baseline models without exposing raw banking credentials.&rdquo;
        </p>
      </div>

      {/* Business Profile Panel */}
      <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-[#E8E5DD] pb-3">
          <h2 className="text-xs font-numeral uppercase tracking-widest text-[#0B2A20] font-bold flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#059669]" />
            Business &amp; Firm Information
          </h2>
          <button
            onClick={() => {
              if (isEditing) {
                setIsEditing(false);
              } else {
                startEdit();
              }
            }}
            className="text-xs font-bold text-[#059669] hover:text-[#047857] flex items-center gap-1 font-numeral transition-colors cursor-pointer"
          >
            {isEditing ? 'Cancel Edit' : 'Edit Firm Details'}
          </button>
        </div>

        {isEditing ? (
          <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold text-[#4B5563] mb-1.5">Business / Firm Name</label>
                <input
                  type="text"
                  value={formBusinessName}
                  onChange={(e) => setFormBusinessName(e.target.value)}
                  placeholder="e.g. Ramesh Enterprises"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-bold"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-[#4B5563] mb-1.5">Owner / Representative Name</label>
                <input
                  type="text"
                  value={formOwner}
                  onChange={(e) => setFormOwner(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-bold text-[#4B5563] mb-1.5">Industry Category</label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as 'retail' | 'd2c' | 'msme_manufacturing' | 'msme_services')}
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-medium"
                >
                  <option value="retail">Retail / Kirana / General Store</option>
                  <option value="d2c">D2C / E-Commerce Brand</option>
                  <option value="msme_manufacturing">MSME Manufacturing / Distribution</option>
                  <option value="msme_services">MSME Professional Services</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#4B5563] mb-1.5">Estimated Monthly Turnover (₹)</label>
                <input
                  type="number"
                  value={formTurnover}
                  onChange={(e) => setFormTurnover(e.target.value)}
                  placeholder="e.g. 450000"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-numeral font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-[#4B5563] mb-1.5">Initial Cash Balance (₹)</label>
                <input
                  type="number"
                  value={formCash}
                  onChange={(e) => setFormCash(e.target.value)}
                  placeholder="e.g. 245000"
                  className="w-full bg-[#FAFAF7] border border-[#DCD8CD] focus:border-[#059669] rounded-xl px-3.5 py-2.5 text-[#0B2A20] font-numeral font-bold"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-4 py-2.5 rounded-xl bg-[#F3F3ED] hover:bg-[#E8E5DD] text-[#4B5563] font-bold font-numeral cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0B2A20] hover:bg-[#0F3327] text-[#FAFAF7] font-bold font-numeral flex items-center gap-1.5 shadow-md active:scale-[0.98] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-[#10B981]" /> Save Changes
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-numeral">
            <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <div className="text-[10px] text-[#6B7280] uppercase">Business Entity</div>
              <div className="text-[#0B2A20] font-sans font-bold mt-1 text-sm">{businessName}</div>
            </div>
            <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <div className="text-[10px] text-[#6B7280] uppercase">Industry Taxonomy</div>
              <div className="text-[#0B2A20] font-sans font-bold mt-1 text-sm">{category}</div>
            </div>
            <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD]">
              <div className="text-[10px] text-[#6B7280] uppercase">Calibrated Cash Balance</div>
              <div className="text-[#047857] font-bold mt-1 text-sm">
                ₹{Number(businessProfile.initialCash || 245000).toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RBAC & Auth Session */}
      <div className="p-6 sm:p-7 rounded-2xl bg-white border border-[#E8E5DD] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-[#E8E5DD] pb-3">
          <span className="text-xs font-numeral uppercase tracking-widest text-[#0B2A20] font-bold">
            Role-Based Access Control (RBAC) &amp; Session
          </span>
          <span className="text-xs text-[#6B7280] font-numeral">1 Verified Principal</span>
        </div>

        <div className="p-4 rounded-xl bg-[#FAFAF7] border border-[#E8E5DD] flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-3 font-numeral">
          <div>
            <div className="font-bold text-[#0B2A20] flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-[#059669] shrink-0" />
              <span>{ownerName} (Owner)</span>
            </div>
            <div className="text-[#6B7280] text-[11px] mt-1 font-numeral flex items-center gap-1">
              <Mail className="w-3 h-3 text-[#059669]" /> Auth Email: {userEmail}
            </div>
          </div>
          <span className="text-[10px] bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] px-3 py-1 rounded-full font-bold uppercase self-start sm:self-auto shrink-0 font-numeral">
            Owner Role (Verified)
          </span>
        </div>
      </div>
    </div>
  );
}
