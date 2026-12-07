import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { Account, INDUSTRIES, Industry, SALES_REPS, SalesRep } from '../../types/crm';
import { useCrm } from '../../context/CrmContext';

interface AccountModalProps {
  open: boolean;
  editingAccount?: Account | null;
  onClose: () => void;
  onSaved?: (account: Account) => void;
}

interface AccountErrors {
  name?: string;
  city?: string;
  annualRevenueLakhs?: string;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  editingAccount,
  onClose,
  onSaved,
}) => {
  const { createAccount, updateAccount } = useCrm();

  const [name, setName] = useState('');
  const [industry, setIndustry] = useState<Industry>('Manufacturing');
  const [city, setCity] = useState('');
  const [annualRevenueLakhs, setAnnualRevenueLakhs] = useState('1200');
  const [owner, setOwner] = useState<SalesRep>('Aarav Mehta');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [employees, setEmployees] = useState('450');
  const [errors, setErrors] = useState<AccountErrors>({});

  useEffect(() => {
    if (open) {
      if (editingAccount) {
        setName(editingAccount.name);
        setIndustry(editingAccount.industry);
        setCity(editingAccount.city);
        setAnnualRevenueLakhs(String(editingAccount.annualRevenueLakhs));
        setOwner(editingAccount.owner);
        setPhone(editingAccount.phone);
        setWebsite(editingAccount.website);
        setEmployees(String(editingAccount.employees));
      } else {
        setName('');
        setIndustry('Manufacturing');
        setCity('');
        setAnnualRevenueLakhs('1200');
        setOwner('Aarav Mehta');
        setPhone('+91 ');
        setWebsite('');
        setEmployees('450');
      }
      setErrors({});
    }
  }, [open, editingAccount]);

  if (!open) return null;

  const validate = (): boolean => {
    const next: AccountErrors = {};
    if (!name.trim()) next.name = 'Account name is required.';
    if (!city.trim()) next.city = 'City is required.';
    const rev = Number(annualRevenueLakhs);
    if (!annualRevenueLakhs.trim() || Number.isNaN(rev) || rev <= 0) {
      next.annualRevenueLakhs = 'Annual revenue must be greater than ₹0 Lakhs.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      name: name.trim(),
      industry,
      city: city.trim(),
      annualRevenueLakhs: Number(Number(annualRevenueLakhs).toFixed(1)),
      owner,
      phone: phone.trim() || '+91 22 4000 0000',
      website: website.trim() || 'www.enterprise.example',
      employees: Math.max(1, Math.round(Number(employees) || 100)),
    };

    if (editingAccount) {
      updateAccount(editingAccount.id, payload);
      onSaved?.({ ...editingAccount, ...payload });
    } else {
      const created = createAccount(payload);
      onSaved?.(created);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="bg-white border border-[#DDDBDA] rounded-md shadow-2xl w-full max-w-xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 bg-[#032D60] text-white">
          <h2 id="account-modal-title" className="text-base font-bold">
            {editingAccount ? 'Edit Account' : 'New Account'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-white/80 hover:text-white rounded"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="p-6 space-y-4">
            {Object.keys(errors).length > 0 && (
              <div className="flex items-start gap-2.5 p-3 bg-[#FEF1EE] border border-[#BA0517]/40 rounded text-xs text-[#BA0517]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Please correct the highlighted fields before saving.</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                Account Name <span className="text-[#BA0517]">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                }}
                placeholder="e.g., Atlas Industrial Systems Pvt. Ltd."
                className={`w-full h-9 px-3 text-sm rounded border ${
                  errors.name ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
              />
              {errors.name && <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.name}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Industry</label>
                <select
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value as Industry)}
                  className="w-full h-9 px-2.5 text-sm rounded border border-[#C9C7C5] bg-white focus:border-[#0176D3] focus:outline-none"
                >
                  {INDUSTRIES.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  City <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    if (errors.city) setErrors((p) => ({ ...p, city: undefined }));
                  }}
                  placeholder="e.g., Pune"
                  className={`w-full h-9 px-3 text-sm rounded border ${
                    errors.city ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                />
                {errors.city && <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.city}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Annual Revenue (₹ Lakhs) <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="number"
                  step="10"
                  value={annualRevenueLakhs}
                  onChange={(e) => {
                    setAnnualRevenueLakhs(e.target.value);
                    if (errors.annualRevenueLakhs)
                      setErrors((p) => ({ ...p, annualRevenueLakhs: undefined }));
                  }}
                  className={`w-full h-9 px-3 text-sm font-mono-num rounded border ${
                    errors.annualRevenueLakhs ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                />
                {errors.annualRevenueLakhs && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.annualRevenueLakhs}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Account Owner</label>
                <select
                  value={owner}
                  onChange={(e) => setOwner(e.target.value as SalesRep)}
                  className="w-full h-9 px-2.5 text-sm rounded border border-[#C9C7C5] bg-white focus:border-[#0176D3] focus:outline-none"
                >
                  {SALES_REPS.map((rep) => (
                    <option key={rep} value={rep}>
                      {rep}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 20 6724 1900"
                  className="w-full h-9 px-3 text-sm rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Employees</label>
                <input
                  type="number"
                  min={1}
                  value={employees}
                  onChange={(e) => setEmployees(e.target.value)}
                  className="w-full h-9 px-3 text-sm font-mono-num rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Website</label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="www.company.example"
                className="w-full h-9 px-3 text-sm rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 px-6 py-3.5 bg-[#F9F9FA] border-t border-[#DDDBDA]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#3E3E3C] bg-white border border-[#C9C7C5] rounded hover:bg-[#F3F3F3] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white bg-[#0176D3] hover:bg-[#014486] rounded transition-colors"
            >
              {editingAccount ? 'Save Account' : 'Create Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
