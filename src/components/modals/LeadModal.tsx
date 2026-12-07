import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import {
  INDUSTRIES,
  Industry,
  LEAD_SOURCES,
  LEAD_STATUSES,
  Lead,
  LeadSource,
  LeadStatus,
  SALES_REPS,
  SalesRep,
} from '../../types/crm';
import { useCrm } from '../../context/CrmContext';
import { validateEmail } from '../../utils/formatters';

interface LeadModalProps {
  open: boolean;
  editingLead?: Lead | null;
  onClose: () => void;
  onSaved?: (lead: Lead) => void;
}

interface FormErrors {
  firstName?: string;
  lastName?: string;
  company?: string;
  email?: string;
  score?: string;
}

export const LeadModal: React.FC<LeadModalProps> = ({ open, editingLead, onClose, onSaved }) => {
  const { createLead, updateLead } = useCrm();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [industry, setIndustry] = useState<Industry>('Manufacturing');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState<LeadStatus>('New');
  const [source, setSource] = useState<LeadSource>('Website');
  const [owner, setOwner] = useState<SalesRep>('Aarav Mehta');
  const [score, setScore] = useState('70');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (open) {
      if (editingLead) {
        setFirstName(editingLead.firstName);
        setLastName(editingLead.lastName);
        setCompany(editingLead.company);
        setTitle(editingLead.title);
        setEmail(editingLead.email);
        setPhone(editingLead.phone);
        setIndustry(editingLead.industry);
        setCity(editingLead.city);
        setStatus(editingLead.status);
        setSource(editingLead.source);
        setOwner(editingLead.owner);
        setScore(String(editingLead.score));
        setNotes(editingLead.notes);
      } else {
        setFirstName('');
        setLastName('');
        setCompany('');
        setTitle('');
        setEmail('');
        setPhone('+91 ');
        setIndustry('Manufacturing');
        setCity('');
        setStatus('New');
        setSource('Website');
        setOwner('Aarav Mehta');
        setScore('70');
        setNotes('');
      }
      setErrors({});
    }
  }, [open, editingLead]);

  if (!open) return null;

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};
    if (!firstName.trim()) {
      nextErrors.firstName = 'First name is required.';
    }
    if (!lastName.trim()) {
      nextErrors.lastName = 'Last name is required.';
    }
    if (!company.trim()) {
      nextErrors.company = 'Company name is required.';
    }
    if (!email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!validateEmail(email)) {
      nextErrors.email = 'Enter a valid email address (e.g., name@company.com).';
    }
    const parsedScore = Number(score);
    if (Number.isNaN(parsedScore) || parsedScore < 0 || parsedScore > 100) {
      nextErrors.score = 'Lead score must be between 0 and 100.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      company: company.trim(),
      title: title.trim() || 'Decision Maker',
      email: email.trim(),
      phone: phone.trim(),
      industry,
      city: city.trim() || 'Mumbai',
      status,
      source,
      owner,
      score: Math.round(Number(score)),
      notes: notes.trim(),
    };

    if (editingLead) {
      updateLead(editingLead.id, payload);
      onSaved?.({ ...editingLead, ...payload });
    } else {
      const created = createLead(payload);
      onSaved?.(created);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-modal-title"
    >
      <div className="bg-white border border-[#DDDBDA] rounded-md shadow-2xl w-full max-w-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between px-6 py-4 bg-[#032D60] text-white">
          <h2 id="lead-modal-title" className="text-base font-bold">
            {editingLead ? 'Edit Lead' : 'New Lead'}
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
          <div className="p-6 max-h-[72vh] overflow-y-auto space-y-5">
            {Object.keys(errors).length > 0 && (
              <div className="flex items-start gap-2.5 p-3 bg-[#FEF1EE] border border-[#BA0517]/40 rounded text-xs text-[#BA0517]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Please correct the highlighted required fields before saving this Lead.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  First Name <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    if (errors.firstName) setErrors((prev) => ({ ...prev, firstName: undefined }));
                  }}
                  placeholder="e.g., Aarush"
                  className={`w-full h-9 px-3 text-sm rounded border ${
                    errors.firstName ? 'border-[#BA0517] bg-[#FEF1EE]/40' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                />
                {errors.firstName && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.firstName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Last Name <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    if (errors.lastName) setErrors((prev) => ({ ...prev, lastName: undefined }));
                  }}
                  placeholder="e.g., Sharma"
                  className={`w-full h-9 px-3 text-sm rounded border ${
                    errors.lastName ? 'border-[#BA0517] bg-[#FEF1EE]/40' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                />
                {errors.lastName && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.lastName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Company <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => {
                    setCompany(e.target.value);
                    if (errors.company) setErrors((prev) => ({ ...prev, company: undefined }));
                  }}
                  placeholder="e.g., Deccan Engineering Pvt. Ltd."
                  className={`w-full h-9 px-3 text-sm rounded border ${
                    errors.company ? 'border-[#BA0517] bg-[#FEF1EE]/40' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                />
                {errors.company && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.company}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Job Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., VP Sales Operations"
                  className="w-full h-9 px-3 text-sm rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Email <span className="text-[#BA0517]">*</span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  placeholder="name@company.example"
                  className={`w-full h-9 px-3 text-sm rounded border ${
                    errors.email ? 'border-[#BA0517] bg-[#FEF1EE]/40' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                />
                {errors.email && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98200 00000"
                  className="w-full h-9 px-3 text-sm rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20"
                />
              </div>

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
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Bengaluru"
                  className="w-full h-9 px-3 text-sm rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Lead Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as LeadStatus)}
                  disabled={editingLead?.status === 'Converted'}
                  className="w-full h-9 px-2.5 text-sm rounded border border-[#C9C7C5] bg-white disabled:bg-[#F3F3F3] focus:border-[#0176D3] focus:outline-none"
                >
                  {LEAD_STATUSES.map((st) => (
                    <option
                      key={st}
                      value={st}
                      disabled={st === 'Converted' && editingLead?.status !== 'Converted'}
                    >
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Lead Source</label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value as LeadSource)}
                  className="w-full h-9 px-2.5 text-sm rounded border border-[#C9C7C5] bg-white focus:border-[#0176D3] focus:outline-none"
                >
                  {LEAD_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Assigned Sales Rep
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
                <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">
                  Lead Score (0–100)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={score}
                  onChange={(e) => {
                    setScore(e.target.value);
                    if (errors.score) setErrors((prev) => ({ ...prev, score: undefined }));
                  }}
                  className={`w-full h-9 px-3 text-sm font-mono-num rounded border ${
                    errors.score ? 'border-[#BA0517] bg-[#FEF1EE]/40' : 'border-[#C9C7C5]'
                  } focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20`}
                />
                {errors.score && (
                  <p className="mt-1 text-xs font-medium text-[#BA0517]">{errors.score}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3E3E3C] mb-1">Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Qualification details, budget timeline, stakeholder notes..."
                className="w-full p-3 text-sm rounded border border-[#C9C7C5] focus:border-[#0176D3] focus:outline-none focus:ring-2 focus:ring-[#0176D3]/20"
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
              {editingLead ? 'Save Changes' : 'Create Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
