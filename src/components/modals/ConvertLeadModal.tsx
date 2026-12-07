import React, { useState, useEffect } from 'react';
import { X, ArrowRightLeft, Building2, Contact2, Briefcase, AlertCircle } from 'lucide-react';
import { Lead } from '../../types/crm';
import { useCrm } from '../../context/CrmContext';
import { formatLakhs, offsetDateIso } from '../../utils/formatters';

interface ConvertLeadModalProps {
  open: boolean;
  lead: Lead | null;
  onClose: () => void;
  onConverted?: (opportunityId: string) => void;
}

interface ConvertErrors {
  accountName?: string;
  contactFirstName?: string;
  contactLastName?: string;
  opportunityName?: string;
  amountLakhs?: string;
  closeDate?: string;
}

export const ConvertLeadModal: React.FC<ConvertLeadModalProps> = ({
  open,
  lead,
  onClose,
  onConverted,
}) => {
  const { convertLead } = useCrm();

  const [accountName, setAccountName] = useState('');
  const [contactFirstName, setContactFirstName] = useState('');
  const [contactLastName, setContactLastName] = useState('');
  const [opportunityName, setOpportunityName] = useState('');
  const [amountLakhs, setAmountLakhs] = useState('35.0');
  const [closeDate, setCloseDate] = useState(offsetDateIso(45));
  const [errors, setErrors] = useState<ConvertErrors>({});

  useEffect(() => {
    if (open && lead) {
      setAccountName(lead.company);
      setContactFirstName(lead.firstName);
      setContactLastName(lead.lastName);
      setOpportunityName(`${lead.company} — Sales Cloud Enterprise License`);
      setAmountLakhs('35.0');
      setCloseDate(offsetDateIso(45));
      setErrors({});
    }
  }, [open, lead]);

  if (!open || !lead) return null;

  const parsedAmount = Number(amountLakhs);
  const weightedPreview = Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount * 0.25 : 0;

  const validate = (): boolean => {
    const next: ConvertErrors = {};
    if (!accountName.trim()) next.accountName = 'Account name is required.';
    if (!contactFirstName.trim()) next.contactFirstName = 'Contact first name is required.';
    if (!contactLastName.trim()) next.contactLastName = 'Contact last name is required.';
    if (!opportunityName.trim()) next.opportunityName = 'Opportunity name is required.';
    if (!closeDate) next.closeDate = 'Expected close date is required.';
    const amt = Number(amountLakhs);
    if (!amountLakhs.trim() || Number.isNaN(amt) || amt <= 0) {
      next.amountLakhs = 'Deal amount must be strictly greater than ₹0 Lakhs.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const result = convertLead({
      leadId: lead.id,
      accountName: accountName.trim(),
      contactFirstName: contactFirstName.trim(),
      contactLastName: contactLastName.trim(),
      opportunityName: opportunityName.trim(),
      amountLakhs: Number(Number(amountLakhs).toFixed(2)),
      closeDate,
    });

    if (result) {
      onConverted?.(result.opportunity.id);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="convert-lead-title"
    >
      <div className="bg-white border border-[#DDDBDA] rounded-md shadow-2xl w-full max-w-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 bg-[#032D60] text-white">
          <div className="flex items-center gap-2.5">
            <ArrowRightLeft className="w-4 h-4 text-[#7CC4FA]" />
            <h2 id="convert-lead-title" className="text-base font-bold">
              Convert Lead: {lead.firstName} {lead.lastName}
            </h2>
          </div>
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
          <div className="p-6 max-h-[74vh] overflow-y-auto space-y-5">
            <p className="text-xs text-[#5C5C5C] leading-relaxed">
              Converting this lead atomically creates a new Account, Contact, and Opportunity in the{' '}
              <span className="font-semibold text-[#032D60]">Qualification (25% probability)</span> stage and
              marks the Lead status as <span className="font-semibold text-[#2E844A]">Converted</span>.
            </p>

            {Object.keys(errors).length > 0 && (
              <div className="flex items-start gap-2.5 p-3 bg-[#FEF1EE] border border-[#BA0517]/40 rounded text-xs text-[#BA0517]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Please resolve the validation errors below before converting this lead.</span>
              </div>
            )}

            {/* Account Section */}
            <div className="p-4 bg-[#F9F9FA] border border-[#DDDBDA] rounded">
              <div className="flex items-center gap-2 text-xs font-bold text-[#032D60] mb-3">
                <Building2 className="w-4 h-4 text-[#0176D3]" />
                <span>New Account Record</span>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Account Name <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => {
                    setAccountName(e.target.value);
                    if (errors.accountName) setErrors((p) => ({ ...p, accountName: undefined }));
                  }}
                  className={`w-full h-9 px-3 text-sm bg-white rounded border ${
                    errors.accountName ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                />
                {errors.accountName && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.accountName}</p>
                )}
              </div>
            </div>

            {/* Contact Section */}
            <div className="p-4 bg-[#F9F9FA] border border-[#DDDBDA] rounded">
              <div className="flex items-center gap-2 text-xs font-bold text-[#032D60] mb-3">
                <Contact2 className="w-4 h-4 text-[#0176D3]" />
                <span>New Contact Record</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                    First Name <span className="text-[#BA0517]">*</span>
                  </label>
                  <input
                    type="text"
                    value={contactFirstName}
                    onChange={(e) => {
                      setContactFirstName(e.target.value);
                      if (errors.contactFirstName) setErrors((p) => ({ ...p, contactFirstName: undefined }));
                    }}
                    className={`w-full h-9 px-3 text-sm bg-white rounded border ${
                      errors.contactFirstName ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                    } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                  />
                  {errors.contactFirstName && (
                    <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.contactFirstName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                    Last Name <span className="text-[#BA0517]">*</span>
                  </label>
                  <input
                    type="text"
                    value={contactLastName}
                    onChange={(e) => {
                      setContactLastName(e.target.value);
                      if (errors.contactLastName) setErrors((p) => ({ ...p, contactLastName: undefined }));
                    }}
                    className={`w-full h-9 px-3 text-sm bg-white rounded border ${
                      errors.contactLastName ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                    } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                  />
                  {errors.contactLastName && (
                    <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.contactLastName}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Opportunity Section */}
            <div className="p-4 bg-[#F9F9FA] border border-[#DDDBDA] rounded space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-[#032D60]">
                  <Briefcase className="w-4 h-4 text-[#0176D3]" />
                  <span>New Opportunity Record</span>
                </div>
                <span className="text-xs text-[#5C5C5C]">Stage: Qualification · 25% Probability</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Opportunity Name <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="text"
                  value={opportunityName}
                  onChange={(e) => {
                    setOpportunityName(e.target.value);
                    if (errors.opportunityName) setErrors((p) => ({ ...p, opportunityName: undefined }));
                  }}
                  className={`w-full h-9 px-3 text-sm bg-white rounded border ${
                    errors.opportunityName ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                />
                {errors.opportunityName && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.opportunityName}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                    Deal Amount (₹ Lakhs) <span className="text-[#BA0517]">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={amountLakhs}
                    onChange={(e) => {
                      setAmountLakhs(e.target.value);
                      if (errors.amountLakhs) setErrors((p) => ({ ...p, amountLakhs: undefined }));
                    }}
                    placeholder="e.g., 42.5"
                    className={`w-full h-9 px-3 text-sm font-mono-num bg-white rounded border ${
                      errors.amountLakhs ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                    } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                  />
                  {errors.amountLakhs ? (
                    <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.amountLakhs}</p>
                  ) : (
                    <p className="mt-1 text-[11px] text-[#5C5C5C] font-mono-num">
                      Weighted Value (25%): {formatLakhs(weightedPreview)}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                    Expected Close Date <span className="text-[#BA0517]">*</span>
                  </label>
                  <input
                    type="date"
                    value={closeDate}
                    onChange={(e) => {
                      setCloseDate(e.target.value);
                      if (errors.closeDate) setErrors((p) => ({ ...p, closeDate: undefined }));
                    }}
                    className={`w-full h-9 px-3 text-sm bg-white rounded border ${
                      errors.closeDate ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                    } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                  />
                  {errors.closeDate && (
                    <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.closeDate}</p>
                  )}
                </div>
              </div>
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
              Convert Lead
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
