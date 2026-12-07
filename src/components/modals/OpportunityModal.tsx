import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import {
  LEAD_SOURCES,
  LeadSource,
  OPPORTUNITY_STAGES,
  Opportunity,
  OpportunityStage,
  SALES_REPS,
  STAGE_PROBABILITY,
  SalesRep,
} from '../../types/crm';
import { useCrm } from '../../context/CrmContext';
import { formatLakhs, offsetDateIso } from '../../utils/formatters';

interface OpportunityModalProps {
  open: boolean;
  editingOpportunity?: Opportunity | null;
  defaultAccountId?: string;
  onClose: () => void;
  onSaved?: (opp: Opportunity) => void;
}

interface OppErrors {
  name?: string;
  accountId?: string;
  amountLakhs?: string;
  closeDate?: string;
}

export const OpportunityModal: React.FC<OpportunityModalProps> = ({
  open,
  editingOpportunity,
  defaultAccountId,
  onClose,
  onSaved,
}) => {
  const { data, createOpportunity, updateOpportunity } = useCrm();

  const [name, setName] = useState('');
  const [accountId, setAccountId] = useState('');
  const [stage, setStage] = useState<OpportunityStage>('Prospecting');
  const [amountLakhs, setAmountLakhs] = useState('');
  const [closeDate, setCloseDate] = useState(offsetDateIso(30));
  const [owner, setOwner] = useState<SalesRep>('Aarav Mehta');
  const [leadSource, setLeadSource] = useState<LeadSource>('Website');
  const [nextStep, setNextStep] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<OppErrors>({});

  useEffect(() => {
    if (open) {
      if (editingOpportunity) {
        setName(editingOpportunity.name);
        setAccountId(editingOpportunity.accountId);
        setStage(editingOpportunity.stage);
        setAmountLakhs(String(editingOpportunity.amountLakhs));
        setCloseDate(editingOpportunity.closeDate);
        setOwner(editingOpportunity.owner);
        setLeadSource(editingOpportunity.leadSource);
        setNextStep(editingOpportunity.nextStep);
        setDescription(editingOpportunity.description);
      } else {
        setName('');
        setAccountId(defaultAccountId || data.accounts[0]?.id || '');
        setStage('Prospecting');
        setAmountLakhs('');
        setCloseDate(offsetDateIso(30));
        setOwner('Aarav Mehta');
        setLeadSource('Website');
        setNextStep('');
        setDescription('');
      }
      setErrors({});
    }
  }, [open, editingOpportunity, defaultAccountId, data.accounts]);

  if (!open) return null;

  const prob = STAGE_PROBABILITY[stage];
  const parsedAmount = Number(amountLakhs);
  const weightedPreview = Number.isFinite(parsedAmount) && parsedAmount > 0 ? (parsedAmount * prob) / 100 : 0;

  const validate = (): boolean => {
    const next: OppErrors = {};
    if (!name.trim()) {
      next.name = 'Deal name is required.';
    }
    if (!accountId) {
      next.accountId = 'Account is required.';
    }
    if (!closeDate) {
      next.closeDate = 'Expected close date is required.';
    }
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

    const payload = {
      name: name.trim(),
      accountId,
      stage,
      amountLakhs: Number(Number(amountLakhs).toFixed(2)),
      closeDate,
      owner,
      leadSource,
      nextStep: nextStep.trim(),
      description: description.trim(),
    };

    if (editingOpportunity) {
      updateOpportunity(editingOpportunity.id, payload);
      onSaved?.({
        ...editingOpportunity,
        ...payload,
        probability: STAGE_PROBABILITY[stage],
      });
    } else {
      const created = createOpportunity(payload);
      onSaved?.(created);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="opp-modal-title"
    >
      <div className="bg-white border border-[#DDDBDA] rounded-md shadow-2xl w-full max-w-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 bg-[#032D60] text-white">
          <h2 id="opp-modal-title" className="text-base font-bold">
            {editingOpportunity ? 'Edit Opportunity' : 'New Opportunity'}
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
          <div className="p-6 max-h-[74vh] overflow-y-auto space-y-4">
            {Object.keys(errors).length > 0 && (
              <div className="flex items-start gap-2.5 p-3 bg-[#FEF1EE] border border-[#BA0517]/40 rounded text-xs text-[#BA0517]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Please correct the highlighted required fields before saving this Opportunity.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Deal Name <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="e.g., Crestline Regional Distributor CRM Expansion"
                  className={`w-full h-9 px-3 text-sm rounded border ${
                    errors.name ? 'border-[#BA0517] bg-[#FEF1EE]/40' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                />
                {errors.name && <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.name}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Account <span className="text-[#BA0517]">*</span>
                </label>
                <select
                  value={accountId}
                  onChange={(e) => {
                    setAccountId(e.target.value);
                    if (errors.accountId) setErrors((p) => ({ ...p, accountId: undefined }));
                  }}
                  className={`w-full h-9 px-2.5 text-sm rounded border bg-white ${
                    errors.accountId ? 'border-[#BA0517]' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none`}
                >
                  <option value="">Select Account...</option>
                  {data.accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                    </option>
                  ))}
                </select>
                {errors.accountId && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.accountId}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Stage (Auto-Sets Probability)
                </label>
                <select
                  value={stage}
                  onChange={(e) => setStage(e.target.value as OpportunityStage)}
                  className="w-full h-9 px-2.5 text-sm rounded border border-[#C9C7C5] bg-white focus:border-[#0176D3] focus:outline-none"
                >
                  {OPPORTUNITY_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st} ({STAGE_PROBABILITY[st]}%)
                    </option>
                  ))}
                </select>
              </div>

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
                  placeholder="e.g., 48.5"
                  className={`w-full h-9 px-3 text-sm font-mono-num rounded border ${
                    errors.amountLakhs ? 'border-[#BA0517] bg-[#FEF1EE]/40' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                />
                {errors.amountLakhs && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.amountLakhs}</p>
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
                  className={`w-full h-9 px-3 text-sm rounded border ${
                    errors.closeDate ? 'border-[#BA0517] bg-[#FEF1EE]/40' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none`}
                />
                {errors.closeDate && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.closeDate}</p>
                )}
              </div>

              <div className="sm:col-span-2 flex items-center justify-between px-4 py-2.5 bg-[#F3F8FE] border border-[#0176D3]/25 rounded text-xs">
                <span className="text-[#032D60] font-medium">
                  Auto-Calculated Forecast ({prob}% Win Probability)
                </span>
                <span className="font-mono-num font-bold text-[#0176D3]">
                  Weighted Value: {formatLakhs(weightedPreview)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Opportunity Owner
                </label>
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
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Lead Source</label>
                <select
                  value={leadSource}
                  onChange={(e) => setLeadSource(e.target.value as LeadSource)}
                  className="w-full h-9 px-2.5 text-sm rounded border border-[#C9C7C5] bg-white focus:border-[#0176D3] focus:outline-none"
                >
                  {LEAD_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Next Step</label>
                <input
                  type="text"
                  value={nextStep}
                  onChange={(e) => setNextStep(e.target.value)}
                  placeholder="e.g., Present commercial proposal to VP Procurement"
                  className="w-full h-9 px-3 text-sm rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Scope, key stakeholders, technical requirements..."
                  className="w-full p-3 text-sm rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none"
                />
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
              {editingOpportunity ? 'Save Opportunity' : 'Create Opportunity'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
